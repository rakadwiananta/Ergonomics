import React, { useState, useEffect } from 'react';

const Settings = () => {
  const [settings, setSettings] = useState({
    // Posture thresholds
    neckAngleThreshold: 45,
    backAngleThreshold: 20,
    shoulderAngleThreshold: 15,
    
    // Alert settings
    alertEnabled: true,
    alertInterval: 30,
    soundEnabled: true,
    vibrationEnabled: false,
    
    // Auto pause settings
    autoPauseEnabled: true,
    autoPauseMinutes: 5,
    
    // Display settings
    showLandmarks: true,
    showAngles: true,
    showWarnings: true,
    
    // Privacy settings
    saveData: true,
    shareAnalytics: false
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem('postureSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    }
  }, []);

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveSettings = async () => {
    setIsSaving(true);
    setSaveStatus('Menyimpan...');
    
    try {
      // Save to localStorage
      localStorage.setItem('postureSettings', JSON.stringify(settings));
      
      // Send to backend (if connected)
      // await sendSettingsToBackend(settings);
      
      setSaveStatus('Pengaturan berhasil disimpan!');
      setTimeout(() => setSaveStatus(''), 3000);
    } catch (error) {
      setSaveStatus('Gagal menyimpan pengaturan');
      console.error('Error saving settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const resetSettings = () => {
    if (window.confirm('Apakah Anda yakin ingin mengatur ulang semua pengaturan?')) {
      const defaultSettings = {
        neckAngleThreshold: 45,
        backAngleThreshold: 20,
        shoulderAngleThreshold: 15,
        alertEnabled: true,
        alertInterval: 30,
        soundEnabled: true,
        vibrationEnabled: false,
        autoPauseEnabled: true,
        autoPauseMinutes: 5,
        showLandmarks: true,
        showAngles: true,
        showWarnings: true,
        saveData: true,
        shareAnalytics: false
      };
      
      setSettings(defaultSettings);
      localStorage.setItem('postureSettings', JSON.stringify(defaultSettings));
      setSaveStatus('Pengaturan telah diatur ulang');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  return (
    <div className="settings">
      <div className="settings-header">
        <h2>Pengaturan</h2>
        <div className="settings-actions">
          <button 
            className="save-button"
            onClick={saveSettings}
            disabled={isSaving}
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
          <button 
            className="reset-button"
            onClick={resetSettings}
          >
            Reset
          </button>
        </div>
        {saveStatus && (
          <div className="save-status">
            {saveStatus}
          </div>
        )}
      </div>

      <div className="settings-content">
        {/* Posture Detection Settings */}
        <div className="settings-section">
          <h3>🔍 Deteksi Postur</h3>
          <div className="setting-group">
            <label className="setting-label">
              <span>Batas Sudut Leher (derajat)</span>
              <input
                type="range"
                min="30"
                max="60"
                value={settings.neckAngleThreshold}
                onChange={(e) => handleSettingChange('neckAngleThreshold', parseInt(e.target.value))}
              />
              <span className="setting-value">{settings.neckAngleThreshold}°</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label">
              <span>Batas Sudut Punggung (derajat)</span>
              <input
                type="range"
                min="10"
                max="30"
                value={settings.backAngleThreshold}
                onChange={(e) => handleSettingChange('backAngleThreshold', parseInt(e.target.value))}
              />
              <span className="setting-value">{settings.backAngleThreshold}°</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label">
              <span>Batas Sudut Bahu (derajat)</span>
              <input
                type="range"
                min="10"
                max="25"
                value={settings.shoulderAngleThreshold}
                onChange={(e) => handleSettingChange('shoulderAngleThreshold', parseInt(e.target.value))}
              />
              <span className="setting-value">{settings.shoulderAngleThreshold}°</span>
            </label>
          </div>
        </div>

        {/* Alert Settings */}
        <div className="settings-section">
          <h3>🔔 Pengaturan Peringatan</h3>
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.alertEnabled}
                onChange={(e) => handleSettingChange('alertEnabled', e.target.checked)}
              />
              <span>Aktifkan peringatan postur</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label">
              <span>Interval Peringatan (menit)</span>
              <input
                type="range"
                min="15"
                max="60"
                value={settings.alertInterval}
                onChange={(e) => handleSettingChange('alertInterval', parseInt(e.target.value))}
                disabled={!settings.alertEnabled}
              />
              <span className="setting-value">{settings.alertInterval} menit</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => handleSettingChange('soundEnabled', e.target.checked)}
                disabled={!settings.alertEnabled}
              />
              <span>Aktifkan suara peringatan</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.vibrationEnabled}
                onChange={(e) => handleSettingChange('vibrationEnabled', e.target.checked)}
                disabled={!settings.alertEnabled}
              />
              <span>Aktifkan getaran (jika tersedia)</span>
            </label>
          </div>
        </div>

        {/* Auto Pause Settings */}
        <div className="settings-section">
          <h3>⏸️ Auto Pause</h3>
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.autoPauseEnabled}
                onChange={(e) => handleSettingChange('autoPauseEnabled', e.target.checked)}
              />
              <span>Auto pause saat tidak terdeteksi</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label">
              <span>Waktu tunggu sebelum pause (menit)</span>
              <input
                type="range"
                min="1"
                max="10"
                value={settings.autoPauseMinutes}
                onChange={(e) => handleSettingChange('autoPauseMinutes', parseInt(e.target.value))}
                disabled={!settings.autoPauseEnabled}
              />
              <span className="setting-value">{settings.autoPauseMinutes} menit</span>
            </label>
          </div>
        </div>

        {/* Display Settings */}
        <div className="settings-section">
          <h3>👁️ Tampilan</h3>
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.showLandmarks}
                onChange={(e) => handleSettingChange('showLandmarks', e.target.checked)}
              />
              <span>Tampilkan landmark tubuh</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.showAngles}
                onChange={(e) => handleSettingChange('showAngles', e.target.checked)}
              />
              <span>Tampilkan sudut postur</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.showWarnings}
                onChange={(e) => handleSettingChange('showWarnings', e.target.checked)}
              />
              <span>Tampilkan peringatan visual</span>
            </label>
          </div>
        </div>

        {/* Privacy Settings */}
        <div className="settings-section">
          <h3>🔒 Privasi</h3>
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.saveData}
                onChange={(e) => handleSettingChange('saveData', e.target.checked)}
              />
              <span>Simpan data postur lokal</span>
            </label>
          </div>
          
          <div className="setting-group">
            <label className="setting-label checkbox">
              <input
                type="checkbox"
                checked={settings.shareAnalytics}
                onChange={(e) => handleSettingChange('shareAnalytics', e.target.checked)}
              />
              <span>Bagikan data analitik (anonim)</span>
            </label>
          </div>
        </div>

        {/* About Section */}
        <div className="settings-section">
          <h3>ℹ️ Tentang</h3>
          <div className="about-info">
            <p><strong>Versi:</strong> 1.0.0</p>
            <p><strong>Pengembang:</strong> Ergonomic Monitoring Team</p>
            <p><strong>Teknologi:</strong> React + FastAPI + MediaPipe</p>
            <p>
              Aplikasi ini menggunakan AI untuk menganalisis postur tubuh Anda 
              dan memberikan peringatan untuk mencegah masalah ergonomis.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
