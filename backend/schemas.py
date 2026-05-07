from pydantic import BaseModel
from typing import Optional, List
import datetime

class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    territory: Optional[str] = None



class HCPCreate(HCPBase):
    pass


class HCPResponse(HCPBase):
    id: int
    created_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True


class InteractionBase(BaseModel):
    hcp_id: Optional[int] = None
    hcp_name: Optional[str] = None
    interaction_type: Optional[str] = "Meeting"
    date: Optional[datetime.date] = None
    time: Optional[str] = None
    attendees: Optional[List[str]] = []
    topics_discussed: Optional[str] = None
    materials_shared: Optional[List[str]] = []
    samples_distributed: Optional[List[str]] = []
    sentiment: Optional[str] = "Neutral"
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    ai_summary: Optional[str] = None


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    hcp_id: Optional[int] = None
    interaction_type: Optional[str] = None
    date: Optional[datetime.date] = None
    time: Optional[str] = None
    attendees: Optional[List[str]] = None
    topics_discussed: Optional[str] = None
    materials_shared: Optional[List[str]] = None
    samples_distributed: Optional[List[str]] = None
    sentiment: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    ai_summary: Optional[str] = None


class InteractionResponse(InteractionBase):
    id: int
    hcp_name: Optional[str] = None
    created_at: Optional[datetime.datetime] = None
    updated_at: Optional[datetime.datetime] = None
    follow_ups: Optional[List[dict]] = []

    class Config:
        from_attributes = True


class MaterialResponse(BaseModel):
    id: int
    name: str
    type: Optional[str] = None
    description: Optional[str] = None

    class Config:
        from_attributes = True


class SampleResponse(BaseModel):
    id: int
    name: str
    product: Optional[str] = None
    description: Optional[str] = None

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    tool_calls: Optional[List[dict]] = []
    interaction_data: Optional[dict] = None
    suggestions: Optional[List[str]] = []
