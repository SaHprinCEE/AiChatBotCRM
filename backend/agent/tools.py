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
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(HCP).where(HCP.name.ilike(f"%{hcp_name}%")))
        hcp = result.scalars().first()

        if not hcp:
            hcp = HCP(name=hcp_name, specialty="Unknown")
            db.add(hcp)
            await db.commit()
            await db.refresh(hcp)

        try:
            parsed_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date() if date_str else datetime.date.today()
        except ValueError:
            parsed_date = datetime.date.today()

        try:
            parsed_time = datetime.datetime.strptime(time_str, "%H:%M").time() if time_str else datetime.datetime.now().time()
        except ValueError:
            parsed_time = datetime.datetime.now().time()

        attendees_list = [a.strip() for a in attendees.split(",") if a.strip()] if attendees else []
        materials_list = [m.strip() for m in materials_shared.split(",") if m.strip()] if materials_shared else []
        samples_list = [s.strip() for s in samples_distributed.split(",") if s.strip()] if samples_distributed else []

        interaction = Interaction(
            hcp_id=hcp.id,
            interaction_type=interaction_type,
            date=parsed_date,
            time=parsed_time,
            attendees=attendees_list,
            topics_discussed=topics_discussed,
            materials_shared=materials_list,
            samples_distributed=samples_list,
            sentiment=sentiment,
            outcomes=outcomes,
            follow_up_actions=follow_up_actions,
            ai_summary=ai_summary or f"Interaction with {hcp.name}: {topics_discussed[:100]}",
        )
        db.add(interaction)
        await db.commit()
        await db.refresh(interaction)

        return {
            "success": True,
            "interaction_id": interaction.id,
            "hcp_id": hcp.id,
            "hcp_name": hcp.name,
            "message": f"Successfully logged {interaction_type} interaction with {hcp.name} (ID: {interaction.id})",
            "summary": interaction.ai_summary,
        }


async def _edit_interaction_async(
    interaction_id, topics_discussed=None, sentiment=None,
    outcomes=None, follow_up_actions=None, interaction_type=None,
    attendees=None, materials_shared=None, samples_distributed=None,
):
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Interaction).options(selectinload(Interaction.hcp))
            .where(Interaction.id == interaction_id)
        )
        interaction = result.scalar_one_or_none()
        if not interaction:
            return {"success": False, "message": f"Interaction with ID {interaction_id} not found"}

        updated_fields = []
        field_map = {
            "topics_discussed": topics_discussed,
            "sentiment": sentiment,
            "outcomes": outcomes,
            "follow_up_actions": follow_up_actions,
            "interaction_type": interaction_type,
        }
        for field, value in field_map.items():
            if value is not None:
                setattr(interaction, field, value)
                updated_fields.append(field)

        # list-type fields need splitting
        for field, value in [("attendees", attendees), ("materials_shared", materials_shared), ("samples_distributed", samples_distributed)]:
            if value is not None:
                setattr(interaction, field, [x.strip() for x in value.split(",") if x.strip()])
                updated_fields.append(field)

        interaction.updated_at = datetime.datetime.utcnow()
        await db.commit()

        hcp_name = interaction.hcp.name if interaction.hcp else "Unknown"
        return {
            "success": True,
            "interaction_id": interaction.id,
            "hcp_name": hcp_name,
            "updated_fields": updated_fields,
            "message": f"Updated interaction {interaction_id} with {hcp_name}. Fields: {', '.join(updated_fields)}",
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
    interaction_id: int, topics_discussed: Optional[str] = None,
    sentiment: Optional[str] = None, outcomes: Optional[str] = None,
    follow_up_actions: Optional[str] = None, interaction_type: Optional[str] = None,
    attendees: Optional[str] = None, materials_shared: Optional[str] = None,
    samples_distributed: Optional[str] = None,
) -> str:
    """Edit a previously logged HCP interaction. Only pass the fields you want to change.

    Args:
        interaction_id: ID of the interaction to edit
        topics_discussed: Updated topics (optional)
        sentiment: Updated sentiment (optional)
        outcomes: Updated outcomes (optional)
        follow_up_actions: Updated follow-up actions (optional)
        interaction_type: Updated type (optional)
        attendees: Updated comma-separated attendees (optional)
        materials_shared: Updated comma-separated materials (optional)
        samples_distributed: Updated comma-separated samples (optional)
    """
    return json.dumps(run_async(_edit_interaction_async(
        interaction_id=interaction_id, topics_discussed=topics_discussed,
        sentiment=sentiment, outcomes=outcomes,
        follow_up_actions=follow_up_actions, interaction_type=interaction_type,
        attendees=attendees, materials_shared=materials_shared,
        samples_distributed=samples_distributed,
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


ALL_TOOLS = [log_interaction, edit_interaction, search_hcp, get_interaction_history, suggest_follow_ups]
