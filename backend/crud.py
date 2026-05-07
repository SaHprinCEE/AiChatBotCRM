from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from models import HCP, Interaction, Material, Sample, FollowUp
from typing import Optional
import datetime


async def get_hcps(db: AsyncSession, search: Optional[str] = None, limit: int = 50):
    query = select(HCP)
    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                HCP.name.ilike(search_term),
                HCP.specialty.ilike(search_term),
                HCP.institution.ilike(search_term),
            )
        )
    query = query.limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


async def get_hcp_by_id(db: AsyncSession, hcp_id: int):
    result = await db.execute(select(HCP).where(HCP.id == hcp_id))
    return result.scalar_one_or_none()


async def get_hcp_by_name(db: AsyncSession, name: str):
    result = await db.execute(
        select(HCP).where(HCP.name.ilike(f"%{name}%"))
    )
    return result.scalars().all()


async def create_hcp(db: AsyncSession, hcp_data: dict):
    hcp = HCP(**hcp_data)
    db.add(hcp)
    await db.commit()
    await db.refresh(hcp)
    return hcp


async def delete_hcp(db: AsyncSession, hcp_id: int):
    hcp = await get_hcp_by_id(db, hcp_id)
    if not hcp:
        return False
    await db.delete(hcp)
    await db.commit()
    return True


