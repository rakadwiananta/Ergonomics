import React, { useRef, useEffect, useState } from 'react';
import { useWebSocket } from '../utils/websocket';

const VideoStream = ({ onPostureUpdate }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [cameraPermission, setCameraPermission] = useState(false);
  
  const { 
    isConnected, 
    sendMessage, 
    lastMessage 
  } = useWebSocket('ws://localhost:8000/ws');

  useEffect(() => {
    // Handle WebSocket messages
    if (lastMessage && lastMessage.type === 'posture_analysis') {
      onPostureUpdate(lastMessage.data);
    }
  }, [lastMessage, onPostureUpdate]);

  useEffect(() => {
    startVideoStream();
    return () => {
      stopVideoStream();
    };
  }, []);

  const startVideoStream = async () => {
    try {
      setError(null);
      
      // Request camera permission
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraPermission(true);
        setIsStreaming(true);
        
        // Start sending frames to backend
        startFrameCapture();
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Tidak dapat mengakses kamera. Pastikan izin kamera diberikan.');
      setCameraPermission(false);
    }
  };

  const stopVideoStream = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  const startFrameCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const captureFrame = () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA && isConnected) {
        // Set canvas size to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert canvas to blob and send to backend
        canvas.toBlob((blob) => {
          if (blob) {
            sendMessage({
              type: 'frame_analysis',
              data: {
                frame: blob,
                timestamp: Date.now()
              }
            });
          }
        }, 'image/jpeg', 0.8);
      }
      
      // Continue capturing frames
      if (isStreaming) {
        requestAnimationFrame(captureFrame);
      }
    };

    // Start frame capture loop
    requestAnimationFrame(captureFrame);
  };

  const toggleStream = () => {
    if (isStreaming) {
      stopVideoStream();
    } else {
      startVideoStream();
    }
  };

  const getConnectionStatus = () => {
    if (!cameraPermission) return 'No Camera Access';
    if (!isConnected) return 'Disconnected';
    if (!isStreaming) return 'Stopped';
    return 'Streaming';
  };

  const getStatusColor = () => {
    if (!cameraPermission) return '#f44336';
    if (!isConnected) return '#ff9800';
    if (!isStreaming) return '#9e9e9e';
    return '#4caf50';
  };

  return (
    <div className="video-stream">
      <div className="video-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="video-element"
        />
        <canvas
          ref={canvasRef}
          className="canvas-overlay"
          style={{ display: 'none' }}
        />
        
        {/* Status overlay */}
        <div className="video-status">
          <div 
            className="status-indicator"
            style={{ backgroundColor: getStatusColor() }}
          >
            {getConnectionStatus()}
          </div>
        </div>

        {/* Controls */}
        <div className="video-controls">
          <button 
            className={`control-button ${isStreaming ? 'stop' : 'start'}`}
            onClick={toggleStream}
            disabled={!cameraPermission}
          >
            {isStreaming ? '⏹️ Stop' : '▶️ Start'}
          </button>
          
          <button 
            className="control-button refresh"
            onClick={startVideoStream}
            disabled={isStreaming}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={startVideoStream}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* Connection info */}
      <div className="connection-info">
        <div className="info-item">
          <span className="info-label">WebSocket:</span>
          <span className={`info-value ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">Camera:</span>
          <span className={`info-value ${cameraPermission ? 'connected' : 'disconnected'}`}>
            {cameraPermission ? 'Available' : 'Not Available'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default VideoStream;
