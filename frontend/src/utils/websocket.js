import { useState, useEffect, useCallback, useRef } from 'react';

export const useWebSocket = (url) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setError(null);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        
        // Attempt to reconnect if not a normal closure
        if (event.code !== 1000 && reconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttempts.current++;
            console.log(`Attempting to reconnect (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            connect();
          }, delay);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setError('WebSocket connection error');
      };

    } catch (err) {
      console.error('Error creating WebSocket:', err);
      setError('Failed to create WebSocket connection');
    }
  }, [url]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttempts.current = 0;
  }, []);

  const sendMessage = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
        wsRef.current.send(messageStr);
        return true;
      } catch (err) {
        console.error('Error sending WebSocket message:', err);
        return false;
      }
    } else {
      console.warn('WebSocket is not connected');
      return false;
    }
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    
    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    lastMessage,
    error,
    sendMessage,
    connect,
    disconnect
  };
};

// WebSocket connection manager for multiple connections
class WebSocketManager {
  constructor() {
    this.connections = new Map();
  }

  connect(id, url, options = {}) {
    if (this.connections.has(id)) {
      console.warn(`WebSocket connection ${id} already exists`);
      return this.connections.get(id);
    }

    const connection = {
      id,
      url,
      ws: null,
      isConnected: false,
      messageHandlers: new Set(),
      errorHandlers: new Set(),
      reconnectAttempts: 0,
      maxReconnectAttempts: options.maxReconnectAttempts || 5,
      reconnectDelay: options.reconnectDelay || 1000,
      autoReconnect: options.autoReconnect !== false
    };

    this._setupConnection(connection);
    this.connections.set(id, connection);
    
    return connection;
  }

  disconnect(id) {
    const connection = this.connections.get(id);
    if (connection) {
      if (connection.ws) {
        connection.ws.close(1000, 'Manual disconnect');
      }
      this.connections.delete(id);
    }
  }

  sendMessage(id, message) {
    const connection = this.connections.get(id);
    if (connection && connection.ws && connection.ws.readyState === WebSocket.OPEN) {
      try {
        const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
        connection.ws.send(messageStr);
        return true;
      } catch (err) {
        console.error(`Error sending message to ${id}:`, err);
        return false;
      }
    }
    return false;
  }

  addMessageHandler(id, handler) {
    const connection = this.connections.get(id);
    if (connection) {
      connection.messageHandlers.add(handler);
    }
  }

  removeMessageHandler(id, handler) {
    const connection = this.connections.get(id);
    if (connection) {
      connection.messageHandlers.delete(handler);
    }
  }

  addErrorHandler(id, handler) {
    const connection = this.connections.get(id);
    if (connection) {
      connection.errorHandlers.add(handler);
    }
  }

  removeErrorHandler(id, handler) {
    const connection = this.connections.get(id);
    if (connection) {
      connection.errorHandlers.delete(handler);
    }
  }

  _setupConnection(connection) {
    try {
      const ws = new WebSocket(connection.url);
      connection.ws = ws;

      ws.onopen = () => {
        console.log(`WebSocket ${connection.id} connected`);
        connection.isConnected = true;
        connection.reconnectAttempts = 0;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          connection.messageHandlers.forEach(handler => {
            try {
              handler(data);
            } catch (err) {
              console.error('Error in message handler:', err);
            }
          });
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onclose = (event) => {
        console.log(`WebSocket ${connection.id} disconnected:`, event.code, event.reason);
        connection.isConnected = false;
        
        if (connection.autoReconnect && event.code !== 1000 && connection.reconnectAttempts < connection.maxReconnectAttempts) {
          const delay = Math.min(connection.reconnectDelay * Math.pow(2, connection.reconnectAttempts), 30000);
          setTimeout(() => {
            connection.reconnectAttempts++;
            console.log(`Attempting to reconnect ${connection.id} (${connection.reconnectAttempts}/${connection.maxReconnectAttempts})`);
            this._setupConnection(connection);
          }, delay);
        }
      };

      ws.onerror = (error) => {
        console.error(`WebSocket ${connection.id} error:`, error);
        connection.errorHandlers.forEach(handler => {
          try {
            handler(error);
          } catch (err) {
            console.error('Error in error handler:', err);
          }
        });
      };

    } catch (err) {
      console.error(`Error creating WebSocket ${connection.id}:`, err);
    }
  }

  getConnection(id) {
    return this.connections.get(id);
  }

  getAllConnections() {
    return Array.from(this.connections.values());
  }

  disconnectAll() {
    this.connections.forEach((connection, id) => {
      this.disconnect(id);
    });
  }
}

// Global WebSocket manager instance
export const wsManager = new WebSocketManager();

// Hook for using the global WebSocket manager
export const useWebSocketManager = (id, url, options = {}) => {
  const [connection, setConnection] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const conn = wsManager.connect(id, url, options);
    setConnection(conn);

    const messageHandler = (data) => {
      setLastMessage(data);
    };

    const errorHandler = (err) => {
      setError(err);
    };

    wsManager.addMessageHandler(id, messageHandler);
    wsManager.addErrorHandler(id, errorHandler);

    return () => {
      wsManager.removeMessageHandler(id, messageHandler);
      wsManager.removeErrorHandler(id, errorHandler);
      wsManager.disconnect(id);
    };
  }, [id, url]);

  const sendMessage = useCallback((message) => {
    return wsManager.sendMessage(id, message);
  }, [id]);

  return {
    connection,
    isConnected: connection?.isConnected || false,
    lastMessage,
    error,
    sendMessage
  };
};
