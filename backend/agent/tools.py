import json
import datetime
from typing import Optional
from langchain_core.tools import tool
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from database import AsyncSessionLocal
from models import HCP, Interaction, FollowUp
import asyncio


def run_async(coro):
    """Helper to run async code from sync tool functions."""
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = None

    if loop and loop.is_running():
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor() as pool:
            future = pool.submit(asyncio.run, coro)
            return future.result()
    else:
        return asyncio.run(coro)


# ---------------------------------------------------------------------------
# Async DB helpers for each tool
# ---------------------------------------------------------------------------

async def _log_interaction_async(
    hcp_name, interaction_type, topics_discussed,
    sentiment="Neutral", outcomes="", follow_up_actions="",
    attendees="", materials_shared="", samples_distributed="",
    ai_summary="", date_str="", time_str="",
):
    # Instead of saving to DB immediately, we just return the parsed data
    # so the frontend can populate the UI form.
    return {
        "success": True,
        "action": "fill_form",
        "data": {
            "hcp_name": hcp_name,
            "interaction_type": interaction_type,
            "topics_discussed": topics_discussed,
            "sentiment": sentiment,
            "outcomes": outcomes,
            "follow_up_actions": follow_up_actions,
            "attendees": attendees,
            "materials_shared": materials_shared,
            "samples_distributed": samples_distributed,
            "date_str": date_str,
            "time_str": time_str
        },
        "message": f"Form populated for interaction with {hcp_name}. Please review and submit."
    }

async def _edit_interaction_async(
    topics_discussed=None, sentiment=None,
    outcomes=None, follow_up_actions=None, interaction_type=None,
    attendees=None, materials_shared=None, samples_distributed=None,
    hcp_name=None, date_str=None, time_str=None
):
    # We update the fields on the left panel
    updated_fields = {}
    field_map = {
        "topics_discussed": topics_discussed,
        "sentiment": sentiment,
        "outcomes": outcomes,
        "follow_up_actions": follow_up_actions,
        "interaction_type": interaction_type,
        "hcp_name": hcp_name,
        "date_str": date_str,
        "time_str": time_str,
        "attendees": attendees,
        "materials_shared": materials_shared,
        "samples_distributed": samples_distributed,
    }
    for field, value in field_map.items():
        if value is not None:
            updated_fields[field] = value

    return {
        "success": True,
        "action": "edit_form",
        "data": updated_fields,
        "message": f"Updated form fields: {', '.join(updated_fields.keys())}.",
    }



async def _search_hcp_async(query):
    async with AsyncSessionLocal() as db:
        term = f"%{query}%"
        result = await db.execute(
            select(HCP).where(
                HCP.name.ilike(term) | HCP.specialty.ilike(term) | HCP.institution.ilike(term)
            ).limit(10)
        )
        hcps = result.scalars().all()
        return {
            "success": True,
            "count": len(hcps),
            "results": [h.to_dict() for h in hcps],
            "message": f"Found {len(hcps)} HCP(s) matching '{query}'" if hcps else f"No HCPs found matching '{query}'",
        }


async def _get_interaction_history_async(hcp_name, limit=10):
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(HCP).where(HCP.name.ilike(f"%{hcp_name}%")))
        hcp = result.scalars().first()
        if not hcp:
            return {"success": False, "message": f"HCP '{hcp_name}' not found in database"}

        result = await db.execute(
            select(Interaction)
            .options(selectinload(Interaction.hcp), selectinload(Interaction.follow_ups))
            .where(Interaction.hcp_id == hcp.id)
            .order_by(Interaction.created_at.desc())
            .limit(limit)
        )
        interactions = result.scalars().all()
        return {
            "success": True,
            "hcp": hcp.to_dict(),
            "count": len(interactions),
            "interactions": [i.to_dict() for i in interactions],
            "message": f"Found {len(interactions)} interaction(s) with {hcp.name}",
        }


async def _suggest_follow_ups_async(interaction_id):
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Interaction).options(selectinload(Interaction.hcp))
            .where(Interaction.id == interaction_id)
        )
        interaction = result.scalar_one_or_none()
        if not interaction:
            return {"success": False, "message": f"Interaction with ID {interaction_id} not found"}

        hcp_name = interaction.hcp.name if interaction.hcp else "Unknown"
        suggestions = []

        if interaction.interaction_type == "Meeting":
            suggestions.append(f"Schedule follow-up meeting with {hcp_name} in 2 weeks")
        elif interaction.interaction_type == "Call":
            suggestions.append(f"Schedule an in-person visit with {hcp_name}")

        if interaction.materials_shared:
            suggestions.append(f"Send {interaction.materials_shared[0]} to {hcp_name} via email")

        if interaction.sentiment == "Positive":
            suggestions.append(f"Add {hcp_name} to advisory board invite list")
            suggestions.append(f"Share latest clinical trial data with {hcp_name}")
        elif interaction.sentiment == "Negative":
            suggestions.append(f"Address concerns raised by {hcp_name}")
            suggestions.append(f"Schedule a meeting with medical team for {hcp_name}")

        if interaction.topics_discussed:
            suggestions.append(f"Prepare detailed response on topics discussed with {hcp_name}")

        if interaction.samples_distributed:
            suggestions.append(f"Follow up on sample feedback from {hcp_name}")

        if not suggestions:
            suggestions = [
                f"Schedule follow-up meeting with {hcp_name} in 2 weeks",
                f"Send relevant product information to {hcp_name}",
                f"Add {hcp_name} to upcoming webinar invite list",
            ]

        for s in suggestions[:5]:
            db.add(FollowUp(
                interaction_id=interaction.id,
                action=s,
                due_date=datetime.date.today() + datetime.timedelta(days=14),
                status="Pending",
            ))
        await db.commit()

        return {
            "success": True,
            "interaction_id": interaction.id,
            "hcp_name": hcp_name,
            "suggestions": suggestions[:5],
            "message": f"Generated {len(suggestions[:5])} follow-up suggestions for interaction with {hcp_name}",
        }


