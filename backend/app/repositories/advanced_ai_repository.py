from sqlalchemy.orm import Session
from typing import List
from app.models.advanced_ai import (
    Plugin,
    Document,
    DocumentChunk,
    EmbeddingMetadata,
    KnowledgeNode,
    KnowledgeEdge,
    AgentLog,
    ToolLog
)
from app.repositories.base_repository import BaseRepository

class PluginRepository(BaseRepository[Plugin]):
    def __init__(self):
        super().__init__(Plugin)

    def get_by_name(self, db: Session, name: str) -> Plugin:
        return db.query(self.model).filter(self.model.name == name).first()

class DocumentRepository(BaseRepository[Document]):
    def __init__(self):
        super().__init__(Document)

class DocumentChunkRepository(BaseRepository[DocumentChunk]):
    def __init__(self):
        super().__init__(DocumentChunk)

    def get_by_document(self, db: Session, document_id: str) -> List[DocumentChunk]:
        return db.query(self.model).filter(self.model.document_id == document_id).all()

class EmbeddingMetadataRepository(BaseRepository[EmbeddingMetadata]):
    def __init__(self):
        super().__init__(EmbeddingMetadata)

class KnowledgeNodeRepository(BaseRepository[KnowledgeNode]):
    def __init__(self):
        super().__init__(KnowledgeNode)

class KnowledgeEdgeRepository(BaseRepository[KnowledgeEdge]):
    def __init__(self):
        super().__init__(KnowledgeEdge)

    def get_edges_for_node(self, db: Session, node_id: str) -> List[KnowledgeEdge]:
        return db.query(self.model).filter(
            (self.model.source_id == node_id) | (self.model.target_id == node_id)
        ).all()

class AgentLogRepository(BaseRepository[AgentLog]):
    def __init__(self):
        super().__init__(AgentLog)

class ToolLogRepository(BaseRepository[ToolLog]):
    def __init__(self):
        super().__init__(ToolLog)

plugin_repo = PluginRepository()
document_repo = DocumentRepository()
document_chunk_repo = DocumentChunkRepository()
embeddings_metadata_repo = EmbeddingMetadataRepository()
knowledge_node_repo = KnowledgeNodeRepository()
knowledge_edge_repo = KnowledgeEdgeRepository()
agent_log_repo = AgentLogRepository()
tool_log_repo = ToolLogRepository()
