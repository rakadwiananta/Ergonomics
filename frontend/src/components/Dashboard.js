import React from 'react';
import './Dashboard.css';

const Dashboard = ({ postureData, sessionStats }) => {
  const getRiskColor = (level) => {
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
    if (score <= 2) return '#fbbf24';
    if (score <= 3) return '#fb923c';
    return '#ef4444';
  };

  return (
    <div className="dashboard-container">
      <div className="risk-indicator" style={{ backgroundColor: getRiskColor(postureData.risk_level) }}>
        <h2>{postureData.risk_level}</h2>
        <p>Overall Risk Level</p>
      </div>

      <div className="scores-section">
        <h3>Body Part Scores</h3>
        <div className="score-grid">
          {Object.entries(postureData.scores).map(([part, score]) => (
            <div key={part} className="score-item">
              <span className="score-label">{part.charAt(0).toUpperCase() + part.slice(1)}</span>
              <div className="score-bar">
                <div 
                  className="score-fill" 
                  style={{
                    width: `${(score / 4) * 100}%`,
                    backgroundColor: getScoreColor(score)
                  }}
                />
              </div>
              <span className="score-value">{score}/4</span>
            </div>
          ))}
        </div>
      </div>

      <div className="angles-section">
        <h3>Joint Angles</h3>
        <div className="angles-grid">
          {Object.entries(postureData.angles).map(([joint, angle]) => (
            <div key={joint} className="angle-item">
              <span className="angle-label">
                {joint.split('_').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ')}
              </span>
              <span className="angle-value">{angle}°</span>
            </div>
          ))}
        </div>
      </div>

      <div className="recommendations-section">
        <h3>Recommendations</h3>
        {postureData.recommendations.length > 0 ? (
          <ul className="recommendations-list">
            {postureData.recommendations.map((rec, index) => (
              <li key={index}>{rec}</li>
            ))}
          </ul>
        ) : (
          <p className="no-recommendations">Maintain current posture</p>
        )}
      </div>

      <div className="session-stats">
        <h3>Session Statistics</h3>
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-label">Duration</span>
            <span className="stat-value">{sessionStats.duration}s</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Good Posture</span>
            <span className="stat-value">{sessionStats.goodPosturePercentage}%</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Alerts</span>
            <span className="stat-value">{sessionStats.alertCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
