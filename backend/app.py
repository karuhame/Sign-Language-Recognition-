from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import cv2
import mediapipe as mp
import numpy as np
import json
import base64
import asyncio
from typing import List
import os
import sys

# Add parent directory to path to import model
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.model_train_13.classes import load_model

app = FastAPI(title="Vietnamese Sign Language Recognition API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Vietnamese Sign Language Recognition API"}

# Load model and labels
model = load_model()
with open("label_list.json") as js:
    labels = json.load(js)
    actions = list(labels.keys())

# MediaPipe setup
mp_holistic = mp.solutions.holistic 
mp_drawing = mp.solutions.drawing_utils

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

manager = ConnectionManager()

# Sign language processing functions (adapted from predict_realtime_fixed.py)
last = None

def mediapipe_detection(image, model):
    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    image.flags.writeable = False
    results = model.process(image)
    image.flags.writeable = True
    image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)
    return image, results

def update_mpresult(res, results):
    global last
    c = 0
    if results.pose_landmarks:
        for p in results.pose_landmarks.landmark:
            p.x = res[c][0]
            p.y = res[c][1]
            if(c==20 and p.y>1.1 and last): last.right_hand_landmarks = None
            elif(c==19 and p.y>1.1 and last): last.left_hand_landmarks = None
            c+=1
    else:
        for _ in range(33):
            c+=1
    if results.left_hand_landmarks:
        for p in results.left_hand_landmarks.landmark:
            p.x = res[c][0]
            p.y = res[c][1]
            c+=1
    else:
        for _ in range(21):
            c+=1
    if results.right_hand_landmarks:
        for p in results.right_hand_landmarks.landmark:
            p.x = res[c][0]
            p.y = res[c][1]
            c+=1
    else:
        for _ in range(21):
            c+=1
    last = results

def normalize_keypoint(res, img):
    if img is None:
        return res
    h, w, c = img.shape
    for i in range(len(res)):
        if i < 33:  # pose landmarks
            res[i][0] = res[i][0] * w
            res[i][1] = res[i][1] * h
        else:  # hand landmarks
            res[i][0] = res[i][0] * w
            res[i][1] = res[i][1] * h
    
    # Normalize relative to pose center
    if len(res) >= 33:
        center_x = (res[11][0] + res[12][0]) / 2  # shoulder center
        center_y = (res[11][1] + res[12][1]) / 2
        
        for i in range(len(res)):
            res[i][0] = (res[i][0] - center_x) / w
            res[i][1] = (res[i][1] - center_y) / h
    
    return res

def extract_keypoint(results):
    global last
    res = []
    if results.pose_landmarks:
        for p in results.pose_landmarks.landmark:
            res.append(np.array([p.x, p.y, p.z, p.visibility]))
    else:
        for _ in range(33):
            res.append(np.array([0, 0, 0, 0]))
    
    if results.left_hand_landmarks:
        for p in results.left_hand_landmarks.landmark:
            res.append(np.array([p.x, p.y, p.z]))
    elif last != None and last.left_hand_landmarks:
        for p in last.left_hand_landmarks.landmark:
            res.append(np.array([p.x, p.y, p.z]))
    else:
        for _ in range(21):
            res.append(np.array([0, 0, 0]))
    
    if results.right_hand_landmarks:
        for p in results.right_hand_landmarks.landmark:
            res.append(np.array([p.x, p.y, p.z]))
    elif last != None and last.right_hand_landmarks:
        for p in last.right_hand_landmarks.landmark:
            res.append(np.array([p.x, p.y, p.z]))
    else:
        for _ in range(21):
            res.append(np.array([0, 0, 0]))
    return res

def extract_keypoints_flatten(result, img=None):
    res = extract_keypoint(result)
    res = normalize_keypoint(res, img)
    update_mpresult(res, result)
    flattened = np.concatenate([x for x in res])
    
    # Reshape to match model input (218 features)
    if len(flattened) == 258:
        pose_features = flattened[:132].reshape(33, 4)
        pose_xy_vis = pose_features[:, [0, 1, 3]]
        pose_flattened = pose_xy_vis.flatten()
        
        hand_features = flattened[132:]
        hand_features = hand_features[:119]
        
        result_features = np.concatenate([pose_flattened, hand_features])
        return result_features
    
    return flattened

@app.get("/")
async def root():
    return {"message": "Vietnamese Sign Language Recognition API"}

@app.get("/actions")
async def get_actions():
    return {"actions": actions}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    sequence = []
    sentence = []
    predictions = []
    threshold = 0.8
    
    print("WebSocket connection established")
    
    try:
        with mp_holistic.Holistic(min_detection_confidence=0.5, min_tracking_confidence=0.5) as holistic:
            while True:
                # Receive base64 encoded frame
                data = await websocket.receive_json()
                print(f"Received data type: {data.get('type', 'unknown')}")
                
                if data["type"] == "frame":
                    # Decode base64 image
                    image_data = base64.b64decode(data["frame"].split(",")[1])
                    nparr = np.frombuffer(image_data, np.uint8)
                    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                    
                    if frame is not None:
                        # Resize frame
                        frame = cv2.resize(frame, (640, 480))
                        
                        # Make detections
                        image, results = mediapipe_detection(frame, holistic)
                        
                        # Extract keypoints
                        keypoints = extract_keypoints_flatten(results, image)
                        print(f"Keypoints shape: {keypoints.shape if keypoints is not None else 'None'}")
                        sequence.append(keypoints)
                        sequence = sequence[-30:]  # Keep last 30 frames
                        
                        response = {
                            "type": "keypoints",
                            "has_landmarks": bool(results.pose_landmarks),
                            "sequence_length": len(sequence)
                        }
                        
                        # Make prediction if we have 30 frames
                        if len(sequence) == 30:
                            res = model.predict(np.expand_dims(sequence, axis=0))[0]
                            predicted_class = np.argmax(res)
                            confidence = res[predicted_class]
                            
                            predictions.append(predicted_class)
                            
                            # Check for consistent predictions
                            if len(predictions) >= 10 and np.unique(predictions[-10:])[0] == predicted_class:
                                if confidence > threshold:
                                    predicted_action = actions[predicted_class]
                                    if len(sentence) == 0 or predicted_action != sentence[-1]:
                                        sentence.append(predicted_action)
                            
                            # Keep sentence length manageable
                            if len(sentence) > 5:
                                sentence = sentence[-5:]
                            
                            response.update({
                                "type": "prediction",
                                "predicted_action": actions[predicted_class],
                                "confidence": float(confidence),
                                "probabilities": [float(p) for p in res],
                                "sentence": sentence,
                                "sequence_length": len(sequence)
                            })
                        
                        await manager.send_personal_message(response, websocket)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"Error: {e}")
        await websocket.close()
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001) 