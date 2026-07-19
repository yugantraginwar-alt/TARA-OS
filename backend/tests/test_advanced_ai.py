import pytest
from sqlalchemy.orm import Session
from app.models.advanced_ai import Plugin, Document, DocumentChunk, KnowledgeNode, KnowledgeEdge, AgentLog, ToolLog
from app.services.plugin_service import plugin_manager
from app.services.rag_service import rag_service
from app.services.tool_service import tool_execution_engine

def test_plugin_auto_registration_and_toggle(client, db_session):
    # 1. Trigger list plugins (forces sync database)
    res = client.get("/advanced/plugins")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 2
    
    calc_plugin = next(p for p in data if p["id"] == "plug-calc")
    assert calc_plugin["enabled"] is False

    # 2. Toggle plugin enabled state
    toggle_res = client.post(f"/advanced/plugins/{calc_plugin['id']}/toggle")
    assert toggle_res.status_code == 200
    assert toggle_res.json()["enabled"] is True

def test_document_indexing_and_rag_search(client, db_session):
    # 1. Post mock document for parsing/indexing
    doc_res = client.post("/advanced/documents?name=test_spec.md&file_type=md&content=This%20is%20TARA%20system%20AI%20instructions")
    assert doc_res.status_code == 200
    doc_data = doc_res.json()
    assert doc_data["name"] == "test_spec.md"
    assert doc_data["file_type"] == "md"

    # 2. Search list documents
    search_res = client.get("/advanced/documents")
    assert search_res.status_code == 200
    assert len(search_res.json()) >= 1

    # 3. Verify internal RAG context building
    context = rag_service.query_rag(db_session, "TARA system instructions")
    assert "TARA system AI instructions" in context

def test_knowledge_graph_defaults(client, db_session):
    res = client.get("/advanced/knowledge")
    assert res.status_code == 200
    data = res.json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) >= 2
    assert len(data["edges"]) >= 1

def test_agent_log_and_orchestration(client, db_session):
    # 1. Trigger agent run
    res = client.post("/advanced/agents/execute?query=Analyze%20TARA%20components")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"

    # 2. Retrieve agent logs timeline
    logs_res = client.get("/advanced/agents")
    assert logs_res.status_code == 200
    assert len(logs_res.json()) >= 3  # Planner, Researcher, Critic, Coordinator logs

def test_tool_execution_logs(db_session):
    # Run tool execution utility
    res = tool_execution_engine.run_tool(db_session, "calculator", {"expression": "12 * 12"})
    assert res["result"] == "144"

    # Verify db logging occurred
    logs = db_session.query(ToolLog).all()
    assert len(logs) >= 1
    assert logs[0].tool_name == "calculator"
