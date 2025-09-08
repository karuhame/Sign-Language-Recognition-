# Vietnamese Sign Language Recognition - Web Application

A modern web application for real-time Vietnamese sign language recognition using AI and computer vision.

## 🌟 Features

- **Real-time Recognition**: Live camera feed with instant sign language detection
- **Modern UI**: Beautiful, responsive interface with glass-morphism design
- **WebSocket Communication**: Real-time bidirectional communication between frontend and backend
- **Voice Synthesis**: Text-to-speech for recognized signs in Vietnamese
- **Confidence Visualization**: Real-time probability distribution and confidence scores
- **Sentence Building**: Automatic sentence construction from recognized signs
- **Docker Support**: Easy deployment with Docker and Docker Compose

## 🏗️ Architecture

```
┌─────────────────┐    WebSocket     ┌─────────────────┐
│  HTML Frontend  │◄─────────────────►│  FastAPI Backend│
│   (Port 3000)   │                  │   (Port 8001)   │
└─────────────────┘                  └─────────────────┘
         │                                      │
         │                                      │
         ▼                                      ▼
┌─────────────────┐                  ┌─────────────────┐
│     Nginx       │                  │   TensorFlow    │
│  (Port 80)      │                  │     Model       │
└─────────────────┘                  └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Webcam/Camera access
- Modern web browser with WebRTC support

### Option 1: Docker Deployment (Recommended)

1. **Clone and navigate to the project**:
   ```bash
   cd nhan-dien-thu-ngu
   ```

2. **Build and start all services**:
   ```bash
   docker-compose up --build
   ```

3. **Access the application**:
   - Open http://localhost in your browser
   - Allow camera permissions when prompted
   - Click "Start Recognition" to begin

### Option 2: Development Setup

#### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Create virtual environment**:
   ```bash
   python3.10 -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the backend server**:
   ```bash
   uvicorn app:app --host 0.0.0.0 --port 8001 --reload
   ```

#### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   ```

4. **Access the application**:
   - Open http://localhost:3000 in your browser

## 📱 Usage Guide

### Getting Started

1. **Launch the Application**: Open the web app in your browser
2. **Camera Setup**: Allow camera permissions when prompted
3. **Start Recognition**: Click the "Start Recognition" button
4. **Position Yourself**: Stand in front of the camera with good lighting
5. **Perform Signs**: Make Vietnamese sign language gestures
6. **View Results**: Watch real-time predictions and sentence building

### Interface Overview

#### Camera Feed Section
- **Live Video**: Shows your camera feed
- **Connection Status**: Indicates WebSocket connection (red/yellow/green)
- **Start/Stop Button**: Controls recognition session

#### Status Panel
- **Sequence Length**: Shows frames collected (needs 30 for prediction)
- **Landmarks Detected**: Indicates if pose/hand landmarks are found
- **Progress Bar**: Visual indicator of sequence completion

#### Results Section
- **Current Prediction**: Shows the most recent recognized sign
- **Confidence Score**: Color-coded confidence level (red/yellow/green)
- **Recognized Sentence**: Builds sentences from consecutive signs
- **Probability Distribution**: Shows confidence for all possible signs

### Tips for Best Results

1. **Lighting**: Ensure good, even lighting on your face and hands
2. **Background**: Use a plain, contrasting background
3. **Distance**: Position yourself 1-2 meters from the camera
4. **Gestures**: Make clear, deliberate sign language gestures
5. **Stability**: Hold each sign for 2-3 seconds for better recognition
6. **Sequence**: Wait for 30 frames to be collected before expecting predictions

## 🔧 Configuration

### Backend Configuration

Edit `backend/app.py` to modify:
- **Confidence Threshold**: Change `threshold = 0.8` (line 168)
- **Sequence Length**: Modify `sequence[-30:]` (line 195)
- **Frame Rate**: Adjust WebSocket frame processing interval

### Frontend Configuration

Edit `frontend/src/App.tsx` to modify:
- **WebSocket URL**: Change `ws://localhost:8001/ws` for different backend
- **Frame Send Rate**: Modify `setTimeout(sendFrame, 100)` for different FPS
- **UI Colors**: Update Tailwind classes for different themes

## 🐳 Docker Configuration

### Services

- **Backend**: FastAPI server with TensorFlow model
- **Frontend**: HTML/CSS/JS app served by Nginx
- **Nginx**: Reverse proxy for routing and load balancing

### Volumes

- `./models:/app/models:ro`: Model files (read-only)
- `./label_list.json:/app/label_list.json:ro`: Sign labels (read-only)

### Environment Variables

- `PYTHONUNBUFFERED=1`: Python output buffering disabled

## 🔍 Troubleshooting

### Common Issues

1. **Camera Not Working**:
   - Check browser permissions
   - Ensure camera is not used by another application
   - Try different browsers (Chrome recommended)

2. **WebSocket Connection Failed**:
   - Verify backend is running on port 8001
   - Check firewall settings
   - Ensure no other services are using the ports

3. **Model Loading Errors**:
   - Verify model files exist in `models/model_train_13/`
   - Check file permissions
   - Ensure sufficient memory for TensorFlow

4. **Low Recognition Accuracy**:
   - Improve lighting conditions
   - Use plain background
   - Make clearer, slower gestures
   - Check if landmarks are being detected

### Performance Optimization

1. **Reduce Frame Rate**: Increase timeout in `sendFrame()` function
2. **Lower Resolution**: Modify video constraints in `startRecording()`
3. **Batch Processing**: Implement frame batching for better performance
4. **Model Optimization**: Use TensorFlow Lite for faster inference

## 🛠️ Development

### API Endpoints

- `GET /`: Health check endpoint
- `GET /actions`: Returns list of available sign language actions
- `WebSocket /ws`: Real-time video frame processing

### WebSocket Protocol

#### Client → Server
```json
{
  "type": "frame",
  "frame": "data:image/jpeg;base64,..."
}
```

#### Server → Client
```json
{
  "type": "prediction",
  "predicted_action": "xin chao",
  "confidence": 0.95,
  "probabilities": [0.01, 0.02, ..., 0.95],
  "sentence": ["xin", "chao"],
  "sequence_length": 30,
  "has_landmarks": true
}
```

### File Structure

```
├── backend/
│   ├── app.py              # FastAPI application
│   ├── requirements.txt    # Python dependencies
│   └── Dockerfile         # Backend container config
├── frontend/
│   ├── index.html       # Main HTML page
│   ├── style.css        # CSS styles  
│   ├── script.js        # JavaScript functionality
│   ├── Dockerfile       # Frontend container config
│   └── nginx.conf       # Nginx configuration
│   │   └── index.html     # HTML template
│   ├── package.json       # Node.js dependencies
│   ├── tailwind.config.js # Tailwind configuration
│   ├── nginx.conf         # Frontend nginx config
│   └── Dockerfile         # Frontend container config
├── docker-compose.yml     # Multi-service orchestration
├── nginx.conf            # Main reverse proxy config
└── web-setup.md          # This documentation
```

## 📝 License

This project is part of the Vietnamese Sign Language Recognition system developed for educational and research purposes.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

For issues or questions, please refer to the main project documentation. 