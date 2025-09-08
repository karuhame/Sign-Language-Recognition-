import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  VideoCameraIcon, 
  StopIcon, 
  SpeakerWaveIcon,
  InformationCircleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import './index.css';

interface PredictionData {
  type: string;
  predicted_action?: string;
  confidence?: number;
  probabilities?: number[];
  sentence?: string[];
  sequence_length?: number;
  has_landmarks?: boolean;
}

const ACTIONS = [
  "an", "ban", "ban dem", "ban ngay", "bo", "cam on", "choi", "cuoi", 
  "di", "di hoc", "khoc", "lam viec", "me", "moi ngay", "sach", "toi", 
  "viet", "xem", "xin chao", "xin loi"
];

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [sentence, setSentence] = useState<string[]>([]);
  const [sequenceLength, setSequenceLength] = useState(0);
  const [hasLandmarks, setHasLandmarks] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      // Check if running on HTTPS or localhost
      if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        alert('Camera access requires HTTPS or localhost. Please use https:// or access via localhost');
        return;
      }

      // Check if mediaDevices is supported
      if (!navigator.mediaDevices) {
        alert('Your browser does not support camera access');
        return;
      }

      if (!navigator.mediaDevices.getUserMedia) {
        alert('getUserMedia is not supported in your browser');
        return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 },
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsRecording(true);
        
        // Connect to WebSocket
        setConnectionStatus('connecting');
        const ws = new WebSocket('ws://localhost:8001/ws');
        wsRef.current = ws;
        
        ws.onopen = () => {
          setConnectionStatus('connected');
          console.log('WebSocket connected');
        };
        
        ws.onmessage = (event) => {
          const data: PredictionData = JSON.parse(event.data);
          console.log('Received from server:', data);
          setPrediction(data);
          
          if (data.sentence) {
            setSentence(data.sentence);
          }
          if (data.sequence_length !== undefined) {
            setSequenceLength(data.sequence_length);
          }
          if (data.has_landmarks !== undefined) {
            setHasLandmarks(data.has_landmarks);
          }
        };
        
        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setConnectionStatus('disconnected');
        };
        
        ws.onclose = () => {
          setConnectionStatus('disconnected');
          console.log('WebSocket disconnected');
        };
        
        // Start sending frames
        sendFrames();
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Please allow camera access to use this feature.');
    }
  };

  const stopRecording = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsRecording(false);
    setPrediction(null);
    setSentence([]);
    setSequenceLength(0);
    setHasLandmarks(false);
    setConnectionStatus('disconnected');
  };

  const sendFrames = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (!video || !canvas || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    const sendFrame = () => {
      if (!isRecording || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        return;
      }
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      console.log('Sending frame to server');
      wsRef.current.send(JSON.stringify({
        type: 'frame',
        frame: imageData
      }));
      
      setTimeout(sendFrame, 100); // Send frame every 100ms
    };
    
    sendFrame();
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      speechSynthesis.speak(utterance);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500';
    if (confidence >= 0.6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      default: return 'bg-red-500';
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container px-4 py-8 mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <h1 className="mb-4 text-4xl font-bold text-white md:text-5xl">
            Vietnamese Sign Language Recognition
          </h1>
          <p className="max-w-2xl mx-auto text-lg text-white/80">
            Real-time recognition of Vietnamese sign language gestures using AI and computer vision
          </p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Video Section */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="p-6 glass-effect rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-semibold text-white">Camera Feed</h2>
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${getConnectionStatusColor()}`}></div>
                  <span className="text-sm capitalize text-white/80">{connectionStatus}</span>
                </div>
              </div>
              
              <div className="overflow-hidden bg-gray-900 video-container rounded-xl">
                {isRecording ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-auto"
                    onLoadedMetadata={sendFrames}
                  />
                ) : (
                  <div className="flex items-center justify-center aspect-video text-white/60">
                    <div className="text-center">
                      <VideoCameraIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Click start to begin recognition</p>
                    </div>
                  </div>
                )}
              </div>
              
              <canvas ref={canvasRef} className="hidden" />
              
              <div className="flex justify-center mt-6">
                {!isRecording ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={startRecording}
                    className="flex items-center px-8 py-3 space-x-2 font-medium text-white transition-colors rounded-full bg-primary-600 hover:bg-primary-700"
                  >
                    <VideoCameraIcon className="w-5 h-5" />
                    <span>Start Recognition</span>
                  </motion.button>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={stopRecording}
                    className="flex items-center px-8 py-3 space-x-2 font-medium text-white transition-colors bg-red-600 rounded-full hover:bg-red-700"
                  >
                    <StopIcon className="w-5 h-5" />
                    <span>Stop Recognition</span>
                  </motion.button>
                )}
              </div>
            </div>

            {/* Status Information */}
            {isRecording && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 glass-effect rounded-2xl"
              >
                <h3 className="mb-4 text-lg font-semibold text-white">Status</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-white/80">Sequence Length:</span>
                    <span className="font-medium text-white">{sequenceLength}/30</span>
                  </div>
                  <div className="w-full h-2 bg-gray-700 rounded-full">
                    <div 
                      className="h-2 transition-all duration-300 rounded-full bg-primary-500"
                      style={{ width: `${(sequenceLength / 30) * 100}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/80">Landmarks Detected:</span>
                    <span className={`flex items-center space-x-1 ${hasLandmarks ? 'text-green-400' : 'text-red-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" />
                      <span>{hasLandmarks ? 'Yes' : 'No'}</span>
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Results Section */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Current Prediction */}
            <div className="p-6 glass-effect rounded-2xl">
              <h2 className="mb-4 text-2xl font-semibold text-white">Current Prediction</h2>
              
              <AnimatePresence>
                {prediction && prediction.type === 'prediction' ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="p-6 prediction-card bg-white/10 rounded-xl"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-3xl font-bold text-white">
                        {prediction.predicted_action}
                      </h3>
                      <button
                        onClick={() => prediction.predicted_action && speakText(prediction.predicted_action)}
                        className="p-2 transition-colors rounded-full bg-white/20 hover:bg-white/30"
                      >
                        <SpeakerWaveIcon className="w-5 h-5 text-white" />
                      </button>
                    </div>
                    
                    <div className="mb-4">
                      <div className="flex justify-between mb-2 text-sm text-white/80">
                        <span>Confidence</span>
                        <span>{((prediction.confidence || 0) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-3 bg-gray-700 rounded-full">
                        <div 
                          className={`confidence-bar h-3 rounded-full ${getConfidenceColor(prediction.confidence || 0)}`}
                          style={{ width: `${(prediction.confidence || 0) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="py-12 text-center text-white/60">
                    <InformationCircleIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Waiting for predictions...</p>
                    <p className="mt-2 text-sm">Make sure you're visible to the camera</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Sentence */}
            <div className="p-6 glass-effect rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-semibold text-white">Recognized Sentence</h2>
                {sentence.length > 0 && (
                  <button
                    onClick={() => speakText(sentence.join(' '))}
                    className="p-2 transition-colors rounded-full bg-white/20 hover:bg-white/30"
                  >
                    <SpeakerWaveIcon className="w-5 h-5 text-white" />
                  </button>
                )}
              </div>
              
              <div className="min-h-[100px] bg-white/5 rounded-xl p-4">
                {sentence.length > 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-wrap gap-2"
                  >
                    {sentence.map((word, index) => (
                      <motion.span
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="px-3 py-1 text-sm font-medium text-white rounded-full bg-primary-600"
                      >
                        {word}
                      </motion.span>
                    ))}
                  </motion.div>
                ) : (
                  <p className="py-8 text-center text-white/60">
                    Recognized words will appear here...
                  </p>
                )}
              </div>
            </div>

            {/* Probability Distribution */}
            {prediction && prediction.probabilities && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 glass-effect rounded-2xl"
              >
                <h2 className="mb-4 text-2xl font-semibold text-white">Probability Distribution</h2>
                <div className="space-y-2 overflow-y-auto max-h-60">
                  {ACTIONS.map((action, index) => {
                    const probability = prediction.probabilities![index];
                    return (
                      <div key={action} className="flex items-center space-x-3">
                        <div className="w-20 text-sm truncate text-white/80">{action}</div>
                        <div className="flex-1 h-2 bg-gray-700 rounded-full">
                          <div 
                            className="h-2 transition-all duration-300 rounded-full bg-primary-500"
                            style={{ width: `${probability * 100}%` }}
                          ></div>
                        </div>
                        <div className="w-12 text-xs text-right text-white/60">
                          {(probability * 100).toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default App; 