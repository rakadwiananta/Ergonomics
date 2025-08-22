import numpy as np
import mediapipe as mp
import cv2
from typing import Dict, Tuple, Any

class PostureAnalyzer:
    def __init__(self, detection_confidence=0.7, tracking_confidence=0.7):
        self.mp_pose = mp.solutions.pose
        self.mp_drawing = mp.solutions.drawing_utils
        self.pose = self.mp_pose.Pose(
            min_detection_confidence=detection_confidence,
            min_tracking_confidence=tracking_confidence,
            enable_segmentation=True,
            smooth_landmarks=True,
            model_complexity=2
        )
        
    def calculate_angle(self, a, b, c) -> float:
        """Calculate angle between three points."""
        a = np.array([a.x, a.y, a.z]) if hasattr(a, 'z') else np.array([a.x, a.y])
        b = np.array([b.x, b.y, b.z]) if hasattr(b, 'z') else np.array([b.x, b.y])
        c = np.array([c.x, c.y, c.z]) if hasattr(c, 'z') else np.array([c.x, c.y])
        
        ba = a - b
        bc = c - b
        
        cosine_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc))
        angle = np.arccos(np.clip(cosine_angle, -1.0, 1.0))
        
        return np.degrees(angle)
