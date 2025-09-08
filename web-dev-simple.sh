#!/bin/bash

echo "Starting Vietnamese Sign Language Recognition Web App..."

# Start backend server
echo "Starting backend server on port 8001..."
cd backend
if [ ! -d ".venv" ]; then
    python3.10 -m venv .venv
fi
.venv/bin/pip install -r requirements.txt > /dev/null 2>&1
.venv/bin/uvicorn app:app --host 0.0.0.0 --port 8001 --reload &
BACKEND_PID=$!
cd ..

# Start frontend server
echo "Starting frontend server on port 3000..."
cd frontend
python3 -m http.server 3000 &
FRONTEND_PID=$!
cd ..

echo ""
echo "🚀 Web application started successfully!"
echo "Frontend: http://localhost:3000"
echo "Backend API: http://localhost:8001"
echo ""
echo "Press Ctrl+C to stop all processes"

# Save PIDs for cleanup
echo "$BACKEND_PID $FRONTEND_PID" > .web-dev.pid

# Wait for interrupt
trap 'echo ""; echo "Stopping servers..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; rm -f .web-dev.pid; exit' INT

# Keep script running
wait 