from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket_manager import manager
from loguru import logger

router = APIRouter(tags=["Socket Stream"])

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time telemetry streaming sync.
    """
    await manager.connect(websocket)
    try:
        while True:
            # Await incoming message context from frontend clients
            data = await websocket.receive_json()
            logger.info(f"Incoming socket command payload: {data}")
            
            # Simple Echo / Telemetry response
            reply = {
                "event": "telemetry_echo",
                "status": "online",
                "aiState": "idle",
                "data": data
            }
            await websocket.send_json(reply)
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as err:
        logger.error(f"WebSocket execution error: {err}")
        manager.disconnect(websocket)
