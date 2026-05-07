from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas import InteractionCreate, InteractionUpdate
import crud

router = APIRouter(prefix="/api/interactions", tags=["Interactions"])


@router.get("")
async def list_interactions(
    hcp_id: int = Query(None, description="Filter by HCP ID"),
    db: AsyncSession = Depends(get_db),
):
    interactions = await crud.get_interactions(db, hcp_id=hcp_id)
    results = []
    for i in interactions:
        data = i.to_dict()
        data["follow_ups"] = [f.to_dict() for f in (i.follow_ups or [])]
        results.append(data)
    return results


@router.get("/{interaction_id}")
async def get_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    interaction = await crud.get_interaction_by_id(db, interaction_id)
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    data = interaction.to_dict()
    data["follow_ups"] = [f.to_dict() for f in (interaction.follow_ups or [])]
    return data


@router.post("", status_code=201)
async def create_interaction(interaction: InteractionCreate, db: AsyncSession = Depends(get_db)):
    if interaction.hcp_id:
        hcp = await crud.get_hcp_by_id(db, interaction.hcp_id)
        if not hcp:
            raise HTTPException(status_code=404, detail="HCP not found")
    elif interaction.hcp_name:
        # Create new HCP
        from models import HCP
        hcp = HCP(name=interaction.hcp_name, specialty="Unknown")
        db.add(hcp)
        await db.commit()
        await db.refresh(hcp)
        interaction.hcp_id = hcp.id
    else:
        raise HTTPException(status_code=400, detail="Either hcp_id or hcp_name must be provided")

    new_interaction = await crud.create_interaction(db, interaction.model_dump())
    data = new_interaction.to_dict()
    data["follow_ups"] = [f.to_dict() for f in (new_interaction.follow_ups or [])]
    return data


@router.put("/{interaction_id}")
async def update_interaction(
    interaction_id: int,
    update: InteractionUpdate,
    db: AsyncSession = Depends(get_db),
):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    updated = await crud.update_interaction(db, interaction_id, update_data)
    if not updated:
        raise HTTPException(status_code=404, detail="Interaction not found")
    data = updated.to_dict()
    data["follow_ups"] = [f.to_dict() for f in (updated.follow_ups or [])]
    return data


@router.delete("/{interaction_id}")
async def delete_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await crud.delete_interaction(db, interaction_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return {"message": "Interaction deleted successfully"}


@router.get("/materials/list")
async def list_materials(search: str = Query(None), db: AsyncSession = Depends(get_db)):
    materials = await crud.get_materials(db, search=search)
    return [m.to_dict() for m in materials]


@router.get("/samples/list")
async def list_samples(search: str = Query(None), db: AsyncSession = Depends(get_db)):
    samples = await crud.get_samples(db, search=search)
    return [s.to_dict() for s in samples]
