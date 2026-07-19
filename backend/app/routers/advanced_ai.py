import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.schemas.advanced_ai import PluginSchema, DocumentSchema, AgentLogSchema, KnowledgeNodeSchema
from app.repositories.advanced_ai_repository import plugin_repo, document_repo, agent_log_repo, knowledge_node_repo, knowledge_edge_repo
from app.services.plugin_service import plugin_manager
from app.services.document_service import document_engine
from app.services.agent_service import coordinator_agent

router = APIRouter(prefix="/advanced", tags=["Advanced AI Engine"])

# ------------------------------------------------------------------
# Plugin Endpoints
# ------------------------------------------------------------------
@router.get("/plugins", response_model=List[PluginSchema])
def list_plugins(db: Session = Depends(get_db)):
    """List all registered plugins from database."""
    plugin_manager.sync_database(db)
    return plugin_repo.get_multi(db)

@router.post("/plugins/{plugin_id}/toggle", response_model=PluginSchema)
def toggle_plugin(plugin_id: str, db: Session = Depends(get_db)):
    """Toggle the active/enabled state of a plugin."""
    plug = plugin_repo.get(db, plugin_id)
    if not plug:
        raise HTTPException(status_code=404, detail="Plugin not found")
    updated = plugin_repo.update(db, db_obj=plug, obj_in_data={"enabled": not plug.enabled})
    return updated

# ------------------------------------------------------------------
# Document Library Endpoints
# ------------------------------------------------------------------
@router.get("/documents", response_model=List[DocumentSchema])
def list_documents(db: Session = Depends(get_db)):
    """List all indexed document library records."""
    return document_repo.get_multi(db)

@router.post("/documents", response_model=DocumentSchema)
def index_document(name: str, file_type: str, content: str, db: Session = Depends(get_db)):
    """Parse, chunk, and semantically index a document into the RAG engine database."""
    return document_engine.parse_and_index(db, name, file_type, content)

# ------------------------------------------------------------------
# Knowledge Graph Endpoints
# ------------------------------------------------------------------
@router.get("/knowledge")
def get_knowledge_graph(db: Session = Depends(get_db)):
    """Retrieve full Knowledge Graph nodes and edge relationships representation."""
    nodes = knowledge_node_repo.get_multi(db)
    edges = knowledge_edge_repo.get_multi(db)
    
    # If empty, seed default demonstration nodes
    if not nodes:
        n1 = knowledge_node_repo.create(db, obj_in_data={"id": "node-1", "label": "TARA AI", "type": "Concept", "properties_json": "{}", "confidence": 1.0})
        n2 = knowledge_node_repo.create(db, obj_in_data={"id": "node-2", "label": "SQLite DB", "type": "Database", "properties_json": "{}", "confidence": 1.0})
        knowledge_edge_repo.create(db, obj_in_data={"id": "edge-1", "source_id": "node-1", "target_id": "node-2", "relation": "PERSISTS_WITH", "confidence": 1.0})
        nodes = [n1, n2]
        edges = db.query(knowledge_edge_repo.model).all()

    return {
        "nodes": [{"id": n.id, "label": n.label, "type": n.type} for n in nodes],
        "edges": [{"id": e.id, "source": e.source_id, "target": e.target_id, "relation": e.relation} for e in edges]
    }

# ------------------------------------------------------------------
# Agent Monitor Endpoints
# ------------------------------------------------------------------
@router.get("/agents", response_model=List[AgentLogSchema])
def get_agent_execution_logs(db: Session = Depends(get_db)):
    """Fetch logs timeline of Planner, Researcher, Critic, and Coordinator runs."""
    return agent_log_repo.get_multi(db)

@router.post("/agents/execute")
def execute_agent_orchestration(query: str, db: Session = Depends(get_db)):
    """Trigger the Coordinator Agent to orchestrate Planner, Research, and Critic workflows."""
    context = {"query": query}
    res_context = coordinator_agent.execute_step(db, context)
    return {
        "status": "success",
        "orchestration_outcome": res_context
    }
