import uuid
from typing import List, Optional
from loguru import logger
from sqlalchemy.orm import Session
from app.models.advanced_ai import Document, DocumentChunk, EmbeddingMetadata
from app.repositories.advanced_ai_repository import document_repo, document_chunk_repo, embeddings_metadata_repo

# ------------------------------------------------------------------
# Embedding and Retriever Interfaces (No model hardcoding)
# ------------------------------------------------------------------
class EmbeddingInterface:
    def compute_embedding(self, text: str) -> List[float]:
        """Compute virtual/simulated embedding vector representation."""
        # Simple deterministic vector mock
        return [float(ord(c)) for c in text[:10]] + [0.0] * (384 - len(text[:10]))

class RetrieverInterface:
    def retrieve(self, db: Session, query: str, limit: int = 5) -> List[DocumentChunk]:
        """Simulate semantic retrieval layer using string scoring fallback."""
        chunks = db.query(DocumentChunk).all()
        # Mock retrieval ranking based on keyword overlap
        ranked = sorted(
            chunks,
            key=lambda c: sum(1 for word in query.lower().split() if word in c.content.lower()),
            reverse=True
        )
        return ranked[:limit]

# ------------------------------------------------------------------
# Chunker Service & Context Builder
# ------------------------------------------------------------------
class ChunkService:
    def split_text(self, text: str, chunk_size: int = 200, overlap: int = 50) -> List[str]:
        words = text.split()
        chunks = []
        for i in range(0, len(words), chunk_size - overlap):
            chunk_words = words[i:i + chunk_size]
            chunks.append(" ".join(chunk_words))
            if i + chunk_size >= len(words):
                break
        return chunks

class ContextBuilder:
    def build_context(self, chunks: List[DocumentChunk]) -> str:
        if not chunks:
            return "No relevant context found."
        context_parts = []
        for idx, chunk in enumerate(chunks):
            context_parts.append(f"[Source Chunk {idx+1}]: {chunk.content}")
        return "\n\n".join(context_parts)

class RankingLayer:
    def rerank(self, chunks: List[DocumentChunk], query: str) -> List[DocumentChunk]:
        """Simulate reranking based on matching the first query token."""
        if not chunks or not query:
            return chunks
        first_token = query.split()[0].lower()
        return sorted(chunks, key=lambda c: first_token in c.content.lower(), reverse=True)

class RAGService:
    def __init__(self):
        self.chunker = ChunkService()
        self.embedder = EmbeddingInterface()
        self.retriever = RetrieverInterface()
        self.context_builder = ContextBuilder()
        self.ranker = RankingLayer()

    def index_document(self, db: Session, name: str, file_type: str, content: str) -> Document:
        """Processes document loading: chunks the content and seeds DB tables."""
        # 1. Create document
        doc_id = f"doc-{uuid.uuid4().hex[:8]}"
        doc = Document(
            id=doc_id,
            name=name,
            file_type=file_type,
            size=len(content.encode('utf-8')),
            metadata_json="{}"
        )
        db.add(doc)
        db.commit()

        # 2. Chunk content
        chunks = self.chunker.split_text(content)
        for idx, text in enumerate(chunks):
            chunk_id = f"chunk-{uuid.uuid4().hex[:8]}"
            chunk = DocumentChunk(
                id=chunk_id,
                document_id=doc_id,
                content=text,
                chunk_index=idx
            )
            db.add(chunk)
            db.commit()

            # 3. Embedding metadata
            emb_id = f"emb-{uuid.uuid4().hex[:8]}"
            emb = EmbeddingMetadata(
                id=emb_id,
                chunk_id=chunk_id,
                model_name="all-MiniLM-L6-v2",
                dimensions=384
            )
            db.add(emb)
            db.commit()

        logger.info(f"Indexed document '{name}' into {len(chunks)} chunks.")
        return doc

    def query_rag(self, db: Session, query: str) -> str:
        """Complete RAG Pipeline: retrieve, rerank, and build LLM prompt context."""
        retrieved = self.retriever.retrieve(db, query)
        reranked = self.ranker.rerank(retrieved, query)
        return self.context_builder.build_context(reranked)

rag_service = RAGService()
