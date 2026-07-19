from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class PluginBase(BaseModel):
    name: str
    version: str = "1.0.0"
    description: Optional[str] = None
    permissions: str = "none"
    enabled: bool = False

class PluginCreate(PluginBase):
    id: str

class PluginSchema(PluginBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentBase(BaseModel):
    name: str
    file_type: str
    file_path: Optional[str] = None
    size: int = 0
    metadata_json: str = "{}"

class DocumentCreate(DocumentBase):
    pass

class DocumentSchema(DocumentBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentChunkSchema(BaseModel):
    id: str
    document_id: str
    content: str
    chunk_index: int
    created_at: datetime

    class Config:
        from_attributes = True

class KnowledgeNodeBase(BaseModel):
    label: str
    type: str = "Entity"
    properties_json: str = "{}"
    confidence: float = 1.0

class KnowledgeNodeCreate(KnowledgeNodeBase):
    id: str

class KnowledgeNodeSchema(KnowledgeNodeBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class KnowledgeEdgeBase(BaseModel):
    source_id: str
    target_id: str
    relation: str
    confidence: float = 1.0
    properties_json: str = "{}"

class KnowledgeEdgeCreate(KnowledgeEdgeBase):
    pass

class KnowledgeEdgeSchema(KnowledgeEdgeBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class AgentLogBase(BaseModel):
    agent_name: str
    status: str
    message: Optional[str] = None

class AgentLogSchema(AgentLogBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True

class ToolLogBase(BaseModel):
    tool_name: str
    status: str
    input_params: str
    output_result: Optional[str] = None

class ToolLogSchema(ToolLogBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True
