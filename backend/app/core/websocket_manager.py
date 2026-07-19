from typing import List
from fastapi import WebSocket
from loguru import logger

class ConnectionManager:
    """
    WebSocket Connection Manager.
    Manages active socket pools and broadcasts telemetry statuses.
    """
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Active pools: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket client disconnected. Active pools: {len(self.active_connections)}")

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: dict):
        logger.debug(f"Broadcasting websocket payload to {len(self.active_connections)} client pools.")
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as err:
                logger.error(f"Broadcast failure on socket connection: {err}")
                self.disconnect(connection)

manager = ConnectionManager()
