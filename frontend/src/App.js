import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  // State management
  const [leftElbowScore, setLeftElbowScore] = useState(0);
  const [rightElbowScore, setRightElbowScore] = useState(0);
  const [backScore, setBackScore] = useState(0);
  const [leftElbowAngle, setLeftElbowAngle] = useState(0);
  const [rightElbowAngle, setRightElbowAngle] = useState(0);
  const [backAngle, setBackAngle] = useState(0);
  const [riskLevel, setRiskLevel] = useState('TIDAK TERDETEKSI');
  const [connectionStatus, setConnectionStatus] = useState('Connecting...');
  const [imageUrl, setImageUrl] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  
  const wsRef = useRef(null);
  const imageUrlRef = useRef('');

  useEffect(() => {
    // WebSocket connection
    const connectWebSocket = () => {
      const ws = new WebSocket('ws://localhost:8000/ws');
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setConnectionStatus('Connected');
      };

      ws.onmessage = (event) => {
        if (event.data instanceof Blob) {
          // Handle image data
          if (imageUrlRef.current) {
            URL.revokeObjectURL(imageUrlRef.current);
          }
          const url = URL.createObjectURL(event.data);
          imageUrlRef.current = url;
          setImageUrl(url);
        } else {
          // Handle JSON data
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'data') {
              setLeftElbowScore(data.left_elbow_score);
              setRightElbowScore(data.right_elbow_score);
              setBackScore(data.back_score);
              setLeftElbowAngle(data.left_elbow_angle);
              setRightElbowAngle(data.right_elbow_angle);
              setBackAngle(data.back_angle);
              setRiskLevel(data.risk_level);
              setRecommendations(data.recommendations || []);
            }
          } catch (error) {
            console.error('Error parsing JSON:', error);
          }
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('Error');
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setConnectionStatus('Disconnected');
        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          setConnectionStatus('Reconnecting...');
          connectWebSocket();
        }, 3000);
      };
    };

    connectWebSocket();

    // Cleanup function
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
      }
    };
  }, []);

  // Determine risk level class for styling
  const getRiskLevelClass = () => {
    switch (riskLevel) {
      case 'AMAN':
        return 'risk-safe';
      case 'WASPADA':
        return 'risk-warning';
      case 'RISIKO TINGGI':
        return 'risk-high';
      default:
        return 'risk-unknown';
    }
  };

  // Determine score color
  const getScoreClass = (score) => {
    if (score === 0) return 'score-unknown';
    if (score === 1) return 'score-good';
    if (score === 2) return 'score-warning';
    return 'score-bad';
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🦴 Automatic Ergonomic Postural Risk Monitoring</h1>
        <div className={`connection-status ${connectionStatus === 'Connected' ? 'connected' : 'disconnected'}`}>
          Status: {connectionStatus}
        </div>
      </header>

      <div className="main-container">
        <div className="video-container">
          <h2>Live Posture Analysis</h2>
          {imageUrl ? (
            <img src={imageUrl} alt="Posture Stream" className="video-stream" />
          ) : (
            <div className="video-placeholder">
              <p>Waiting for video stream...</p>
            </div>
          )}
        </div>

        <div className="dashboard">
          <h2>Ergonomic Assessment Dashboard</h2>
          
          <div className="risk-level-container">
            <h3>Overall Risk Level</h3>
            <div className={`risk-level ${getRiskLevelClass()}`}>
              {riskLevel}
            </div>
          </div>

          <div className="scores-grid">
            <div className="score-card">
              <h4>Left Elbow</h4>
              <div className="angle-display">{leftElbowAngle}°</div>
              <div className={`score ${getScoreClass(leftElbowScore)}`}>
                Score: {leftElbowScore}
              </div>
              <div className="score-info">
                {leftElbowScore === 1 ? '✅ Optimal' : leftElbowScore === 2 ? '⚠️ Adjust' : '—'}
              </div>
            </div>

            <div className="score-card">
              <h4>Right Elbow</h4>
              <div className="angle-display">{rightElbowAngle}°</div>
              <div className={`score ${getScoreClass(rightElbowScore)}`}>
                Score: {rightElbowScore}
              </div>
              <div className="score-info">
                {rightElbowScore === 1 ? '✅ Optimal' : rightElbowScore === 2 ? '⚠️ Adjust' : '—'}
              </div>
            </div>

            <div className="score-card">
              <h4>Back Posture</h4>
              <div className="angle-display">{backAngle}°</div>
              <div className={`score ${getScoreClass(backScore)}`}>
                Score: {backScore}
              </div>
              <div className="score-info">
                {backScore === 1 ? '✅ Upright' : backScore === 2 ? '⚠️ Slight Bend' : backScore === 3 ? '❌ Bent' : '—'}
              </div>
            </div>
          </div>

          <div className="recommendations">
            <h3>Recommendations</h3>
            {recommendations.length > 0 ? (
              <ul>
                {recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            ) : (
              <p className="no-recommendations">Maintain current posture</p>
            )}
          </div>

          <div className="legend">
            <h4>Score Legend:</h4>
            <ul>
              <li><span className="legend-dot good"></span> Score 1: Optimal position</li>
              <li><span className="legend-dot warning"></span> Score 2: Needs adjustment</li>
              <li><span className="legend-dot bad"></span> Score 3: Poor position</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
