#!/bin/bash

# Ergonomic Posture Monitor Setup Script
# For Unix/Linux systems

set -e  # Exit on any error

echo "🚀 Setting up Ergonomic Posture Monitor..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

# Check system requirements
print_status "Checking system requirements..."

# Check Python version
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version | cut -d' ' -f2)
    print_success "Python $PYTHON_VERSION found"
else
    print_error "Python 3 is required but not installed"
    print_status "Please install Python 3.9+ and try again"
    exit 1
fi

# Check Node.js version
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version | cut -d'v' -f2)
    print_success "Node.js $NODE_VERSION found"
else
    print_error "Node.js is required but not installed"
    print_status "Please install Node.js 16+ and try again"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    print_success "npm $NPM_VERSION found"
else
    print_error "npm is required but not installed"
    exit 1
fi

# Check git
if command -v git &> /dev/null; then
    print_success "Git found"
else
    print_warning "Git not found - some features may not work"
fi

# Check camera access
print_status "Checking camera access..."
if command -v v4l2-ctl &> /dev/null; then
    if v4l2-ctl --list-devices &> /dev/null; then
        print_success "Camera devices detected"
    else
        print_warning "No camera devices found"
    fi
else
    print_warning "v4l2-ctl not found - cannot check camera"
fi

# Setup Backend
print_status "Setting up backend..."

cd backend

# Create virtual environment
if [ ! -d "venv" ]; then
    print_status "Creating virtual environment..."
    python3 -m venv venv
    print_success "Virtual environment created"
else
    print_status "Virtual environment already exists"
fi

# Activate virtual environment
print_status "Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
print_status "Upgrading pip..."
pip install --upgrade pip

# Install Python dependencies
print_status "Installing Python dependencies..."
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    print_status "Creating .env file..."
    cp env.example .env
    print_success ".env file created"
else
    print_status ".env file already exists"
fi

# Create data directory
if [ ! -d "data" ]; then
    print_status "Creating data directory..."
    mkdir -p data
    print_success "Data directory created"
fi

cd ..

# Setup Frontend
print_status "Setting up frontend..."

cd frontend

# Install Node.js dependencies
print_status "Installing Node.js dependencies..."
npm install

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    print_status "Creating frontend .env file..."
    cat > .env << EOF
REACT_APP_API_URL=http://localhost:8000
REACT_APP_WS_URL=ws://localhost:8000/ws
EOF
    print_success "Frontend .env file created"
else
    print_status "Frontend .env file already exists"
fi

cd ..

# Setup Docker (optional)
if command -v docker &> /dev/null; then
    print_status "Docker found - setting up Docker configuration..."
    
    # Check if docker-compose is available
    if command -v docker-compose &> /dev/null; then
        print_success "Docker Compose found"
    else
        print_warning "Docker Compose not found - Docker setup skipped"
    fi
else
    print_warning "Docker not found - Docker setup skipped"
fi

# Create startup scripts
print_status "Creating startup scripts..."

# Backend startup script
cat > start-backend.sh << 'EOF'
#!/bin/bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
EOF

# Frontend startup script
cat > start-frontend.sh << 'EOF'
#!/bin/bash
cd frontend
npm start
EOF

# Full startup script
cat > start-all.sh << 'EOF'
#!/bin/bash
echo "Starting Ergonomic Posture Monitor..."

# Start backend in background
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 3

# Start frontend
cd ../frontend
npm start &
FRONTEND_PID=$!

echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo "Press Ctrl+C to stop all services"

# Wait for user interrupt
trap "echo 'Stopping services...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
EOF

# Make scripts executable
chmod +x start-backend.sh start-frontend.sh start-all.sh

print_success "Startup scripts created"

# Create stop script
cat > stop-all.sh << 'EOF'
#!/bin/bash
echo "Stopping Ergonomic Posture Monitor..."

# Kill processes on ports 8000 and 3000
pkill -f "uvicorn.*8000" || true
pkill -f "react-scripts.*3000" || true

echo "Services stopped"
EOF

chmod +x stop-all.sh

# Create development script
cat > dev.sh << 'EOF'
#!/bin/bash
echo "Starting development environment..."

# Check if tmux is available
if command -v tmux &> /dev/null; then
    # Use tmux for better terminal management
    tmux new-session -d -s ergonomic-monitor
    tmux split-window -h -t ergonomic-monitor
    
    # Start backend in left pane
    tmux send-keys -t ergonomic-monitor:0.0 "cd backend && source venv/bin/activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000" Enter
    
    # Start frontend in right pane
    tmux send-keys -t ergonomic-monitor:0.1 "cd frontend && npm start" Enter
    
    echo "Development environment started in tmux session 'ergonomic-monitor'"
    echo "Attach to session: tmux attach-session -t ergonomic-monitor"
    echo "Detach from session: Ctrl+B, then D"
else
    # Fallback to background processes
    ./start-all.sh
fi
EOF

chmod +x dev.sh

# Create test script
cat > test.sh << 'EOF'
#!/bin/bash
echo "Running tests..."

# Backend tests
echo "Running backend tests..."
cd backend
source venv/bin/activate
python -m pytest -v || echo "Backend tests failed or not configured"

# Frontend tests
echo "Running frontend tests..."
cd ../frontend
npm test -- --watchAll=false || echo "Frontend tests failed or not configured"

echo "Tests completed"
EOF

chmod +x test.sh

# Create cleanup script
cat > cleanup.sh << 'EOF'
#!/bin/bash
echo "Cleaning up development environment..."

# Stop all services
./stop-all.sh

# Remove node_modules (optional)
read -p "Remove node_modules? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Removing node_modules..."
    rm -rf frontend/node_modules
fi

# Remove virtual environment (optional)
read -p "Remove virtual environment? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Removing virtual environment..."
    rm -rf backend/venv
fi

echo "Cleanup completed"
EOF

chmod +x cleanup.sh

# Print completion message
echo ""
print_success "Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Start backend: ./start-backend.sh"
echo "2. Start frontend: ./start-frontend.sh"
echo "3. Start both: ./start-all.sh"
echo "4. Development mode: ./dev.sh"
echo "5. Run tests: ./test.sh"
echo ""
echo "🌐 Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "📚 Documentation:"
echo "   User Guide: docs/USER_GUIDE.md"
echo "   API Docs: docs/API.md"
echo "   Development: docs/DEVELOPMENT.md"
echo ""
print_success "Happy coding! 🎉"