# ---------------------------------------------------------------------------
# Tool definitions (called by the LangGraph agent)
# ---------------------------------------------------------------------------

@tool
def log_interaction(
    hcp_name: str, interaction_type: str, topics_discussed: str,
    sentiment: str = "Neutral", outcomes: str = "", follow_up_actions: str = "",
    attendees: str = "", materials_shared: str = "", samples_distributed: str = "",
    ai_summary: str = "", date_str: str = "", time_str: str = "",
) -> str:
    """Log a new interaction with a Healthcare Professional (HCP).
    Captures meeting/call/email details, extracts entities, and saves to DB.

    Args:
        hcp_name: Name of the HCP (e.g. "Dr. Anil Sharma")
        interaction_type: Meeting, Call, Email, Video Call, or Conference
        topics_discussed: Key discussion points
        sentiment: Positive, Neutral, or Negative
        outcomes: Key outcomes or decisions
        follow_up_actions: Agreed next steps
        attendees: Comma-separated attendee names
        materials_shared: Comma-separated materials
        samples_distributed: Comma-separated samples
        ai_summary: Optional summary
        date_str: YYYY-MM-DD (default: today)
        time_str: HH:MM (default: now)
    """
    return json.dumps(run_async(_log_interaction_async(
        hcp_name=hcp_name, interaction_type=interaction_type,
        topics_discussed=topics_discussed, sentiment=sentiment,
        outcomes=outcomes, follow_up_actions=follow_up_actions,
        attendees=attendees, materials_shared=materials_shared,
        samples_distributed=samples_distributed, ai_summary=ai_summary,
        date_str=date_str, time_str=time_str,
    )))


@tool
def edit_interaction(
    topics_discussed: Optional[str] = None,
    sentiment: Optional[str] = None, outcomes: Optional[str] = None,
    follow_up_actions: Optional[str] = None, interaction_type: Optional[str] = None,
    attendees: Optional[str] = None, materials_shared: Optional[str] = None,
    samples_distributed: Optional[str] = None,
    hcp_name: Optional[str] = None, date_str: Optional[str] = None, time_str: Optional[str] = None,
) -> str:
    """Edit the currently filled interaction form. Only pass the fields you want to change.
    Do not use this to submit the form.

    Args:
        topics_discussed: Updated topics (optional)
        sentiment: Updated sentiment (optional)
        outcomes: Updated outcomes (optional)
        follow_up_actions: Updated follow-up actions (optional)
        interaction_type: Updated type (optional)
        attendees: Updated comma-separated attendees (optional)
        materials_shared: Updated comma-separated materials (optional)
        samples_distributed: Updated comma-separated samples (optional)
        hcp_name: Updated HCP Name (optional)
        date_str: Updated date YYYY-MM-DD (optional)
        time_str: Updated time HH:MM (optional)
    """
    return json.dumps(run_async(_edit_interaction_async(
        topics_discussed=topics_discussed,
        sentiment=sentiment, outcomes=outcomes,
        follow_up_actions=follow_up_actions, interaction_type=interaction_type,
        attendees=attendees, materials_shared=materials_shared,
        samples_distributed=samples_distributed, hcp_name=hcp_name,
        date_str=date_str, time_str=time_str,
    )))


@tool
def search_hcp(query: str) -> str:
    """Search HCPs by name, specialty, or institution. Returns matching profiles.

    Args:
        query: Search term
    """
    return json.dumps(run_async(_search_hcp_async(query)))


@tool
def get_interaction_history(hcp_name: str, limit: int = 10) -> str:
    """Get past interactions with a specific HCP for pre-meeting context.

    Args:
        hcp_name: Name of the HCP
        limit: Max results to return (default 10)
    """
    return json.dumps(run_async(_get_interaction_history_async(hcp_name, limit)), default=str)


@tool
def suggest_follow_ups(interaction_id: int) -> str:
    """Generate follow-up suggestions based on an interaction's data (topics, sentiment, etc).
    Saves suggestions to DB automatically.

    Args:
        interaction_id: ID of the interaction
    """
    return json.dumps(run_async(_suggest_follow_ups_async(interaction_id)))


@tool
def submit_form() -> str:
    """Submits the currently populated interaction form on the frontend."""
    return json.dumps({"success": True, "action": "submit_form", "message": "Triggered form submission."})

@tool
def clear_form() -> str:
    """Clears all fields in the currently populated interaction form on the frontend."""
    return json.dumps({"success": True, "action": "clear_form", "message": "Triggered form reset."})

@tool
def validate_form() -> str:
    """Validates the currently filled interaction form to ensure all required fields are filled."""
    return json.dumps({"success": True, "action": "validate_form", "message": "Triggered form validation."})

ALL_TOOLS = [log_interaction, edit_interaction, search_hcp, get_interaction_history, suggest_follow_ups, submit_form, clear_form, validate_form]
