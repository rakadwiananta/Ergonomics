import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

// Custom Hook for WebSocket Management
const useWebSocket = (url) => {
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  
  useEffect(() => {
    const ws = new WebSocket(url);
    
    ws.onopen = () => {
      setSocket(ws);
      setStatus('connected');
    };
    
    ws.onmessage = (event) => {
      setLastMessage(event);
    };
    
    ws.onerror = () => {
      setStatus('error');
    };
    
    ws.onclose = () => {
      setStatus('disconnected');
      setTimeout(() => {
        setStatus('reconnecting');
      }, 3000);
    };
    
    return () => {
      ws.close();
    };
  }, [url]);
  
  return { socket, status, lastMessage };
};

function App() {
  // Core State Management
  const [postureData, setPostureData] = useState({
    detected: false,
    angles: {
      left_elbow: 0,
      right_elbow: 0,
      left_shoulder: 0,
      right_shoulder: 0,
      back: 0,
      neck: 0,
      left_knee: 0,
      right_knee: 0
    },
    scores: {
      arms: 0,
      back: 0,
      neck: 0,
      legs: 0
    },
    total_score: 0,
    risk_level: 'NOT_DETECTED',
    recommendations: [],
    session_duration: 0
  });

  const [imageUrl, setImageUrl] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('Connecting...');
  
  // Session Statistics
  const [sessionStats, setSessionStats] = useState({
    sessionId: null,
    startTime: Date.now(),
    duration: 0,
    framesProcessed: 0,
    goodPostureTime: 0,
    poorPostureTime: 0,
    alertCount: 0,
    goodPosturePercentage: 0,
    riskDistribution: {
      EXCELLENT: 0,
      GOOD: 0,
      FAIR: 0,
      POOR: 0,
      CRITICAL: 0
    }
  });

  // UI State
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  // Settings
  const [settings, setSettings] = useState({
    soundEnabled: true,
    alertThreshold: 10,
    frameRate: 30,
    showSkeleton: true,
    showAngles: true,
    autoRecord: false,
    theme: 'light'
  });

  // History and Analytics
  const [postureHistory, setPostureHistory] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  
  // Refs
  const wsRef = useRef(null);
  const imageUrlRef = useRef('');
  const audioRef = useRef(new Audio('/alert-sound.mp3'));
  const recordingDataRef = useRef([]);
  const alertTimeoutRef = useRef(null);

  // WebSocket Connection Effect
  useEffect(() => {
    const connectWebSocket = () => {
      const ws = new WebSocket('ws://localhost:8000/ws');
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setConnectionStatus('Connected');
        setSessionStats(prev => ({
          ...prev,
          sessionId: Date.now().toString(),
          startTime: Date.now()
        }));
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
              handlePostureData(data);
            } else if (data.type === 'session_end') {
              handleSessionEnd(data.stats);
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
        
        // Auto-reconnect after 3 seconds
        setTimeout(() => {
          if (!isPaused) {
            setConnectionStatus('Reconnecting...');
            connectWebSocket();
          }
        }, 3000);
      };
    };

    if (!isPaused) {
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
      }
      if (alertTimeoutRef.current) {
        clearTimeout(alertTimeoutRef.current);
      }
    };
  }, [isPaused]);

  // Handle incoming posture data
  const handlePostureData = useCallback((data) => {
    setPostureData(data);
    
    // Update session statistics
    setSessionStats(prev => {
      const newStats = { ...prev };
      newStats.duration = Math.floor((Date.now() - prev.startTime) / 1000);
      newStats.framesProcessed++;
      
      // Update risk distribution
      if (data.risk_level in newStats.riskDistribution) {
        newStats.riskDistribution[data.risk_level]++;
      }
      
      // Calculate good posture time
      if (data.risk_level === 'EXCELLENT' || data.risk_level === 'GOOD') {
        newStats.goodPostureTime++;
      } else if (data.risk_level === 'POOR' || data.risk_level === 'CRITICAL') {
        newStats.poorPostureTime++;
      }
      
      // Calculate percentage
      if (newStats.framesProcessed > 0) {
        newStats.goodPosturePercentage = Math.round(
          (newStats.goodPostureTime / newStats.framesProcessed) * 100
        );
      }
      
      return newStats;
    });
    
    // Add to history
    setPostureHistory(prev => {
      const newHistory = [...prev, {
        timestamp: Date.now(),
        risk_level: data.risk_level,
        total_score: data.total_score,
        angles: data.angles
      }];
      // Keep only last 500 entries
      return newHistory.slice(-500);
    });
    
    // Check for alerts
    if (data.alert && settings.soundEnabled) {
      showAlertNotification(data.alert_message || 'Poor posture detected!');
      playAlertSound();
    }
    
    // Record data if recording
    if (isRecording) {
      recordingDataRef.current.push({
        timestamp: Date.now(),
        ...data
      });
    }
  }, [settings.soundEnabled, isRecording]);

  // Handle session end
  const handleSessionEnd = (stats) => {
    console.log('Session ended with stats:', stats);
    setSessionStats(prev => ({
      ...prev,
      ...stats
    }));
    
    // Show session summary
    showAlertNotification(`Session ended. Good posture: ${stats.good_posture_percentage}%`);
  };

  // Alert functions
  const showAlertNotification = (message) => {
    setAlertMessage(message);
    setShowAlert(true);
    setSessionStats(prev => ({
      ...prev,
      alertCount: prev.alertCount + 1
    }));
    
    // Auto-hide after 5 seconds
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
    }
    alertTimeoutRef.current = setTimeout(() => {
      setShowAlert(false);
    }, 5000);
  };

  const playAlertSound = () => {
    if (settings.soundEnabled && audioRef.current) {
      audioRef.current.play().catch(e => console.log('Audio play failed:', e));
    }
  };

  // Control functions
  const togglePause = () => {
    setIsPaused(!isPaused);
    if (!isPaused && wsRef.current) {
      wsRef.current.close();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      // Stop recording and save data
      const recordedData = recordingDataRef.current;
      downloadRecordedData(recordedData);
      recordingDataRef.current = [];
    }
    setIsRecording(!isRecording);
  };

  const downloadRecordedData = (data) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `posture-recording-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetSession = () => {
    setSessionStats({
      sessionId: Date.now().toString(),
      startTime: Date.now(),
      duration: 0,
      framesProcessed: 0,
      goodPostureTime: 0,
      poorPostureTime: 0,
      alertCount: 0,
      goodPosturePercentage: 0,
      riskDistribution: {
        EXCELLENT: 0,
        GOOD: 0,
        FAIR: 0,
        POOR: 0,
        CRITICAL: 0
      }
    });
    setPostureHistory([]);
  };

  // Fetch analytics data
  const fetchAnalytics = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/analytics');
      const data = await response.json();
      setAnalyticsData(data);
      setShowAnalytics(true);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    }
  };

  // Helper functions for UI
  const getRiskLevelClass = () => {
    const riskClasses = {
      'EXCELLENT': 'risk-excellent',
      'GOOD': 'risk-good',
      'FAIR': 'risk-fair',
      'POOR': 'risk-poor',
      'CRITICAL': 'risk-critical',
      'NOT_DETECTED': 'risk-unknown'
    };
    return riskClasses[postureData.risk_level] || 'risk-unknown';
  };

  const getScoreClass = (score) => {
    if (score === 0) return 'score-unknown';
    if (score === 1) return 'score-excellent';
    if (score === 2) return 'score-good';
    if (score === 3) return 'score-poor';
    return 'score-critical';
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate trend for angles
  const calculateTrend = (angleHistory) => {
    if (angleHistory.length < 2) return 'stable';
    const recent = angleHistory.slice(-10);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const lastValue = recent[recent.length - 1];
    if (lastValue > avg + 5) return 'worsening';
    if (lastValue < avg - 5) return 'improving';
    return 'stable';
  };

  return (
    <div className={`App ${settings.theme}`}>
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1>🦴 Ergonomic Posture Monitor Pro</h1>
          <span className={`connection-badge ${connectionStatus.toLowerCase()}`}>
            {connectionStatus}
          </span>
        </div>
        <div className="header-right">
          <button 
            className="header-btn"
            onClick={togglePause}
            title={isPaused ? "Resume" : "Pause"}
          >
            {isPaused ? '▶️' : '⏸️'}
          </button>
          <button 
            className={`header-btn ${isRecording ? 'recording' : ''}`}
            onClick={toggleRecording}
            title={isRecording ? "Stop Recording" : "Start Recording"}
          >
            {isRecording ? '⏹️' : '⏺️'}
          </button>
          <button 
            className="header-btn"
            onClick={resetSession}
            title="Reset Session"
          >
            🔄
          </button>
          <button 
            className="header-btn"
            onClick={() => setShowSettings(!showSettings)}
            title="Settings"
          >
            ⚙️
          </button>
          <button 
            className="header-btn"
            onClick={fetchAnalytics}
            title="Analytics"
          >
            📊
          </button>
          <button 
            className="header-btn"
            onClick={() => setShowHistory(!showHistory)}
            title="History"
          >
            📜
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-container">
        {/* Video Stream Section */}
        <div className="video-section">
          <div className="video-container">
            {imageUrl && !isPaused ? (
              <img src={imageUrl} alt="Posture Stream" className="video-stream" />
            ) : (
              <div className="video-placeholder">
                <div className="placeholder-content">
                  {isPaused ? (
                    <>
                      <span className="placeholder-icon">⏸️</span>
                      <p>Stream Paused</p>
                      <button onClick={togglePause}>Resume Stream</button>
                    </>
                  ) : (
                    <>
                      <span className="placeholder-icon">📹</span>
                      <p>Waiting for video stream...</p>
                      <div className="loading-spinner"></div>
                    </>
                  )}
                </div>
              </div>
            )}
            
            {/* Video Overlay Controls */}
            <div className="video-overlay">
              <div className="overlay-top">
                {isRecording && (
                  <span className="recording-indicator">
                    🔴 Recording: {formatTime(Math.floor((Date.now() - sessionStats.startTime) / 1000))}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="quick-stats">
            <div className="stat-card">
              <span className="stat-icon">⏱️</span>
              <div>
                <span className="stat-label">Session Time</span>
                <span className="stat-value">{formatTime(sessionStats.duration)}</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">✅</span>
              <div>
                <span className="stat-label">Good Posture</span>
                <span className="stat-value">{sessionStats.goodPosturePercentage}%</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">⚠️</span>
              <div>
                <span className="stat-label">Alerts</span>
                <span className="stat-value">{sessionStats.alertCount}</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">📊</span>
              <div>
                <span className="stat-label">Frames</span>
                <span className="stat-value">{sessionStats.framesProcessed}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Section */}
        <div className="dashboard-section">
          {/* Risk Level Card */}
          <div className="risk-card">
            <h3>Risk Assessment</h3>
            <div className={`risk-indicator ${getRiskLevelClass()}`}>
              <div className="risk-level-text">{postureData.risk_level}</div>
              <div className="risk-score">Score: {postureData.total_score}</div>
            </div>
            <div className="risk-meter">
              <div className="meter-bar">
                <div 
                  className="meter-fill"
                  style={{ 
                    width: `${(postureData.total_score / 16) * 100}%`,
                    backgroundColor: getRiskLevelColor(postureData.risk_level)
                  }}
                />
              </div>
              <div className="meter-labels">
                <span>Low</span>
                <span>Medium</span>
                <span>High</span>
              </div>
            </div>
          </div>

          {/* Body Scores Card */}
          <div className="scores-card">
            <h3>Body Part Analysis</h3>
            <div className="scores-grid">
              {Object.entries(postureData.scores).map(([part, score]) => (
                <div key={part} className="score-item">
                  <div className="score-header">
                    <span className="score-label">
                      {part.charAt(0).toUpperCase() + part.slice(1)}
                    </span>
                    <span className={`score-badge ${getScoreClass(score)}`}>
                      {score}
                    </span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-fill"
                      style={{
                        width: `${(score / 4) * 100}%`,
                        backgroundColor: getScoreColor(score)
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Angles Card */}
          <div className="angles-card">
            <h3>Joint Angles</h3>
            <div className="angles-grid">
              {Object.entries(postureData.angles).map(([joint, angle]) => {
                const angleHistory = postureHistory
                  .slice(-20)
                  .map(h => h.angles[joint]);
                const trend = calculateTrend(angleHistory);
                
                return (
                  <div key={joint} className="angle-item">
                    <div className="angle-info">
                      <span className="angle-label">
                        {formatJointName(joint)}
                      </span>
                      <span className="angle-value">{angle.toFixed(1)}°</span>
                    </div>
                    <span className={`angle-trend ${trend}`}>
                      {trend === 'improving' ? '↗️' : trend === 'worsening' ? '↘️' : '→'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recommendations Card */}
          <div className="recommendations-card">
            <h3>Recommendations</h3>
            {postureData.recommendations.length > 0 ? (
              <ul className="recommendations-list">
                {postureData.recommendations.map((rec, index) => (
                  <li key={index} className="recommendation-item">
                    <span className="rec-icon">💡</span>
                    <span className="rec-text">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="no-recommendations">
                <span className="success-icon">✅</span>
                <p>Great job! Maintain your current posture.</p>
              </div>
            )}
          </div>

          {/* Risk Distribution Chart */}
          <div className="distribution-card">
            <h3>Risk Distribution</h3>
            <div className="distribution-bars">
              {Object.entries(sessionStats.riskDistribution).map(([level, count]) => {
                const percentage = sessionStats.framesProcessed > 0 
                  ? (count / sessionStats.framesProcessed) * 100 
                  : 0;
                
                return (
                  <div key={level} className="distribution-item">
                    <span className="dist-label">{level}</span>
                    <div className="dist-bar">
                      <div 
                        className="dist-fill"
                        style={{
                          height: `${percentage}%`,
                          backgroundColor: getRiskLevelColor(level)
                        }}
                      />
                    </div>
                    <span className="dist-value">{percentage.toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Alert Modal */}
      {showAlert && (
        <div className="modal-overlay" onClick={() => setShowAlert(false)}>
          <div className="alert-modal" onClick={(e) => e.stopPropagation()}>
            <div className="alert-header">
              <span className="alert-icon">⚠️</span>
              <h3>Posture Alert</h3>
            </div>
            <div className="alert-body">
              <p>{alertMessage}</p>
            </div>
            <div className="alert-footer">
              <button className="btn-primary" onClick={() => setShowAlert(false)}>
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>⚙️ Settings</h3>
              <button className="close-btn" onClick={() => setShowSettings(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="settings-group">
                <label className="setting-item">
                  <input 
                    type="checkbox" 
                    checked={settings.soundEnabled}
                    onChange={(e) => setSettings({...settings, soundEnabled: e.target.checked})}
                  />
                  <span>Enable Sound Alerts</span>
                </label>
                <label className="setting-item">
                  <input 
                    type="checkbox" 
                    checked={settings.showSkeleton}
                    onChange={(e) => setSettings({...settings, showSkeleton: e.target.checked})}
                  />
                  <span>Show Skeleton Overlay</span>
                </label>
                <label className="setting-item">
                  <input 
                    type="checkbox" 
                    checked={settings.showAngles}
                    onChange={(e) => setSettings({...settings, showAngles: e.target.checked})}
                  />
                  <span>Show Angle Values</span>
                </label>
                <label className="setting-item">
                  <input 
                    type="checkbox" 
                    checked={settings.autoRecord}
                    onChange={(e) => setSettings({...settings, autoRecord: e.target.checked})}
                  />
                  <span>Auto-Record Sessions</span>
                </label>
              </div>
              
              <div className="settings-group">
                <label className="setting-label">
                  Alert Threshold (seconds)
                  <input 
                    type="range" 
                    min="5" 
                    max="60" 
                    value={settings.alertThreshold}
                    onChange={(e) => setSettings({...settings, alertThreshold: parseInt(e.target.value)})}
                  />
                  <span className="range-value">{settings.alertThreshold}s</span>
                </label>
              </div>
              
              <div className="settings-group">
                <label className="setting-label">
                  Frame Rate
                  <select 
                    value={settings.frameRate}
                    onChange={(e) => setSettings({...settings, frameRate: parseInt(e.target.value)})}
                  >
                    <option value="15">15 FPS</option>
                    <option value="30">30 FPS</option>
                    <option value="60">60 FPS</option>
                  </select>
                </label>
              </div>
              
              <div className="settings-group">
                <label className="setting-label">
                  Theme
                  <select 
                    value={settings.theme}
                    onChange={(e) => setSettings({...settings, theme: e.target.value})}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="auto">Auto</option>
                  </select>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setShowSettings(false)}>
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalytics && analyticsData && (
        <div className="modal-overlay" onClick={() => setShowAnalytics(false)}>
          <div className="analytics-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Analytics Dashboard</h3>
              <button className="close-btn" onClick={() => setShowAnalytics(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="analytics-grid">
                <div className="analytics-card">
                  <h4>Average Angles</h4>
                  <div className="analytics-data">
                    {analyticsData.angle_averages && Object.entries(analyticsData.angle_averages).map(([angle, avg]) => (
                      <div key={angle} className="data-row">
                        <span>{formatJointName(angle)}</span>
                        <span>{avg.toFixed(1)}°</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="analytics-card">
                  <h4>Risk Distribution</h4>
                  <div className="analytics-data">
                    {analyticsData.risk_distribution && Object.entries(analyticsData.risk_distribution).map(([level, count]) => (
                      <div key={level} className="data-row">
                        <span>{level}</span>
                        <span>{count} readings</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="analytics-card">
                  <h4>Session Summary</h4>
                  <div className="analytics-data">
                    <div className="data-row">
                      <span>Total Readings</span>
                      <span>{analyticsData.total_readings}</span>
                    </div>
                    <div className="data-row">
                      <span>Session Duration</span>
                      <span>{formatTime(sessionStats.duration)}</span>
                    </div>
                    <div className="data-row">
                      <span>Good Posture Rate</span>
                      <span>{sessionStats.goodPosturePercentage}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="modal-overlay" onClick={() => setShowHistory(false)}>
          <div className="history-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📜 Posture History</h3>
              <button className="close-btn" onClick={() => setShowHistory(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="history-chart">
                {postureHistory.slice(-50).map((entry, index) => (
                  <div 
                    key={index} 
                    className="history-bar"
                    style={{
                      height: `${(entry.total_score / 16) * 100}%`,
                      backgroundColor: getRiskLevelColor(entry.risk_level)
                    }}
                    title={`Score: ${entry.total_score} - ${entry.risk_level}`}
                  />
                ))}
              </div>
              <div className="history-legend">
                <span>← Older</span>
                <span>Timeline</span>
                <span>Newer →</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-section">
            <span className="footer-label">Posture Score</span>
            <span className={`footer-value ${getRiskLevelClass()}`}>
              {postureData.total_score}/16
            </span>
          </div>
          <div className="footer-section">
            <span className="footer-label">Session Progress</span>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${sessionStats.goodPosturePercentage}%` }}
              />
            </div>
          </div>
          <div className="footer-section">
            <span className="footer-label">Status</span>
            <span className="footer-status">
              {postureData.detected ? '🟢 Tracking' : '🔴 Not Detected'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Helper Functions
const getRiskLevelColor = (level) => {
  const colors = {
    'EXCELLENT': '#10b981',
    'GOOD': '#34d399',
    'FAIR': '#fbbf24',
    'POOR': '#fb923c',
    'CRITICAL': '#ef4444',
    'NOT_DETECTED': '#9ca3af'
  };
  return colors[level] || '#9ca3af';
};

const getScoreColor = (score) => {
  if (score <= 1) return '#10b981';
  if (score === 2) return '#fbbf24';
  if (score === 3) return '#fb923c';
  return '#ef4444';
};

const formatJointName = (joint) => {
  return joint.split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default App;
