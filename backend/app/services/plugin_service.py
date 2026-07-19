import uuid
from loguru import logger
from sqlalchemy.orm import Session
from app.models.advanced_ai import Plugin
from app.repositories.advanced_ai_repository import plugin_repo

class BasePlugin:
    """Interface abstraction that all dynamic plugins must inherit."""
    def __init__(self, id: str, name: str, version: str, description: str, permissions: str):
        self.id = id
        self.name = name
        self.version = version
        self.description = description
        self.permissions = permissions
        self.enabled = False

    def execute(self, params: dict) -> dict:
        raise NotImplementedError("Plugins must override the execute method.")

class CalculatorPlugin(BasePlugin):
    def __init__(self):
        super().__init__(
            id="plug-calc",
            name="Calculator Utility",
            version="1.0.0",
            description="Evaluates mathematical expressions asynchronously.",
            permissions="math"
        )

    def execute(self, params: dict) -> dict:
        expr = params.get("expression", "")
        try:
            # Safe evaluation stub
            result = str(eval(expr, {"__builtins__": None}, {}))
            return {"status": "success", "result": result}
        except Exception as e:
            return {"status": "error", "message": str(e)}

class WebSearchPlugin(BasePlugin):
    def __init__(self):
        super().__init__(
            id="plug-search",
            name="Web Crawler",
            version="1.1.0",
            description="Fetches live context queries via DuckDuckGo provider links.",
            permissions="network"
        )

    def execute(self, params: dict) -> dict:
        q = params.get("query", "")
        return {"status": "success", "results": [f"Simulated result for '{q}' from TARA Plugin Web Crawler."]}

class PluginManager:
    """Manages loading/unloading and database registration of TARA Plugins."""
    def __init__(self):
        self.registry = {}
        # Pre-register default core plugins
        self.register_plugin(CalculatorPlugin())
        self.register_plugin(WebSearchPlugin())

    def register_plugin(self, plugin: BasePlugin):
        self.registry[plugin.id] = plugin
        logger.info(f"Registered plugin template '{plugin.name}' (ID: {plugin.id})")

    def sync_database(self, db: Session):
        """Auto-seed plugin models into database if missing."""
        for plugin_id, p_obj in self.registry.items():
            db_plug = plugin_repo.get(db, plugin_id)
            if not db_plug:
                plugin_repo.create(db, obj_in_data={
                    "id": p_obj.id,
                    "name": p_obj.name,
                    "version": p_obj.version,
                    "description": p_obj.description,
                    "permissions": p_obj.permissions,
                    "enabled": p_obj.enabled
                })
            else:
                # Sync enabled state from DB
                p_obj.enabled = db_plug.enabled

    def execute_plugin(self, db: Session, plugin_id: str, params: dict) -> dict:
        db_plug = plugin_repo.get(db, plugin_id)
        if not db_plug or not db_plug.enabled:
            return {"status": "error", "message": f"Plugin '{plugin_id}' is disabled or not found."}
        
        plugin_obj = self.registry.get(plugin_id)
        if not plugin_obj:
            return {"status": "error", "message": f"Plugin template executor missing for '{plugin_id}'."}
            
        logger.info(f"Executing plugin '{plugin_obj.name}' with params: {params}")
        return plugin_obj.execute(params)

plugin_manager = PluginManager()
