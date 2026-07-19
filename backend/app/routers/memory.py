from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.memory import MemoryCreate, MemoryUpdate, MemorySchema, MemorySearchResult
from app.services.memory_service import memory_service

router = APIRouter(prefix="/memory", tags=["Memory Bank"])


@router.get("", response_model=List[MemorySchema])
def read_memories(category: Optional[str] = None, db: Session = Depends(get_db)):
    """List TARA's long-term memory fact references, ranked by importance."""
    return memory_service.get_memories(db, category)


@router.post("", response_model=MemorySchema, status_code=status.HTTP_201_CREATED)
def create_memory_record(request: MemoryCreate, db: Session = Depends(get_db)):
    """Ingest a new fact / user preference into memory."""
    return memory_service.create_memory(db, request)


@router.get("/search", response_model=List[MemorySearchResult])
def search_memories(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Semantic keyword search over all memories, ranked by relevance × importance."""
    return memory_service.search_memories(db, q, limit=limit)


@router.get("/ranked", response_model=List[MemorySchema])
def ranked_memories(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return memories sorted by importance score × recency."""
    return memory_service.get_ranked_memories(db, limit=limit)


@router.delete("/expired", status_code=status.HTTP_200_OK)
def purge_expired_memories(db: Session = Depends(get_db)):
    """Purge all memories whose expires_at timestamp has passed."""
    count = memory_service.expire_old_memories(db)
    return {"status": "purged", "count": count}


@router.put("/{memory_id}", response_model=MemorySchema)
def update_memory_record(memory_id: str, request: MemoryUpdate, db: Session = Depends(get_db)):
    """Update / edit details of a memory fact."""
    mem = memory_service.update_memory(db, memory_id, request)
    if not mem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Memory fact '{memory_id}' not found for updating."
        )
    return mem


@router.delete("/{memory_id}", status_code=status.HTTP_200_OK)
def delete_memory_record(memory_id: str, db: Session = Depends(get_db)):
    """Purge a fact from TARA's memory bank."""
    mem = memory_service.delete_memory(db, memory_id)
    if not mem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Memory fact '{memory_id}' not found."
        )
    return {"status": "purged", "id": memory_id}

