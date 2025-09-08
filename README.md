# Vietnamese Sign Language Recognition

Real-time Vietnamese sign language recognition system using MediaPipe and TensorFlow.

## Features

### Desktop Application
- Recognizes 20 Vietnamese sign language gestures
- Real-time webcam detection
- MediaPipe pose and hand tracking
- 1D CNN + Transformer model

### Web Application
- Simple HTML/CSS/JavaScript interface
- Real-time WebSocket communication
- Live camera feed with instant recognition
- Confidence visualization and probability distribution
- Voice synthesis for recognized signs
- Sentence building from consecutive signs
- No build process required - just HTML/CSS/JS files

## Supported Signs
`an`, `ban`, `ban dem`, `ban ngay`, `bo`, `cam on`, `choi`, `cuoi`, `di`, `di hoc`, `khoc`, `lam viec`, `me`, `moi ngay`, `sach`, `toi`, `viet`, `xem`, `xin chao`, `xin loi`

## Requirements
- Python 3.10 (MediaPipe compatibility)
- Webcam
- Ubuntu/Linux (tested on Ubuntu 22.04)

## Quick Start

### Desktop Application
```bash
make setup
make run
```

### Web Application
```bash
# Option 1: Docker (Recommended)
make web-deploy

# Option 2: Development mode
make web-dev
```

## Manual Setup

### 1. Install System Dependencies
```bash
sudo apt update
sudo apt install -y python3.10 python3.10-venv gfortran libopenblas-dev liblapack-dev
```

### 2. Create Virtual Environment
```bash
python3.10 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
```

### 3. Install Python Dependencies
```bash
pip install opencv-python mediapipe tensorflow numpy matplotlib
```

### 4. Run Application
```bash
python predict_realtime_fixed.py
```

## Usage
1. Run the application
2. Position yourself in front of the webcam
3. Perform Vietnamese sign language gestures
4. View real-time predictions on screen
5. Press 'q' to quit

## Project Structure
```
├── models/model_train_13/     # Pre-trained model files
├── predict_realtime_fixed.py  # Desktop application (fixed version)
├── backend/                   # Web application backend
│   ├── app.py                # FastAPI server with WebSocket support
│   ├── requirements.txt      # Backend dependencies
│   └── Dockerfile           # Backend container config
├── frontend/                 # Web application frontend
│   ├── index.html          # Main HTML page
│   ├── style.css           # CSS styles
│   ├── script.js           # JavaScript functionality
│   └── Dockerfile          # Frontend container config
├── docker-compose.yml       # Multi-service orchestration
├── label_list.json         # Sign language labels
├── test_model.py          # Model validation script
├── web-setup.md          # Web application documentation
└── requirements.txt      # Desktop app dependencies
```

## Troubleshooting
- **Camera not working**: Check webcam permissions
- **Import errors**: Ensure Python 3.10 and correct virtual environment
- **Model errors**: Verify model files in `models/model_train_13/`

## Development

### Desktop Application
See `fix.md` for detailed information about issues resolved and solutions applied.

### Web Application
See `web-setup.md` for comprehensive web application setup, usage, and development guide.

### Available Commands
```bash
# Desktop Application
make setup    # Set up Python environment
make run      # Run desktop application
make test     # Test model functionality

# Web Application
make web-dev     # Development mode
make web-deploy  # Docker deployment
make web-stop    # Stop containers
make web-logs    # View logs
```
