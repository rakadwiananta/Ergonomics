# API Documentation

## Overview

API untuk sistem monitoring postur ergonomis menggunakan FastAPI dan WebSocket untuk komunikasi real-time.

## Base URL

```
http://localhost:8000
```

## Authentication

Saat ini API tidak memerlukan autentikasi, namun dapat ditambahkan di masa depan.

## Endpoints

### Health Check

#### GET /health

Memeriksa status kesehatan server.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00Z",
  "version": "1.0.0"
}
```

### Posture Analysis

#### POST /analyze-posture

Menganalisis postur dari gambar yang dikirim.

**Request Body:**
```json
{
  "image": "base64_encoded_image_data",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Response:**
```json
{
  "posture_status": "good",
  "warnings": ["neck_forward"],
  "angles": {
    "neck": 35.2,
    "back": 15.8,
    "shoulders": 12.1
  },
  "confidence": 0.85,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Session Management

#### POST /sessions/start

Memulai sesi monitoring baru.

**Request Body:**
```json
{
  "user_id": "user123",
  "settings": {
    "neck_angle_threshold": 45,
    "back_angle_threshold": 20,
    "shoulder_angle_threshold": 15
  }
}
```

**Response:**
```json
{
  "session_id": "session_abc123",
  "start_time": "2024-01-01T12:00:00Z",
  "status": "active"
}
```

#### PUT /sessions/{session_id}/end

Mengakhiri sesi monitoring.

**Response:**
```json
{
  "session_id": "session_abc123",
  "end_time": "2024-01-01T13:00:00Z",
  "duration_minutes": 60,
  "statistics": {
    "total_analyses": 3600,
    "good_posture_count": 2800,
    "fair_posture_count": 600,
    "poor_posture_count": 200,
    "warnings_summary": {
      "neck_forward": 150,
      "back_slouched": 50
    }
  }
}
```

#### GET /sessions/{session_id}

Mendapatkan detail sesi.

**Response:**
```json
{
  "session_id": "session_abc123",
  "user_id": "user123",
  "start_time": "2024-01-01T12:00:00Z",
  "end_time": "2024-01-01T13:00:00Z",
  "duration_minutes": 60,
  "total_analyses": 3600,
  "good_posture_count": 2800,
  "fair_posture_count": 600,
  "poor_posture_count": 200,
  "warnings_summary": {
    "neck_forward": 150,
    "back_slouched": 50
  },
  "average_confidence": 0.85
}
```

### Statistics

#### GET /statistics/user/{user_id}

Mendapatkan statistik postur untuk user tertentu.

**Query Parameters:**
- `time_range`: `day`, `week`, `month`, `year` (default: `week`)

**Response:**
```json
{
  "user_id": "user123",
  "time_range": "week",
  "total_sessions": 5,
  "total_duration_hours": 25.5,
  "average_session_duration_minutes": 306,
  "posture_distribution": {
    "good": 75.2,
    "fair": 18.3,
    "poor": 6.5
  },
  "most_common_warning": "neck_forward",
  "average_confidence": 0.82,
  "last_session_date": "2024-01-01T13:00:00Z"
}
```

### Settings

#### GET /settings/user/{user_id}

Mendapatkan pengaturan user.

**Response:**
```json
{
  "user_id": "user123",
  "neck_angle_threshold": 45,
  "back_angle_threshold": 20,
  "shoulder_angle_threshold": 15,
  "alert_enabled": true,
  "alert_interval_minutes": 30,
  "sound_enabled": true,
  "vibration_enabled": false,
  "auto_pause_minutes": 5
}
```

#### PUT /settings/user/{user_id}

Memperbarui pengaturan user.

**Request Body:**
```json
{
  "neck_angle_threshold": 50,
  "back_angle_threshold": 25,
  "alert_interval_minutes": 45
}
```

**Response:**
```json
{
  "user_id": "user123",
  "message": "Settings updated successfully",
  "updated_at": "2024-01-01T12:00:00Z"
}
```

## WebSocket API

### Connection

```
ws://localhost:8000/ws
```

### Message Types

#### Client to Server

**Frame Analysis Request:**
```json
{
  "type": "frame_analysis",
  "data": {
    "frame": "base64_encoded_image_data",
    "timestamp": 1640995200000
  }
}
```

**Settings Update:**
```json
{
  "type": "settings_update",
  "data": {
    "neck_angle_threshold": 45,
    "alert_enabled": true
  }
}
```

#### Server to Client

**Posture Analysis Result:**
```json
{
  "type": "posture_analysis",
  "data": {
    "posture_status": "good",
    "warnings": [],
    "angles": {
      "neck": 25.3,
      "back": 12.1,
      "shoulders": 8.5
    },
    "confidence": 0.92,
    "timestamp": "2024-01-01T12:00:00Z"
  }
}
```

**Alert:**
```json
{
  "type": "alert",
  "alert_type": "posture_warning",
  "message": "Leher Anda terlalu ke depan",
  "severity": "warning",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Connection Established:**
```json
{
  "type": "connection_established",
  "client_id": "client_123",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Error:**
```json
{
  "type": "error",
  "message": "Invalid message format",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## Error Responses

### 400 Bad Request
```json
{
  "detail": "Invalid request data",
  "error_code": "INVALID_DATA"
}
```

### 404 Not Found
```json
{
  "detail": "Session not found",
  "error_code": "SESSION_NOT_FOUND"
}
```

### 500 Internal Server Error
```json
{
  "detail": "Internal server error",
  "error_code": "INTERNAL_ERROR"
}
```

## Rate Limiting

API memiliki rate limiting untuk mencegah abuse:
- 100 requests per minute untuk endpoints umum
- 1000 requests per minute untuk WebSocket connections

## CORS

API mendukung CORS untuk frontend:
- Allowed origins: `http://localhost:3000`, `http://127.0.0.1:3000`
- Allowed methods: GET, POST, PUT, DELETE, OPTIONS
- Allowed headers: Content-Type, Authorization

## Data Models

### PostureStatus Enum
```python
class PostureStatus(str, Enum):
    GOOD = "good"
    FAIR = "fair"
    POOR = "poor"
    NO_DETECTION = "no_detection"
```

### WarningType Enum
```python
class WarningType(str, Enum):
    NECK_FORWARD = "neck_forward"
    NECK_BACKWARD = "neck_backward"
    BACK_SLOUCHED = "back_slouched"
    SHOULDERS_UNEVEN = "shoulders_uneven"
```

### PostureAnalysis Model
```python
class PostureAnalysis(BaseModel):
    posture_status: PostureStatus
    warnings: List[WarningType] = []
    angles: Dict[str, float] = {}
    landmarks: Dict[str, LandmarkData] = {}
    timestamp: datetime
    confidence: float = 0.0
```

## Testing

API dapat diuji menggunakan tools seperti:
- FastAPI automatic docs: `http://localhost:8000/docs`
- Postman
- curl
- WebSocket testing tools

## Versioning

API menggunakan semantic versioning. Versi saat ini: `v1.0.0`

## Support

Untuk pertanyaan atau masalah, silakan buat issue di repository GitHub.
