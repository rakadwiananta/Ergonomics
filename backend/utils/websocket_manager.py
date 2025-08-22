import asyncio
import json
import logging
from typing import Dict, Set, Optional, Callable
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime

logger = logging.getLogger(__name__)

class WebSocketManager:
    def __init__(self):
        """Initialize WebSocket manager."""
        self.active_connections: Set[WebSocket] = set()
        self.connection_data: Dict[WebSocket, Dict] = {}
        self.message_handlers: Dict[str, Callable] = {}
        
    async def connect(self, websocket: WebSocket, client_id: str = None):
        """Accept WebSocket connection."""
        await websocket.accept()
        self.active_connections.add(websocket)
        
        # Store connection data
        self.connection_data[websocket] = {
            "client_id": client_id or f"client_{len(self.active_connections)}",
            "connected_at": datetime.now().isoformat(),
            "last_activity": datetime.now().isoformat()
        }
        
        logger.info(f"WebSocket connected: {self.connection_data[websocket]['client_id']}")
        
        # Send welcome message
        await self.send_personal_message({
            "type": "connection_established",
            "client_id": self.connection_data[websocket]["client_id"],
            "timestamp": datetime.now().isoformat()
        }, websocket)
    
    def disconnect(self, websocket: WebSocket):
        """Remove WebSocket connection."""
        if websocket in self.active_connections:
            client_id = self.connection_data.get(websocket, {}).get("client_id", "unknown")
            self.active_connections.remove(websocket)
            if websocket in self.connection_data:
                del self.connection_data[websocket]
            logger.info(f"WebSocket disconnected: {client_id}")
    
    async def send_personal_message(self, message: Dict, websocket: WebSocket):
        """Send message to specific WebSocket connection."""
        try:
            await websocket.send_text(json.dumps(message))
            if websocket in self.connection_data:
                self.connection_data[websocket]["last_activity"] = datetime.now().isoformat()
        except Exception as e:
            logger.error(f"Error sending personal message: {e}")
            self.disconnect(websocket)
    
    async def broadcast(self, message: Dict):
        """Broadcast message to all connected clients."""
        if not self.active_connections:
            return
        
        # Add timestamp if not present
        if "timestamp" not in message:
            message["timestamp"] = datetime.now().isoformat()
        
        # Convert to JSON once
        message_json = json.dumps(message)
        
        # Send to all connections
        disconnected = set()
        for websocket in self.active_connections:
            try:
                await websocket.send_text(message_json)
                if websocket in self.connection_data:
                    self.connection_data[websocket]["last_activity"] = datetime.now().isoformat()
            except Exception as e:
                logger.error(f"Error broadcasting message: {e}")
                disconnected.add(websocket)
        
        # Remove disconnected connections
        for websocket in disconnected:
            self.disconnect(websocket)
    
    async def broadcast_posture_analysis(self, analysis_data: Dict):
        """Broadcast posture analysis results."""
        message = {
            "type": "posture_analysis",
            "data": analysis_data
        }
        await self.broadcast(message)
    
    async def broadcast_alert(self, alert_type: str, message: str, severity: str = "warning"):
        """Broadcast alert message."""
        alert_data = {
            "type": "alert",
            "alert_type": alert_type,
            "message": message,
            "severity": severity
        }
        await self.broadcast(alert_data)
    
    async def handle_message(self, websocket: WebSocket, message: str):
        """Handle incoming WebSocket message."""
        try:
            data = json.loads(message)
            message_type = data.get("type", "unknown")
            
            # Update last activity
            if websocket in self.connection_data:
                self.connection_data[websocket]["last_activity"] = datetime.now().isoformat()
            
            # Handle message based on type
            if message_type in self.message_handlers:
                await self.message_handlers[message_type](websocket, data)
            else:
                logger.warning(f"Unknown message type: {message_type}")
                await self.send_personal_message({
                    "type": "error",
                    "message": f"Unknown message type: {message_type}"
                }, websocket)
                
        except json.JSONDecodeError:
            logger.error("Invalid JSON message received")
            await self.send_personal_message({
                "type": "error",
                "message": "Invalid JSON format"
            }, websocket)
        except Exception as e:
            logger.error(f"Error handling message: {e}")
            await self.send_personal_message({
                "type": "error",
                "message": "Internal server error"
            }, websocket)
    
    def register_message_handler(self, message_type: str, handler: Callable):
        """Register a message handler for a specific message type."""
        self.message_handlers[message_type] = handler
    
    def get_connection_info(self) -> Dict:
        """Get information about all active connections."""
        return {
            "total_connections": len(self.active_connections),
            "connections": [
                {
                    "client_id": data["client_id"],
                    "connected_at": data["connected_at"],
                    "last_activity": data["last_activity"]
                }
                for data in self.connection_data.values()
            ]
        }
    
    async def ping_all(self):
        """Send ping to all connections to check if they're still alive."""
        await self.broadcast({
            "type": "ping",
            "timestamp": datetime.now().isoformat()
        })
    
    def cleanup_inactive_connections(self, max_inactive_minutes: int = 30):
        """Remove connections that have been inactive for too long."""
        current_time = datetime.now()
        inactive_connections = []
        
        for websocket, data in self.connection_data.items():
            last_activity = datetime.fromisoformat(data["last_activity"])
            inactive_minutes = (current_time - last_activity).total_seconds() / 60
            
            if inactive_minutes > max_inactive_minutes:
                inactive_connections.append(websocket)
        
        for websocket in inactive_connections:
            logger.info(f"Removing inactive connection: {self.connection_data[websocket]['client_id']}")
            self.disconnect(websocket)
