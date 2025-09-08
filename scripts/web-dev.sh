#!/bin/bash

PID_FILE=".web-dev.pid"

# Trap function to handle Ctrl+C
cleanup() {
    echo -e "\nReceived interrupt signal. Stopping all processes..."
    stop_dev
    exit 0
}

# Set trap for SIGINT (Ctrl+C)
trap cleanup SIGINT

start_dev() {
    echo "Starting web application in development mode..."
    
    # Kill any existing processes
    stop_dev
    
    # Start backend
    echo "Starting backend server..."
    cd backend
    python3.10 -m venv .venv 2>/dev/null || true
    .venv/bin/pip install -r requirements.txt > /dev/null 2>&1
    .venv/bin/uvicorn app:app --host 0.0.0.0 --port 8001 --reload &
    BACKEND_PID=$!
    cd ..
    
    # Start frontend
    echo "Starting frontend development server..."
    cd frontend
    npm install > /dev/null 2>&1
    npm start &
    FRONTEND_PID=$!
    cd ..
    
    # Save PIDs
    echo "$BACKEND_PID $FRONTEND_PID" > $PID_FILE
    
    echo "Web application started!"
    echo "Frontend: http://localhost:3000"
    echo "Backend API: http://localhost:8001"
    echo "Press Ctrl+C to stop all processes"
    
    # Wait for processes to keep script running
    wait
}

stop_dev() {
    echo "Stopping web development processes..."
    
    # Kill processes from PID file
    if [ -f $PID_FILE ]; then
        while read -r line; do
            for pid in $line; do
                if kill -0 $pid 2>/dev/null; then
                    kill $pid 2>/dev/null
                    echo "Stopped process $pid"
                fi
            done
        done < $PID_FILE
        rm -f $PID_FILE
    fi
    
    # Kill any remaining processes on ports 3000 and 8001
    pkill -f "uvicorn app:app" 2>/dev/null || true
    pkill -f "npm start" 2>/dev/null || true
    
    # Kill processes using ports 3000 and 8001
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    lsof -ti:8001 | xargs kill -9 2>/dev/null || true
    
    echo "All web development processes stopped"
}

case "$1" in
    start)
        start_dev
        ;;
    stop)
        stop_dev
        ;;
    restart)
        stop_dev
        sleep 2
        start_dev
        ;;
    *)
        echo "Usage: $0 {start|stop|restart}"
        exit 1
        ;;
esac
