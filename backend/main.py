import asyncio
import json
import base64
from typing import Dict, Any
import cv2
import mediapipe as mp
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Initialize FastAPI app
app = FastAPI(title="Ergonomic Posture Monitor API")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MediaPipe Pose
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils
pose = mp_pose.Pose(
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5,
    enable_segmentation=False,
    smooth_landmarks=True
)

def calculate_angle(a, b, c):
    """
    Calculate angle between three points.
    a, b, c are landmarks with x, y coordinates
    """
    a = np.array([a.x, a.y])
    b = np.array([b.x, b.y])
    c = np.array([c.x, c.y])
    
    radians = np.arctan2(c[1]-b[1], c[0]-b[0]) - np.arctan2(a[1]-b[1], a[0]-b[0])
    angle = np.abs(radians*180.0/np.pi)
    
    if angle > 180.0:
        angle = 360-angle
        
    return angle

def analyze_posture(frame: np.ndarray) -> tuple[Dict[str, Any], np.ndarray]:
    """
    Analyze posture from a single frame and return risk assessment data.
    """
    # Convert BGR to RGB
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    rgb_frame.flags.writeable = False
    
    # Process the frame
    results = pose.process(rgb_frame)
    
    # Convert back to BGR for OpenCV
    rgb_frame.flags.writeable = True
    frame_with_skeleton = cv2.cvtColor(rgb_frame, cv2.COLOR_RGB2BGR)
    
    # Initialize data structure
    posture_data = {
        "left_elbow_angle": 0,
        "right_elbow_angle": 0,
        "back_angle": 0,
        "left_elbow_score": 0,
        "right_elbow_score": 0,
        "back_score": 0,
        "total_score": 0,
        "risk_level": "TIDAK TERDETEKSI",
        "recommendations": []
    }
    
    if results.pose_landmarks:
        landmarks = results.pose_landmarks.landmark
        
        # Draw skeleton on frame
        mp_drawing.draw_landmarks(
            frame_with_skeleton,
            results.pose_landmarks,
            mp_pose.POSE_CONNECTIONS,
            mp_drawing.DrawingSpec(color=(0, 255, 0), thickness=2, circle_radius=2),
            mp_drawing.DrawingSpec(color=(0, 0, 255), thickness=2)
        )
        
        try:
            # Calculate left elbow angle
            left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
            left_elbow = landmarks[mp_pose.PoseLandmark.LEFT_ELBOW.value]
            left_wrist = landmarks[mp_pose.PoseLandmark.LEFT_WRIST.value]
            left_elbow_angle = calculate_angle(left_shoulder, left_elbow, left_wrist)
            
            # Calculate right elbow angle
            right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
            right_elbow = landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW.value]
            right_wrist = landmarks[mp_pose.PoseLandmark.RIGHT_WRIST.value]
            right_elbow_angle = calculate_angle(right_shoulder, right_elbow, right_wrist)
            
            # Calculate back angle (using shoulder, hip, knee as proxy)
            left_hip = landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
            left_knee = landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value]
            back_angle = calculate_angle(left_shoulder, left_hip, left_knee)
            
            # Apply ergonomic rules for elbow
            # Score 1: angle between 80-120 degrees (optimal)
            # Score 2: angle outside this range
            left_elbow_score = 1 if 80 <= left_elbow_angle <= 120 else 2
            right_elbow_score = 1 if 80 <= right_elbow_angle <= 120 else 2
            
            # Apply ergonomic rules for back
            # Score 1: angle > 170 (upright)
            # Score 2: angle 150-170 (slight bend)
            # Score 3: angle < 150 (bent)
            if back_angle > 170:
                back_score = 1
            elif 150 <= back_angle <= 170:
                back_score = 2
            else:
                back_score = 3
            
            # Calculate total score
            total_score = left_elbow_score + right_elbow_score + back_score
            
            # Determine risk level
            if total_score <= 3:
                risk_level = "AMAN"
                color = (0, 255, 0)  # Green
            elif total_score == 4:
                risk_level = "WASPADA"
                color = (0, 165, 255)  # Orange
            else:
                risk_level = "RISIKO TINGGI"
                color = (0, 0, 255)  # Red
            
            # Generate recommendations
            recommendations = []
            if left_elbow_score > 1 or right_elbow_score > 1:
                recommendations.append("Jaga sudut siku antara 80-120 derajat")
            if back_score > 1:
                recommendations.append("Perbaiki postur punggung, usahakan tetap tegak")
            
            # Update posture data
            posture_data.update({
                "left_elbow_angle": round(left_elbow_angle, 1),
                "right_elbow_angle": round(right_elbow_angle, 1),
                "back_angle": round(back_angle, 1),
                "left_elbow_score": left_elbow_score,
                "right_elbow_score": right_elbow_score,
                "back_score": back_score,
                "total_score": total_score,
                "risk_level": risk_level,
                "recommendations": recommendations
            })
            
            # Add text overlay on frame
            cv2.putText(frame_with_skeleton, f"Risk Level: {risk_level}", 
                       (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, color, 2)
            cv2.putText(frame_with_skeleton, f"Left Elbow: {round(left_elbow_angle, 1)}°", 
                       (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(frame_with_skeleton, f"Right Elbow: {round(right_elbow_angle, 1)}°", 
                       (10, 90), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(frame_with_skeleton, f"Back: {round(back_angle, 1)}°", 
                       (10, 120), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
        except Exception as e:
            print(f"Error calculating angles: {e}")
    
    return posture_data, frame_with_skeleton

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time posture monitoring.
    """
    await websocket.accept()
    print("WebSocket connection established")
    
    # Initialize webcam
    cap = cv2.VideoCapture(0)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("Failed to capture frame")
                await asyncio.sleep(0.1)
                continue
            
            # Analyze posture
            posture_data, processed_frame = analyze_posture(frame)
            
            # Encode frame to JPEG
            _, buffer = cv2.imencode('.jpg', processed_frame, 
                                    [cv2.IMWRITE_JPEG_QUALITY, 80])
            
            # Send JSON data first
            await websocket.send_text(json.dumps({
                "type": "data",
                **posture_data
            }))
            
            # Send image data
            await websocket.send_bytes(buffer.tobytes())
            
            # Small delay to control frame rate
            await asyncio.sleep(0.033)  # ~30 FPS
            
    except WebSocketDisconnect:
        print("WebSocket disconnected")
    except Exception as e:
        print(f"Error in WebSocket: {e}")
    finally:
        cap.release()
        print("Webcam released")

@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Ergonomic Posture Monitor API is running"}

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

