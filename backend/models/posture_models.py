from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Any
from datetime import datetime
from enum import Enum

class PostureStatus(str, Enum):
    """Enum for posture status."""
    GOOD = "good"
    FAIR = "fair"
    POOR = "poor"
    NO_DETECTION = "no_detection"

class WarningType(str, Enum):
    """Enum for warning types."""
    NECK_FORWARD = "neck_forward"
    NECK_BACKWARD = "neck_backward"
    BACK_SLOUCHED = "back_slouched"
    SHOULDERS_UNEVEN = "shoulders_uneven"

class AlertSeverity(str, Enum):
    """Enum for alert severity levels."""
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"

class LandmarkData(BaseModel):
    """Model for landmark data."""
    x: float = Field(..., description="X coordinate (0-1)")
    y: float = Field(..., description="Y coordinate (0-1)")
    z: float = Field(..., description="Z coordinate (0-1)")
    visibility: float = Field(..., description="Visibility score (0-1)")

class PostureAnalysis(BaseModel):
    """Model for posture analysis results."""
    posture_status: PostureStatus
    warnings: List[WarningType] = Field(default_factory=list)
    angles: Dict[str, float] = Field(default_factory=dict)
    landmarks: Dict[str, LandmarkData] = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=datetime.now)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)

class PostureSession(BaseModel):
    """Model for a posture monitoring session."""
    session_id: str
    user_id: Optional[str] = None
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_minutes: Optional[float] = None
    total_analyses: int = 0
    good_posture_count: int = 0
    fair_posture_count: int = 0
    poor_posture_count: int = 0
    warnings_summary: Dict[str, int] = Field(default_factory=dict)
    average_confidence: float = 0.0

class Alert(BaseModel):
    """Model for alert messages."""
    alert_type: str
    message: str
    severity: AlertSeverity = AlertSeverity.WARNING
    timestamp: datetime = Field(default_factory=datetime.now)
    user_id: Optional[str] = None
    session_id: Optional[str] = None

class WebSocketMessage(BaseModel):
    """Model for WebSocket messages."""
    type: str
    data: Optional[Dict[str, Any]] = None
    timestamp: datetime = Field(default_factory=datetime.now)

class ConnectionInfo(BaseModel):
    """Model for WebSocket connection information."""
    client_id: str
    connected_at: datetime
    last_activity: datetime
    total_connections: int

class PostureSettings(BaseModel):
    """Model for posture monitoring settings."""
    neck_angle_threshold: float = Field(default=45.0, ge=0.0, le=90.0)
    back_angle_threshold: float = Field(default=20.0, ge=0.0, le=45.0)
    shoulder_angle_threshold: float = Field(default=15.0, ge=0.0, le=30.0)
    alert_enabled: bool = True
    alert_interval_minutes: int = Field(default=30, ge=1, le=120)
    sound_enabled: bool = True
    vibration_enabled: bool = False
    auto_pause_minutes: int = Field(default=5, ge=0, le=60)

class UserProfile(BaseModel):
    """Model for user profile."""
    user_id: str
    name: Optional[str] = None
    email: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    age: Optional[int] = None
    occupation: Optional[str] = None
    settings: PostureSettings = Field(default_factory=PostureSettings)
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)

class PostureStatistics(BaseModel):
    """Model for posture statistics."""
    total_sessions: int = 0
    total_duration_hours: float = 0.0
    average_session_duration_minutes: float = 0.0
    good_posture_percentage: float = 0.0
    fair_posture_percentage: float = 0.0
    poor_posture_percentage: float = 0.0
    most_common_warning: Optional[str] = None
    average_confidence: float = 0.0
    last_session_date: Optional[datetime] = None

class HealthReport(BaseModel):
    """Model for health report."""
    user_id: str
    report_date: datetime = Field(default_factory=datetime.now)
    daily_statistics: PostureStatistics
    weekly_statistics: PostureStatistics
    monthly_statistics: PostureStatistics
    recommendations: List[str] = Field(default_factory=list)
    risk_score: float = Field(default=0.0, ge=0.0, le=100.0)
