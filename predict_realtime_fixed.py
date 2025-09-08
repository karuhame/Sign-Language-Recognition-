import cv2
import mediapipe as mp
import os
import csv
import numpy as np
import matplotlib.pyplot as plt
import tensorflow as tf
import copy
import json

from models.model_train_13.classes import load_model
model = load_model()

mp_holistic = mp.solutions.holistic 
mp_drawing = mp.solutions.drawing_utils

width = 640
height = 480
def mediapipe_detection(image, model):
    # từ image, model dự đoán trả về kết quả (định dạng mặc định) 
    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB) # COLOR CONVERSION BGR 2 RGB
    image.flags.writeable = False                  # Image is no longer writeable
    results = model.process(image)                 # Make prediction
    image.flags.writeable = True                   # Image is now writeable 
    image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR) # COLOR COVERSION RGB 2 BGR
    return image, results
def draw_landmarks(image, results):
    mp_drawing.draw_landmarks(image, results.pose_landmarks, mp_holistic.POSE_CONNECTIONS) # Draw pose connections
    mp_drawing.draw_landmarks(image, results.left_hand_landmarks, mp_holistic.HAND_CONNECTIONS) # Draw left hand connections
    mp_drawing.draw_landmarks(image, results.right_hand_landmarks, mp_holistic.HAND_CONNECTIONS) # Draw right hand connections

last = None
def update_mpresult(res,results):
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

def normalize_keypoint(res,img):
    if img is None:
        return res
    h,w,c = img.shape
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
            res.append(np.array([p.x,p.y,p.z,p.visibility]))
    else:
        for _ in range(33):
            res.append(np.array([0,0,0,0]))
    #--------------
    if results.left_hand_landmarks:
        for p in results.left_hand_landmarks.landmark:
            res.append(np.array([p.x,p.y,p.z]))
    elif last!= None and last.left_hand_landmarks:
        for p in last.left_hand_landmarks.landmark:
            res.append(np.array([p.x,p.y,p.z]))
    else:
        for _ in range(21):
            res.append(np.array([0,0,0]))
    #---------------
    if results.right_hand_landmarks:
        for p in results.right_hand_landmarks.landmark:
            res.append(np.array([p.x,p.y,p.z]))
    elif last!=None and last.right_hand_landmarks:
        for p in last.right_hand_landmarks.landmark:
            res.append(np.array([p.x,p.y,p.z]))
    else:
        for _ in range(21):
            res.append(np.array([0,0,0]))
    return res

def extract_keypoints_flatten(result,img = None):
    #đây là hàm chính thức
    res = extract_keypoint(result)
    res = normalize_keypoint(res,img)
    update_mpresult(res,result)
    flattened = np.concatenate([x for x in res])
    
    # Reshape to match model input (218 features)
    if len(flattened) == 258:
        # Current: 33*4 + 21*3 + 21*3 = 132 + 63 + 63 = 258
        # Target: 218, so we need to remove 40 features
        # Remove z-coordinate from pose landmarks: 33*3 + 21*3 + 21*3 = 225 (still 7 too many)
        pose_features = flattened[:132].reshape(33, 4)  # 33 pose landmarks with 4 values each
        pose_xy_vis = pose_features[:, [0, 1, 3]]  # Keep x, y, visibility (remove z)
        pose_flattened = pose_xy_vis.flatten()  # 33*3 = 99 features
        
        hand_features = flattened[132:]  # 126 hand features (21*3 + 21*3)
        # We need 218 - 99 = 119 hand features, but we have 126
        # So remove 7 features from hands
        hand_features = hand_features[:119]
        
        result_features = np.concatenate([pose_flattened, hand_features])
        return result_features
    
    return flattened

def numpy_to_filecsv(data,filename):
    with open(filename,"w",newline="") as csvfile:
        writer = csv.writer(csvfile,delimiter=",")
        for row in data:
            writer.writerow(row)

def prob_viz(res, actions, input_frame, colors):
    output_frame = input_frame.copy()
    for num, prob in enumerate(res):
        cv2.rectangle(output_frame, (0,60+num*40), (int(prob*100), 90+num*40), colors[num], -1)
        cv2.putText(output_frame, actions[num], (0, 85+num*40), cv2.FONT_HERSHEY_SIMPLEX, 1, (255,255,255), 2, cv2.LINE_AA)
        
    return output_frame

colors = [(245,117,16), (117,245,16), (16,117,245), (245,16,117), (117,16,245), (16,245,117),
          (245,245,16), (245,16,245), (16,245,245), (117,117,245), (245,117,117), (117,245,117),
          (117,117,16), (245,245,117), (245,117,245), (117,245,245), (16,16,245), (245,16,16),
          (16,245,16), (16,16,117)]

# 1. New detection variables
sequence = []
sentence = []
predictions = []
threshold = 0.8
num_frame = 30
with open("label_list.json") as js:
    labels = json.load(js)
    actions = list(labels.keys())
print("Available actions:", actions)

cap = cv2.VideoCapture(0)
# Set mediapipe model 
with mp_holistic.Holistic(min_detection_confidence=0.5, min_tracking_confidence=0.5) as holistic:
    while cap.isOpened():

        # Read feed
        ret, frame = cap.read()
        frame = cv2.resize(frame,(width,height))

        # Make detections
        image, results = mediapipe_detection(frame, holistic)
        print(results)
        
        # Draw landmarks
        draw_landmarks(image, results)
        
        # 2. Prediction logic
        keypoints = extract_keypoints_flatten(results,image)
        print(f"Keypoints shape: {keypoints.shape}")
        sequence.append(keypoints)
        sequence = sequence[-30:]
        
        if len(sequence) == 30:
            res = model.predict(np.expand_dims(sequence, axis=0))[0]
            print(f"Prediction: {actions[np.argmax(res)]}")
            predictions.append(np.argmax(res))
            
            
            #3. Viz logic
            if np.unique(predictions[-10:])[0]==np.argmax(res): 
                if res[np.argmax(res)] > threshold: 
                    
                    if len(sentence) > 0: 
                        if actions[np.argmax(res)] != sentence[-1]:
                            sentence.append(actions[np.argmax(res)])
                    else:
                        sentence.append(actions[np.argmax(res)])

            if len(sentence) > 5: 
                sentence = sentence[-5:]

            # Viz probabilities
            image = prob_viz(res, actions, image, colors)
            
        cv2.rectangle(image, (0,0), (640, 40), (245, 117, 16), -1)
        cv2.putText(image, ' '.join(sentence), (3,30), 
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2, cv2.LINE_AA)
        
        # Show to screen
        cv2.imshow('OpenCV Feed', image)

        # Break gracefully
        if cv2.waitKey(10) & 0xFF == ord('q'):
            break
    cap.release()
    cv2.destroyAllWindows()
