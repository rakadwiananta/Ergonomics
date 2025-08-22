import asyncio
import json
import base64
from typing import Dict, Any, List
from datetime import datetime, timedelta
import cv2
import mediapipe as mp
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn
from collections import deque
import threading
import time

# Data Models
class PostureAnalysis(BaseModel):
    timestamp: datetime
    risk_level: str
    total_score: int
    angles: Dict[str, float]
    scores: Dict[str, int]

class SessionStats(BaseModel):
    session_id: str
    start_time: datetime
    duration: int
    good_posture_percentage: float
    alerts_count: int
    risk_distribution: Dict[str, float]

# Initialize FastAPI app
app = FastAPI(title="Advanced Ergonomic Posture Monitor API", version="2.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MediaPipe Pose with optimized settings
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils
mp_holistic = mp.solutions.holistic

# Global storage for session data
sessions_data = {}
posture_history = deque(maxlen=1000)  # Store last 1000 posture readings

class PostureAnalyzer:
    def __init__(self):
        self.pose = mp_pose.Pose(
            min_detection_confidence=0.7,
            min_tracking_confidence=0.7,
            enable_segmentation=True,
            smooth_landmarks=True,
            model_complexity=2
        )
        self.calibration_data = None
        self.baseline_angles = {}
        
    def calculate_angle(self, a, b, c):
        """Calculate angle between three points with improved accuracy."""
        a = np.array([a.x, a.y, a.z]) if hasattr(a, 'z') else np.array([a.x, a.y])
        b = np.array([b.x, b.y, b.z]) if hasattr(b, 'z') else np.array([b.x, b.y])
        c = np.array([c.x, c.y, c.z]) if hasattr(c, 'z') else np.array([c.x, c.y])
        
        ba = a - b
        bc = c - b
        
        cosine_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc))
        angle = np.arccos(np.clip(cosine_angle, -1.0, 1.0))
        
        return np.degrees(angle)
    
    def calculate_neck_angle(self, landmarks):
        """Calculate neck flexion angle."""
        try:
            nose = landmarks[mp_pose.PoseLandmark.NOSE.value]
            left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
            right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
            
            # Calculate midpoint of shoulders
            mid_shoulder = type('obj', (object,), {
                'x': (left_shoulder.x + right_shoulder.x) / 2,
                'y': (left_shoulder.y + right_shoulder.y) / 2,
                'z': (left_shoulder.z + right_shoulder.z) / 2 if hasattr(left_shoulder, 'z') else 0
            })()
            
            # Create a vertical reference point
            vertical_ref = type('obj', (object,), {
                'x': mid_shoulder.x,
                'y': mid_shoulder.y - 0.2,
                'z': mid_shoulder.z
            })()
            
            neck_angle = self.calculate_angle(nose, mid_shoulder, vertical_ref)
            return neck_angle
        except:
            return 0
    
    def calculate_shoulder_elevation(self, landmarks):
        """Calculate shoulder elevation angle."""
        try:
            left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
            right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
            left_hip = landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
            right_hip = landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value]
            
            # Calculate shoulder line angle
            shoulder_angle = np.degrees(np.arctan2(
                right_shoulder.y - left_shoulder.y,
                right_shoulder.x - left_shoulder.x
            ))
            
            return abs(shoulder_angle)
        except:
            return 0
    
    def analyze_comprehensive_posture(self, frame: np.ndarray) -> tuple[Dict[str, Any], np.ndarray]:
        """Enhanced posture analysis with multiple body parts."""
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        rgb_frame.flags.writeable = False
        
        results = self.pose.process(rgb_frame)
        
        rgb_frame.flags.writeable = True
        frame_with_skeleton = cv2.cvtColor(rgb_frame, cv2.COLOR_RGB2BGR)
        
        posture_data = {
            "timestamp": datetime.now().isoformat(),
            "detected": False,
            "angles": {
                "left_elbow": 0,
                "right_elbow": 0,
                "left_shoulder": 0,
                "right_shoulder": 0,
                "back": 0,
                "neck": 0,
                "left_knee": 0,
                "right_knee": 0
            },
            "scores": {
                "arms": 0,
                "back": 0,
                "neck": 0,
                "legs": 0
            },
            "total_score": 0,
            "risk_level": "NOT_DETECTED",
            "recommendations": [],
            "detailed_feedback": {}
        }
        
        if results.pose_landmarks:
            landmarks = results.pose_landmarks.landmark
            posture_data["detected"] = True
            
            # Enhanced skeleton drawing with custom colors
            mp_drawing.draw_landmarks(
                frame_with_skeleton,
                results.pose_landmarks,
                mp_pose.POSE_CONNECTIONS,
                mp_drawing.DrawingSpec(color=(0, 255, 0), thickness=2, circle_radius=3),
                mp_drawing.DrawingSpec(color=(0, 100, 255), thickness=2)
            )
            
            try:
                # Calculate all angles
                angles = self._calculate_all_angles(landmarks)
                posture_data["angles"] = angles
                
                # Calculate scores based on ergonomic guidelines
                scores = self._calculate_ergonomic_scores(angles)
                posture_data["scores"] = scores
                
                # Calculate total risk
                total_score = sum(scores.values())
                posture_data["total_score"] = total_score
                
                # Determine risk level with more granularity
                if total_score <= 4:
                    risk_level = "EXCELLENT"
                    color = (0, 255, 0)
                elif total_score <= 6:
                    risk_level = "GOOD"
                    color = (100, 255, 100)
                elif total_score <= 8:
                    risk_level = "FAIR"
                    color = (0, 255, 255)
                elif total_score <= 10:
                    risk_level = "POOR"
                    color = (0, 165, 255)
                else:
                    risk_level = "CRITICAL"
                    color = (0, 0, 255)
                
                posture_data["risk_level"] = risk_level
                
                # Generate detailed recommendations
                recommendations = self._generate_recommendations(angles, scores)
                posture_data["recommendations"] = recommendations
                
                # Add visual overlays
                self._add_visual_overlays(frame_with_skeleton, angles, risk_level, color)
                
                # Store in history
                posture_history.append(posture_data)
                
            except Exception as e:
                print(f"Error in posture analysis: {e}")
        
        return posture_data, frame_with_skeleton
    
    def _calculate_all_angles(self, landmarks):
        """Calculate all relevant angles for ergonomic assessment."""
        angles = {}
        
        # Arms
        angles["left_elbow"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value],
            landmarks[mp_pose.PoseLandmark.LEFT_ELBOW.value],
            landmarks[mp_pose.PoseLandmark.LEFT_WRIST.value]
        )
        
        angles["right_elbow"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_WRIST.value]
        )
        
        # Shoulders
        angles["left_shoulder"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.LEFT_ELBOW.value],
            landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value],
            landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
        )
        
        angles["right_shoulder"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value]
        )
        
        # Back
        angles["back"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value],
            landmarks[mp_pose.PoseLandmark.LEFT_HIP.value],
            landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value]
        )
        
        # Neck
        angles["neck"] = self.calculate_neck_angle(landmarks)
        
        # Knees
        angles["left_knee"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.LEFT_HIP.value],
            landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value],
            landmarks[mp_pose.PoseLandmark.LEFT_ANKLE.value]
        )
        
        angles["right_knee"] = self.calculate_angle(
            landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_KNEE.value],
            landmarks[mp_pose.PoseLandmark.RIGHT_ANKLE.value]
        )
        
        return {k: round(v, 1) for k, v in angles.items()}
    
    def _calculate_ergonomic_scores(self, angles):
        """Calculate ergonomic scores based on established guidelines."""
        scores = {}
        
        # Arms score (based on RULA)
        arm_score = 0
        if not (60 <= angles["left_elbow"] <= 100):
            arm_score += 1
        if not (60 <= angles["right_elbow"] <= 100):
            arm_score += 1
        if angles["left_shoulder"] > 45 or angles["right_shoulder"] > 45:
            arm_score += 2
        scores["arms"] = min(arm_score, 4)
        
        # Back score
        if angles["back"] > 170:
            scores["back"] = 1
        elif 160 <= angles["back"] <= 170:
            scores["back"] = 2
        elif 140 <= angles["back"] < 160:
            scores["back"] = 3
        else:
            scores["back"] = 4
        
        # Neck score
        if angles["neck"] < 10:
            scores["neck"] = 1
        elif 10 <= angles["neck"] < 20:
            scores["neck"] = 2
        elif 20 <= angles["neck"] < 30:
            scores["neck"] = 3
        else:
            scores["neck"] = 4
        
        # Legs score
        leg_score = 1
        if abs(angles["left_knee"] - 180) > 30 or abs(angles["right_knee"] - 180) > 30:
            leg_score = 2
        scores["legs"] = leg_score
        
        return scores
    
    def _generate_recommendations(self, angles, scores):
        """Generate specific recommendations based on analysis."""
        recommendations = []
        
        if scores["arms"] >= 3:
            recommendations.append("Lower your arms and keep elbows at 90 degrees")
        if scores["back"] >= 3:
            recommendations.append("Straighten your back and avoid hunching")
        if scores["neck"] >= 3:
            recommendations.append("Align your head with your spine, avoid forward head posture")
        if scores["legs"] >= 2:
            recommendations.append("Keep your feet flat on the floor with knees at 90 degrees")
        
        if not recommendations:
            recommendations.append("Good posture! Maintain this position")
        
        return recommendations
    
    def _add_visual_overlays(self, frame, angles, risk_level, color):
        """Add informative overlays to the video frame."""
        height, width = frame.shape[:2]
        
        # Risk level banner
        cv2.rectangle(frame, (0, 0), (width, 50), color, -1)
        cv2.putText(frame, f"Risk Level: {risk_level}", 
                   (10, 35), cv2.FONT_HERSHEY_BOLD, 1.2, (255, 255, 255), 2)
        
        # Angles display panel
        panel_y = 70
        cv2.rectangle(frame, (10, panel_y), (250, panel_y + 180), (255, 255, 255), -1)
        cv2.rectangle(frame, (10, panel_y), (250, panel_y + 180), (0, 0, 0), 2)
        
        angle_texts = [
            f"Neck: {angles['neck']:.1f}°",
            f"Back: {angles['back']:.1f}°",
            f"L Elbow: {angles['left_elbow']:.1f}°",
            f"R Elbow: {angles['right_elbow']:.1f}°",
            f"L Shoulder: {angles['left_shoulder']:.1f}°",
            f"R Shoulder: {angles['right_shoulder']:.1f}°"
        ]
        
        for i, text in enumerate(angle_texts):
            cv2.putText(frame, text, (20, panel_y + 25 + i*25), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 1)

