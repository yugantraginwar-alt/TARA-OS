import json
from loguru import logger
from sqlalchemy.orm import Session
from app.models.advanced_ai import Document
from app.repositories.advanced_ai_repository import document_repo
from app.services.rag_service import rag_service

class DocumentEngine:
    """Supports document parsers (PDF, TXT, MD, DOCX, CSV, JSON) and search querying."""
    
    def parse_and_index(self, db: Session, name: str, file_type: str, raw_content: str) -> Document:
        file_type = file_type.lower()
        parsed_text = ""

        if file_type == "json":
            try:
                data = json.loads(raw_content)
                parsed_text = json.dumps(data, indent=2)
            except Exception:
                parsed_text = raw_content
        elif file_type in ["csv", "txt", "md", "docx", "pdf"]:
            # Abstract stubs representing extraction/parsing layer
            parsed_text = f"--- Document Name: {name} ({file_type.upper()}) ---\n" + raw_content
        else:
            parsed_text = raw_content

        # Index via RAG service
        return rag_service.index_document(db, name, file_type, parsed_text)

    def search_documents(self, db: Session, query: str) -> list:
        logger.info(f"Searching documents matching query: '{query}'")
        # Query matching documents using case-insensitive check
        all_docs = document_repo.get_multi(db)
        return [
            d for d in all_docs 
            if query.lower() in d.name.lower() or query.lower() in d.file_type.lower()
        ]

document_engine = DocumentEngine()
