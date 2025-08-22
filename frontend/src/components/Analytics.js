import React, { useState, useEffect } from 'react';

const Analytics = ({ sessionStats }) => {
  const [timeRange, setTimeRange] = useState('session');
  const [analyticsData, setAnalyticsData] = useState({
    postureDistribution: {
      good: 0,
      fair: 0,
      poor: 0
    },
    warningTrends: [],
    hourlyStats: [],
    recommendations: []
  });

  useEffect(() => {
    // Calculate analytics from session stats
    const total = sessionStats.goodPosture + sessionStats.fairPosture + sessionStats.poorPosture;
    
    if (total > 0) {
      setAnalyticsData({
        postureDistribution: {
          good: Math.round((sessionStats.goodPosture / total) * 100),
          fair: Math.round((sessionStats.fairPosture / total) * 100),
          poor: Math.round((sessionStats.poorPosture / total) * 100)
        },
        warningTrends: generateWarningTrends(),
        hourlyStats: generateHourlyStats(),
        recommendations: generateRecommendations(sessionStats)
      });
    }
  }, [sessionStats]);

  const generateWarningTrends = () => {
    // Mock data for warning trends
    return [
      { time: '09:00', warnings: 2 },
      { time: '10:00', warnings: 5 },
      { time: '11:00', warnings: 3 },
      { time: '12:00', warnings: 1 },
      { time: '13:00', warnings: 4 },
      { time: '14:00', warnings: 6 },
      { time: '15:00', warnings: 2 }
    ];
  };

  const generateHourlyStats = () => {
    // Mock data for hourly statistics
    return [
      { hour: '09:00', good: 85, fair: 10, poor: 5 },
      { hour: '10:00', good: 70, fair: 20, poor: 10 },
      { hour: '11:00', good: 80, fair: 15, poor: 5 },
      { hour: '12:00', good: 90, fair: 8, poor: 2 },
      { hour: '13:00', good: 75, fair: 18, poor: 7 },
      { hour: '14:00', good: 65, fair: 25, poor: 10 },
      { hour: '15:00', good: 85, fair: 12, poor: 3 }
    ];
  };

  const generateRecommendations = (stats) => {
    const recommendations = [];
    
    if (stats.poorPosture > stats.goodPosture) {
      recommendations.push('Postur Anda perlu perbaikan. Coba duduk tegak dan istirahat lebih sering.');
    }
    
    if (stats.totalWarnings > 10) {
      recommendations.push('Terlalu banyak peringatan. Periksa posisi leher dan punggung Anda.');
    }
    
    if (stats.duration > 120) { // 2 hours
      recommendations.push('Sudah duduk terlalu lama. Berdiri dan bergerak setiap 30 menit.');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Postur Anda baik! Pertahankan posisi duduk yang benar.');
    }
    
    return recommendations;
  };

  const getPostureScore = () => {
    const total = sessionStats.goodPosture + sessionStats.fairPosture + sessionStats.poorPosture;
    if (total === 0) return 0;
    
    const score = (sessionStats.goodPosture * 100 + sessionStats.fairPosture * 60 + sessionStats.poorPosture * 20) / total;
    return Math.round(score);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#F44336';
  };

  return (
    <div className="analytics">
      <div className="analytics-header">
        <h2>Analisis Postur</h2>
        <div className="time-range-selector">
          <button 
            className={`range-button ${timeRange === 'session' ? 'active' : ''}`}
            onClick={() => setTimeRange('session')}
          >
            Sesi Ini
          </button>
          <button 
            className={`range-button ${timeRange === 'today' ? 'active' : ''}`}
            onClick={() => setTimeRange('today')}
          >
            Hari Ini
          </button>
          <button 
            className={`range-button ${timeRange === 'week' ? 'active' : ''}`}
            onClick={() => setTimeRange('week')}
          >
            Minggu Ini
          </button>
        </div>
      </div>

      <div className="analytics-grid">
        {/* Overall Score */}
        <div className="score-card">
          <h3>Skor Postur</h3>
          <div 
            className="score-circle"
            style={{ 
              background: `conic-gradient(${getScoreColor(getPostureScore())} ${getPostureScore() * 3.6}deg, #e0e0e0 0deg)` 
            }}
          >
            <div className="score-value">{getPostureScore()}</div>
          </div>
          <p className="score-label">dari 100</p>
        </div>

        {/* Posture Distribution */}
        <div className="distribution-card">
          <h3>Distribusi Postur</h3>
          <div className="distribution-bars">
            <div className="bar-item">
              <div className="bar-label">Baik</div>
              <div className="bar-container">
                <div 
                  className="bar good"
                  style={{ width: `${analyticsData.postureDistribution.good}%` }}
                ></div>
                <span className="bar-value">{analyticsData.postureDistribution.good}%</span>
              </div>
            </div>
            <div className="bar-item">
              <div className="bar-label">Cukup</div>
              <div className="bar-container">
                <div 
                  className="bar fair"
                  style={{ width: `${analyticsData.postureDistribution.fair}%` }}
                ></div>
                <span className="bar-value">{analyticsData.postureDistribution.fair}%</span>
              </div>
            </div>
            <div className="bar-item">
              <div className="bar-label">Buruk</div>
              <div className="bar-container">
                <div 
                  className="bar poor"
                  style={{ width: `${analyticsData.postureDistribution.poor}%` }}
                ></div>
                <span className="bar-value">{analyticsData.postureDistribution.poor}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Warning Trends */}
        <div className="trends-card">
          <h3>Tren Peringatan</h3>
          <div className="trends-chart">
            {analyticsData.warningTrends.map((trend, index) => (
              <div key={index} className="trend-item">
                <div className="trend-time">{trend.time}</div>
                <div className="trend-bar">
                  <div 
                    className="trend-fill"
                    style={{ height: `${(trend.warnings / 6) * 100}%` }}
                  ></div>
                </div>
                <div className="trend-value">{trend.warnings}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendations */}
        <div className="recommendations-card">
          <h3>Rekomendasi</h3>
          <div className="recommendations-list">
            {analyticsData.recommendations.map((rec, index) => (
              <div key={index} className="recommendation-item">
                <span className="rec-icon">💡</span>
                <span className="rec-text">{rec}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Session Summary */}
      <div className="session-summary">
        <h3>Ringkasan Sesi</h3>
        <div className="summary-grid">
          <div className="summary-item">
            <div className="summary-value">{Math.floor(sessionStats.duration / 60)}:{(sessionStats.duration % 60).toString().padStart(2, '0')}</div>
            <div className="summary-label">Durasi Total</div>
          </div>
          <div className="summary-item">
            <div className="summary-value">{sessionStats.totalWarnings}</div>
            <div className="summary-label">Total Peringatan</div>
          </div>
          <div className="summary-item">
            <div className="summary-value">{sessionStats.goodPosture}</div>
            <div className="summary-label">Postur Baik</div>
          </div>
          <div className="summary-item">
            <div className="summary-value">{sessionStats.poorPosture}</div>
            <div className="summary-label">Postur Buruk</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
