class SignLanguageApp {
    constructor() {
        this.ws = null;
        this.videoElement = null;
        this.canvas = null;
        this.isRecording = false;
        this.sequence = [];
        this.sentence = [];
        this.frameInterval = null;
        
        this.actions = [
            "an", "ban", "ban dem", "ban ngay", "bo", "cam on", "choi", "cuoi", 
            "di", "di hoc", "khoc", "lam viec", "me", "moi ngay", "sach", "toi", 
            "viet", "xem", "xin chao", "xin loi"
        ];
        
        this.init();
    }
    
    init() {
        this.bindElements();
        this.bindEvents();
        console.log('Vietnamese Sign Language Recognition App initialized');
    }
    
    bindElements() {
        this.videoElement = document.getElementById('videoElement');
        this.canvas = document.getElementById('canvas');
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.connectionStatus = document.getElementById('connectionStatus');
        this.videoPlaceholder = document.getElementById('videoPlaceholder');
        this.statusCard = document.getElementById('statusCard');
        this.sequenceLength = document.getElementById('sequenceLength');
        this.progressFill = document.getElementById('progressFill');
        this.landmarksStatus = document.getElementById('landmarksStatus');
        this.predictionContent = document.getElementById('predictionContent');
        this.sentenceContent = document.getElementById('sentenceContent');
        this.speakBtn = document.getElementById('speakBtn');
        this.probabilityCard = document.getElementById('probabilityCard');
        this.probabilityContent = document.getElementById('probabilityContent');
    }
    
    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startRecording());
        this.stopBtn.addEventListener('click', () => this.stopRecording());
        this.speakBtn.addEventListener('click', () => this.speakSentence());
    }
    
    async startRecording() {
        try {
            console.log('Starting camera...');
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { width: 640, height: 480 },
                audio: false 
            });
            
            this.videoElement.srcObject = stream;
            this.videoPlaceholder.style.display = 'none';
            this.videoElement.style.display = 'block';
            
            this.startBtn.style.display = 'none';
            this.stopBtn.style.display = 'inline-flex';
            this.statusCard.style.display = 'block';
            
            this.isRecording = true;
            
            // Connect to WebSocket
            this.connectWebSocket();
            
            // Wait for video to load metadata before starting frame sending
            this.videoElement.addEventListener('loadedmetadata', () => {
                console.log('Video metadata loaded, starting frame capture');
                this.startFrameCapture();
            });
            
        } catch (error) {
            console.error('Error accessing camera:', error);
            alert('Please allow camera access to use this feature.');
        }
    }
    
    stopRecording() {
        console.log('Stopping recording...');
        
        if (this.videoElement.srcObject) {
            const stream = this.videoElement.srcObject;
            stream.getTracks().forEach(track => track.stop());
            this.videoElement.srcObject = null;
        }
        
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        
        if (this.frameInterval) {
            clearInterval(this.frameInterval);
            this.frameInterval = null;
        }
        
        this.videoElement.style.display = 'none';
        this.videoPlaceholder.style.display = 'flex';
        this.startBtn.style.display = 'inline-flex';
        this.stopBtn.style.display = 'none';
        this.statusCard.style.display = 'none';
        this.probabilityCard.style.display = 'none';
        
        this.isRecording = false;
        this.sequence = [];
        this.sentence = [];
        
        this.updateConnectionStatus('disconnected');
        this.resetPrediction();
        this.resetSentence();
    }
    
    connectWebSocket() {
        console.log('Connecting to WebSocket...');
        this.updateConnectionStatus('connecting');
        
        this.ws = new WebSocket('ws://localhost:8001/ws');
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
            this.updateConnectionStatus('connected');
        };
        
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            console.log('Received from server:', data);
            this.handleWebSocketMessage(data);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.updateConnectionStatus('disconnected');
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            this.updateConnectionStatus('disconnected');
        };
    }
    
    startFrameCapture() {
        this.canvas.width = this.videoElement.videoWidth || 640;
        this.canvas.height = this.videoElement.videoHeight || 480;
        
        this.frameInterval = setInterval(() => {
            if (!this.isRecording || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
                return;
            }
            
            this.captureAndSendFrame();
        }, 100); // Send frame every 100ms
    }
    
    captureAndSendFrame() {
        const ctx = this.canvas.getContext('2d');
        if (!ctx) return;
        
        ctx.drawImage(this.videoElement, 0, 0, this.canvas.width, this.canvas.height);
        const imageData = this.canvas.toDataURL('image/jpeg', 0.8);
        
        console.log('Sending frame to server');
        this.ws.send(JSON.stringify({
            type: 'frame',
            frame: imageData
        }));
    }
    
    handleWebSocketMessage(data) {
        if (data.sequence_length !== undefined) {
            this.updateSequenceLength(data.sequence_length);
        }
        
        if (data.has_landmarks !== undefined) {
            this.updateLandmarksStatus(data.has_landmarks);
        }
        
        if (data.type === 'prediction') {
            this.updatePrediction(data);
            this.updateSentence(data.sentence || []);
            this.updateProbabilities(data.probabilities || []);
        }
    }
    
    updateConnectionStatus(status) {
        this.connectionStatus.textContent = status;
        this.statusIndicator.className = `status-indicator ${status}`;
    }
    
    updateSequenceLength(length) {
        this.sequenceLength.textContent = `${length}/30`;
        const percentage = (length / 30) * 100;
        this.progressFill.style.width = `${percentage}%`;
    }
    
    updateLandmarksStatus(hasLandmarks) {
        this.landmarksStatus.textContent = hasLandmarks ? 'Yes' : 'No';
        this.landmarksStatus.className = hasLandmarks ? 'status-yes' : 'status-no';
    }
    
    updatePrediction(data) {
        const { predicted_action, confidence } = data;
        
        this.predictionContent.innerHTML = `
            <div class="prediction-result">
                <div class="prediction-header">
                    <div class="prediction-text">${predicted_action}</div>
                    <button class="btn btn-speak" onclick="app.speakText('${predicted_action}')">
                        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <polygon points="11 5,6 9,2 9,2 15,6 15,11 19"></polygon>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                        </svg>
                    </button>
                </div>
                <div class="confidence-section">
                    <div class="confidence-label">
                        <span>Confidence</span>
                        <span>${(confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div class="confidence-bar">
                        <div class="confidence-fill ${this.getConfidenceClass(confidence)}" 
                             style="width: ${confidence * 100}%"></div>
                    </div>
                </div>
            </div>
        `;
    }
    
    resetPrediction() {
        this.predictionContent.innerHTML = `
            <div class="no-prediction">
                <svg class="info-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <p>Waiting for predictions...</p>
                <small>Make sure you're visible to the camera</small>
            </div>
        `;
    }
    
    updateSentence(sentence) {
        this.sentence = sentence;
        
        if (sentence.length > 0) {
            const wordsHtml = sentence.map((word, index) => 
                `<span class="word-tag" style="animation-delay: ${index * 0.1}s">${word}</span>`
            ).join('');
            
            this.sentenceContent.innerHTML = `<div class="sentence-words">${wordsHtml}</div>`;
            this.speakBtn.style.display = 'inline-flex';
        } else {
            this.resetSentence();
        }
    }
    
    resetSentence() {
        this.sentenceContent.innerHTML = '<p class="no-sentence">Recognized words will appear here...</p>';
        this.speakBtn.style.display = 'none';
    }
    
    updateProbabilities(probabilities) {
        if (probabilities.length === 0) return;
        
        this.probabilityCard.style.display = 'block';
        
        const probabilityHtml = this.actions.map((action, index) => {
            const probability = probabilities[index] || 0;
            return `
                <div class="probability-item">
                    <div class="probability-label">${action}</div>
                    <div class="probability-bar">
                        <div class="probability-fill" style="width: ${probability * 100}%"></div>
                    </div>
                    <div class="probability-value">${(probability * 100).toFixed(1)}%</div>
                </div>
            `;
        }).join('');
        
        this.probabilityContent.innerHTML = probabilityHtml;
    }
    
    getConfidenceClass(confidence) {
        if (confidence >= 0.8) return 'confidence-high';
        if (confidence >= 0.6) return 'confidence-medium';
        return 'confidence-low';
    }
    
    speakText(text) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'vi-VN';
            speechSynthesis.speak(utterance);
        }
    }
    
    speakSentence() {
        if (this.sentence.length > 0) {
            this.speakText(this.sentence.join(' '));
        }
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new SignLanguageApp();
}); 