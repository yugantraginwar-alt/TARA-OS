from datetime import datetime
from sqlalchemy import Column, String, Boolean, Integer, Float, DateTime, Text, ForeignKey
from app.core.database import Base

class Plugin(Base):
    __tablename__ = "plugins"

    id = Column(String(50), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    version = Column(String(30), default="1.0.0")
    description = Column(Text, nullable=True)
    permissions = Column(Text, default="none")              # Comma-separated list
    enabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Document(Base):
    __tablename__ = "documents"

    id = Column(String(50), primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    file_type = Column(String(30), nullable=False)           # 'pdf', 'txt', 'md', etc.
    file_path = Column(String(500), nullable=True)
    size = Column(Integer, default=0)
    metadata_json = Column(Text, default="{}")               # JSON string of doc metadata
    created_at = Column(DateTime, default=datetime.utcnow)

class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(50), primary_key=True, index=True)
    document_id = Column(String(50), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    chunk_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

class EmbeddingMetadata(Base):
    __tablename__ = "embeddings_metadata"

    id = Column(String(50), primary_key=True, index=True)
    chunk_id = Column(String(50), ForeignKey("document_chunks.id", ondelete="CASCADE"), nullable=False)
    model_name = Column(String(100), nullable=False)
    dimensions = Column(Integer, default=384)
    created_at = Column(DateTime, default=datetime.utcnow)

class KnowledgeNode(Base):
    __tablename__ = "knowledge_nodes"

    id = Column(String(50), primary_key=True, index=True)
    label = Column(String(100), nullable=False)              # Entity label/name
    type = Column(String(50), default="Entity")              # e.g. Person, Place, Concept
    properties_json = Column(Text, default="{}")             # Node properties properties
    confidence = Column(Float, default=1.0)
    created_at = Column(DateTime, default=datetime.utcnow)

class KnowledgeEdge(Base):
    __tablename__ = "knowledge_edges"

    id = Column(String(50), primary_key=True, index=True)
    source_id = Column(String(50), ForeignKey("knowledge_nodes.id", ondelete="CASCADE"), nullable=False)
    target_id = Column(String(50), ForeignKey("knowledge_nodes.id", ondelete="CASCADE"), nullable=False)
    relation = Column(String(100), nullable=False)           # Relationship label
    confidence = Column(Float, default=1.0)
    properties_json = Column(Text, default="{}")             # Edge properties
    created_at = Column(DateTime, default=datetime.utcnow)

class AgentLog(Base):
    __tablename__ = "agent_logs"

    id = Column(String(50), primary_key=True, index=True)
    agent_name = Column(String(50), nullable=False)          # Planner, Researcher, Critic, etc.
    status = Column(String(30), default="idle")              # running, success, failed
    message = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

class ToolLog(Base):
    __tablename__ = "tool_logs"

    id = Column(String(50), primary_key=True, index=True)
    tool_name = Column(String(50), nullable=False)           # Calculator, Filesystem, etc.
    status = Column(String(30), default="success")           # success, error
    input_params = Column(Text, default="{}")
    output_result = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
