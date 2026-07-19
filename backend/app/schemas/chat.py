from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime

class MessageBase(BaseModel):
    sender: str = Field(..., pattern="^(user|tara)$")
    text: str = Field(...)
    timestamp: str = Field(...)

class MessageCreate(MessageBase):
    id: str = Field(...)
    conversation_id: str = Field(...)

class MessageSchema(MessageBase):
    id: str
    conversation_id: str

    class Config:
        from_attributes = True

class ConversationBase(BaseModel):
    title: str = Field(..., max_length=200)
    category: str = Field("General", max_length=100)

class ConversationCreate(ConversationBase):
    id: str = Field(...)

class ConversationSchema(ConversationBase):
    id: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageSchema] = []

    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    text: str = Field(..., min_length=1)