async def get_interactions(db: AsyncSession, hcp_id: Optional[int] = None, limit: int = 50):
    query = select(Interaction).options(
        selectinload(Interaction.hcp),
        selectinload(Interaction.follow_ups)
    )
    if hcp_id:
        query = query.where(Interaction.hcp_id == hcp_id)
    query = query.order_by(Interaction.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


async def get_interaction_by_id(db: AsyncSession, interaction_id: int):
    result = await db.execute(
        select(Interaction)
        .options(
            selectinload(Interaction.hcp),
            selectinload(Interaction.follow_ups)
        )
        .where(Interaction.id == interaction_id)
    )
    return result.scalar_one_or_none()


async def create_interaction(db: AsyncSession, interaction_data: dict):
    if "time" in interaction_data and isinstance(interaction_data["time"], str):
        try:
            interaction_data["time"] = datetime.datetime.strptime(
                interaction_data["time"], "%H:%M"
            ).time()
        except (ValueError, TypeError):
            interaction_data["time"] = datetime.datetime.now().time()

    if "date" in interaction_data and isinstance(interaction_data["date"], str):
        try:
            interaction_data["date"] = datetime.datetime.strptime(
                interaction_data["date"], "%Y-%m-%d"
            ).date()
        except (ValueError, TypeError):
            interaction_data["date"] = datetime.date.today()

    # Remove fields not present in Interaction model
    interaction_data.pop("hcp_name", None)

    interaction = Interaction(**interaction_data)
    db.add(interaction)
    await db.commit()
    await db.refresh(interaction)
    return await get_interaction_by_id(db, interaction.id)


async def update_interaction(db: AsyncSession, interaction_id: int, update_data: dict):
    interaction = await get_interaction_by_id(db, interaction_id)
    if not interaction:
        return None

    if "time" in update_data and isinstance(update_data["time"], str):
        try:
            update_data["time"] = datetime.datetime.strptime(
                update_data["time"], "%H:%M"
            ).time()
        except (ValueError, TypeError):
            del update_data["time"]

    if "date" in update_data and isinstance(update_data["date"], str):
        try:
            update_data["date"] = datetime.datetime.strptime(
                update_data["date"], "%Y-%m-%d"
            ).date()
        except (ValueError, TypeError):
            del update_data["date"]

    for key, value in update_data.items():
        if value is not None and hasattr(interaction, key):
            setattr(interaction, key, value)

    interaction.updated_at = datetime.datetime.utcnow()
    await db.commit()
    await db.refresh(interaction)
    return await get_interaction_by_id(db, interaction.id)


async def delete_interaction(db: AsyncSession, interaction_id: int):
    interaction = await get_interaction_by_id(db, interaction_id)
    if not interaction:
        return False
    await db.delete(interaction)
    await db.commit()
    return True


async def get_materials(db: AsyncSession, search: Optional[str] = None):
    query = select(Material)
    if search:
        query = query.where(Material.name.ilike(f"%{search}%"))
    result = await db.execute(query)
    return result.scalars().all()


async def get_samples(db: AsyncSession, search: Optional[str] = None):
    query = select(Sample)
    if search:
        query = query.where(Sample.name.ilike(f"%{search}%"))
    result = await db.execute(query)
    return result.scalars().all()


async def create_follow_up(db: AsyncSession, follow_up_data: dict):
    follow_up = FollowUp(**follow_up_data)
    db.add(follow_up)
    await db.commit()
    await db.refresh(follow_up)
    return follow_up


async def get_follow_ups_for_interaction(db: AsyncSession, interaction_id: int):
    result = await db.execute(
        select(FollowUp).where(FollowUp.interaction_id == interaction_id)
    )
    return result.scalars().all()


async def seed_data(db: AsyncSession):
    """Populates initial demo data if the tables are empty."""
    result = await db.execute(select(HCP))
    if result.scalars().first():
        return

    hcps = [
        HCP(name="Dr. Anil Sharma", specialty="Oncology", institution="Apollo Hospitals", email="anil.sharma@apollo.com", phone="+91-9876543210", territory="North India"),
        HCP(name="Dr. Priya Patel", specialty="Cardiology", institution="Fortis Healthcare", email="priya.patel@fortis.com", phone="+91-9876543211", territory="West India"),
        HCP(name="Dr. Rajesh Kumar", specialty="Neurology", institution="AIIMS Delhi", email="rajesh.kumar@aiims.com", phone="+91-9876543212", territory="North India"),
        HCP(name="Dr. Sunita Reddy", specialty="Endocrinology", institution="Max Healthcare", email="sunita.reddy@max.com", phone="+91-9876543213", territory="South India"),
        HCP(name="Dr. Vikram Singh", specialty="Pulmonology", institution="Medanta Hospital", email="vikram.singh@medanta.com", phone="+91-9876543214", territory="North India"),
        HCP(name="Dr. Meera Nair", specialty="Dermatology", institution="Manipal Hospital", email="meera.nair@manipal.com", phone="+91-9876543215", territory="South India"),
        HCP(name="Dr. Arjun Mehta", specialty="Gastroenterology", institution="Kokilaben Hospital", email="arjun.mehta@kokilaben.com", phone="+91-9876543216", territory="West India"),
        HCP(name="Dr. Kavita Joshi", specialty="Rheumatology", institution="Tata Memorial", email="kavita.joshi@tata.com", phone="+91-9876543217", territory="West India"),
    ]
    db.add_all(hcps)

    materials = [
        Material(name="OncoBoost Phase III PDF", type="Clinical Data", description="Phase III trial results for OncoBoost"),
        Material(name="CardioShield Brochure", type="Marketing", description="Product brochure for CardioShield"),
        Material(name="NeuroCalm Efficacy Study", type="Clinical Data", description="Efficacy study report for NeuroCalm"),
        Material(name="EndoBalance Patient Guide", type="Patient Education", description="Patient guide for EndoBalance therapy"),
        Material(name="PulmoRelief Dosage Chart", type="Reference", description="Dosing reference chart for PulmoRelief"),
    ]
    db.add_all(materials)

    samples = [
        Sample(name="OncoBoost 50mg", product="OncoBoost", description="50mg tablet sample pack"),
        Sample(name="CardioShield 10mg", product="CardioShield", description="10mg capsule sample pack"),
        Sample(name="NeuroCalm 25mg", product="NeuroCalm", description="25mg tablet sample pack"),
        Sample(name="EndoBalance 100mcg", product="EndoBalance", description="100mcg injection sample"),
        Sample(name="PulmoRelief Inhaler", product="PulmoRelief", description="Inhaler sample device"),
    ]
    db.add_all(samples)

    await db.commit()
