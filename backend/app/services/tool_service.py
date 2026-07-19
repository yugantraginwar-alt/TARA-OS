import uuid
from loguru import logger
from sqlalchemy.orm import Session
from app.models.advanced_ai import ToolLog
from app.repositories.advanced_ai_repository import tool_log_repo

class ToolExecutionEngine:
    """Consolidated execution runner for internal TARA utilities."""
    
    def run_tool(self, db: Session, tool_name: str, params: dict) -> dict:
        tool_name = tool_name.lower()
        result = {}

        if tool_name == "calculator":
            expr = params.get("expression", "2 + 2")
            try:
                result = {"result": str(eval(expr, {"__builtins__": None}, {}))}
            except Exception as e:
                result = {"error": str(e)}
        elif tool_name == "filesystem":
            action = params.get("action", "read")
            result = {"status": "success", "message": f"Simulated filesystem '{action}' successfully."}
        elif tool_name == "browser":
            url = params.get("url", "https://google.com")
            result = {"status": "success", "opened_url": url}
        elif tool_name == "calendar":
            result = {"events": ["10:00 AM - Sprint Planning", "2:00 PM - Code Review"]}
        else:
            result = {"error": f"Tool '{tool_name}' not recognized."}

        # Log tool execution to database
        tool_log_repo.create(db, obj_in_data={
            "id": f"tlog-{uuid.uuid4().hex[:8]}",
            "tool_name": tool_name,
            "status": "error" if "error" in result else "success",
            "input_params": str(params),
            "output_result": str(result)
        })

        logger.info(f"Executed tool '{tool_name}' with outcome: {result}")
        return result

tool_execution_engine = ToolExecutionEngine()
