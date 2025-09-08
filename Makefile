.PHONY: help setup run test clean install-deps web-dev web-build web-deploy

help:
	@echo "Vietnamese Sign Language Recognition - Available Commands:"
	@echo ""
	@echo "Desktop Application:"
	@echo "  setup          - Set up Python environment and install dependencies"
	@echo "  run            - Run the desktop application"
	@echo "  test           - Run model tests"
	@echo "  clean          - Clean up temporary files"
	@echo ""
	@echo "Web Application:"
	@echo "  web-dev        - Start web application in development mode"
	@echo "  web-dev-stop   - Stop web development processes"
	@echo "  web-build      - Build web application for production"
	@echo "  web-deploy     - Deploy web application using Docker"
	@echo "  web-stop       - Stop web application containers"
	@echo "  web-logs       - View web application logs"
	@echo ""

# Desktop Application Commands
setup:
	@echo "Setting up Vietnamese Sign Language Recognition..."
	sudo apt update
	sudo apt install -y python3.10 python3.10-venv gfortran libopenblas-dev liblapack-dev
	python3.10 -m venv .venv
	.venv/bin/pip install --upgrade pip
	.venv/bin/pip install opencv-python mediapipe tensorflow numpy matplotlib

run:
	@echo "Starting Vietnamese Sign Language Recognition..."
	.venv/bin/python predict_realtime_fixed.py

test:
	@echo "Testing model..."
	.venv/bin/python test_model.py

clean:
	@echo "Cleaning up..."
	find . -type f -name "*.pyc" -delete
	find . -type d -name "__pycache__" -delete
	find . -type f -name "*.log" -delete

# Web Application Commands
web-dev:
	./scripts/web-dev-simple.sh

web-dev-stop:
	./scripts/web-dev.sh stop

web-build:
	@echo "Building web application..."
	cd frontend && npm install && npm run build
	@echo "Web application built successfully!"

web-deploy:
	@echo "Deploying web application with Docker..."
	docker-compose up --build -d
	@echo "Web application deployed!"
	@echo "Access at: http://localhost"

web-stop:
	@echo "Stopping web application containers..."
	docker-compose down

web-logs:
	@echo "Viewing web application logs..."
	docker-compose logs -f

install-deps:
	@echo "Installing system dependencies..."
	sudo apt update
	sudo apt install -y python3.10 python3.10-venv nodejs npm docker.io docker-compose gfortran libopenblas-dev liblapack-dev
