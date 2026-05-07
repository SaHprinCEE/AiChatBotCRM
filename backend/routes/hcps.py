from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas import HCPCreate, HCPResponse
import crud

router = APIRouter(prefix="/api/hcps", tags=["HCPs"])


@router.get("", response_model=list[HCPResponse])
async def list_hcps(
    search: str = Query(None, description="Search by name, specialty or institution"),
    db: AsyncSession = Depends(get_db),
):
    hcps = await crud.get_hcps(db, search=search)
    return [HCPResponse.model_validate(h) for h in hcps]


@router.get("/{hcp_id}", response_model=HCPResponse)
async def get_hcp(hcp_id: int, db: AsyncSession = Depends(get_db)):
    hcp = await crud.get_hcp_by_id(db, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return HCPResponse.model_validate(hcp)


@router.post("", response_model=HCPResponse, status_code=201)
async def create_hcp(hcp: HCPCreate, db: AsyncSession = Depends(get_db)):
    new_hcp = await crud.create_hcp(db, hcp.model_dump())
    return HCPResponse.model_validate(new_hcp)


@router.delete("/{hcp_id}", status_code=204)
async def delete_hcp(hcp_id: int, db: AsyncSession = Depends(get_db)):
    success = await crud.delete_hcp(db, hcp_id)
    if not success:
        raise HTTPException(status_code=404, detail="HCP not found")
    return None