# Initialize analyzer
analyzer = PostureAnalyzer()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Enhanced WebSocket endpoint with session tracking."""
    await websocket.accept()
    session_id = datetime.now().strftime("%Y%m%d%H%M%S")
    print(f"New session started: {session_id}")
    
    # Initialize session data
    sessions_data[session_id] = {
        "start_time": datetime.now(),
        "frames_processed": 0,
        "risk_counts": {"EXCELLENT": 0, "GOOD": 0, "FAIR": 0, "POOR": 0, "CRITICAL": 0},
        "alerts_sent": 0
    }
    
    cap = cv2.VideoCapture(0)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    cap.set(cv2.CAP_PROP_FPS, 30)
    
    try:
        consecutive_poor_frames = 0
        alert_threshold = 30  # frames
        
        while True:
            ret, frame = cap.read()
            if not ret:
                await asyncio.sleep(0.1)
                continue
            
            # Analyze posture
            posture_data, processed_frame = analyzer.analyze_comprehensive_posture(frame)
            
            # Update session data
            if posture_data["detected"]:
                sessions_data[session_id]["frames_processed"] += 1
                risk_level = posture_data["risk_level"]
                if risk_level in sessions_data[session_id]["risk_counts"]:
                    sessions_data[session_id]["risk_counts"][risk_level] += 1
                
                # Check for alerts
                if risk_level in ["POOR", "CRITICAL"]:
                    consecutive_poor_frames += 1
                    if consecutive_poor_frames >= alert_threshold:
                        posture_data["alert"] = True
                        posture_data["alert_message"] = "Poor posture detected for extended period!"
                        sessions_data[session_id]["alerts_sent"] += 1
                        consecutive_poor_frames = 0
                else:
                    consecutive_poor_frames = max(0, consecutive_poor_frames - 1)
            
            # Add session info to data
            posture_data["session_id"] = session_id
            posture_data["session_duration"] = (datetime.now() - sessions_data[session_id]["start_time"]).seconds
            
            # Encode frame
            _, buffer = cv2.imencode('.jpg', processed_frame, 
                                    [cv2.IMWRITE_JPEG_QUALITY, 85])
            
            # Send data
            await websocket.send_text(json.dumps({
                "type": "data",
                **posture_data
            }))
            
            await websocket.send_bytes(buffer.tobytes())
            
            await asyncio.sleep(0.033)
            
    except WebSocketDisconnect:
        print(f"Session ended: {session_id}")
    except Exception as e:
        print(f"Error in session {session_id}: {e}")
    finally:
        cap.release()
        
        # Calculate final session stats
        if session_id in sessions_data:
            session = sessions_data[session_id]
            duration = (datetime.now() - session["start_time"]).seconds
            total_frames = session["frames_processed"]
            
            if total_frames > 0:
                good_percentage = (
                    (session["risk_counts"]["EXCELLENT"] + session["risk_counts"]["GOOD"]) 
                    / total_frames * 100
                )
                
                final_stats = {
                    "session_id": session_id,
                    "duration": duration,
                    "total_frames": total_frames,
                    "good_posture_percentage": round(good_percentage, 2),
                    "alerts_sent": session["alerts_sent"],
                    "risk_distribution": session["risk_counts"]
                }
                
                try:
                    await websocket.send_text(json.dumps({
                        "type": "session_end",
                        "stats": final_stats
                    }))
                except:
                    pass

@app.get("/api/history")
async def get_posture_history(limit: int = 100):
    """Get recent posture history."""
    history = list(posture_history)[-limit:]
    return JSONResponse(content={"history": history, "count": len(history)})

@app.get("/api/sessions")
async def get_sessions():
    """Get all session statistics."""
    return JSONResponse(content={"sessions": sessions_data})

@app.get("/api/analytics")
async def get_analytics():
    """Get analytics data from posture history."""
    if not posture_history:
        return JSONResponse(content={"message": "No data available"})
    
    # Calculate analytics
    risk_distribution = {}
    angle_averages = {}
    
    for entry in posture_history:
        if entry["detected"]:
            # Risk distribution
            risk = entry["risk_level"]
            risk_distribution[risk] = risk_distribution.get(risk, 0) + 1
            
            # Angle averages
            for angle_name, angle_value in entry["angles"].items():
                if angle_name not in angle_averages:
                    angle_averages[angle_name] = []
                angle_averages[angle_name].append(angle_value)
    
    # Calculate final averages
    for angle_name in angle_averages:
        angle_averages[angle_name] = round(
            sum(angle_averages[angle_name]) / len(angle_averages[angle_name]), 2
        )
    
    return JSONResponse(content={
        "risk_distribution": risk_distribution,
        "angle_averages": angle_averages,
        "total_readings": len(posture_history)
    })

@app.post("/api/calibrate")
async def calibrate_posture():
    """Calibrate baseline posture (not implemented in this demo)."""
    return JSONResponse(content={
        "status": "success",
        "message": "Calibration feature will be available in the next version"
    })

@app.get("/")
async def root():
    return {
        "name": "Advanced Ergonomic Posture Monitor API",
        "version": "2.0",
        "endpoints": ["/ws", "/api/history", "/api/sessions", "/api/analytics", "/api/calibrate"]
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
