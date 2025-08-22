# Development Guide - Ergonomic Posture Monitor

## Ikhtisar

Panduan ini ditujukan untuk pengembang yang ingin berkontribusi atau mengembangkan aplikasi Ergonomic Posture Monitor.

## Arsitektur Sistem

```
┌─────────────────┐    WebSocket    ┌─────────────────┐
│   Frontend      │ ◄─────────────► │    Backend      │
│   (React)       │                 │   (FastAPI)     │
└─────────────────┘                 └─────────────────┘
         │                                   │
         │                                   │
         ▼                                   ▼
┌─────────────────┐                 ┌─────────────────┐
│   Browser       │                 │   MediaPipe     │
│   Camera API    │                 │   Pose Model    │
└─────────────────┘                 └─────────────────┘
```

## Teknologi yang Digunakan

### Backend
- **FastAPI**: Web framework untuk API
- **MediaPipe**: AI pose detection
- **OpenCV**: Computer vision
- **WebSocket**: Real-time communication
- **Pydantic**: Data validation
- **Uvicorn**: ASGI server

### Frontend
- **React**: UI framework
- **WebSocket**: Real-time communication
- **Canvas API**: Video processing
- **MediaDevices API**: Camera access
- **LocalStorage**: Data persistence

## Setup Development Environment

### Prerequisites

- Python 3.9+
- Node.js 16+
- Git
- Camera/webcam

### Backend Setup

1. **Clone Repository**
   ```bash
   git clone https://github.com/rakadwiananta/Ergonomics.git
   cd ergonomic-monitoring
   ```

2. **Setup Virtual Environment**
   ```bash
   cd backend
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # Linux/Mac
   source venv/bin/activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment Variables**
   ```bash
   cp env.example .env
   # Edit .env sesuai kebutuhan
   ```

5. **Run Development Server**
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Environment Variables**
   ```bash
   # Create .env file
   echo "REACT_APP_API_URL=http://localhost:8000" > .env
   echo "REACT_APP_WS_URL=ws://localhost:8000/ws" >> .env
   ```

3. **Run Development Server**
   ```bash
   npm start
   ```

## Struktur Kode

### Backend Structure

```
backend/
├── main.py                 # FastAPI app entry point
├── requirements.txt        # Python dependencies
├── env.example            # Environment variables template
├── utils/
│   ├── __init__.py
│   ├── posture_analyzer.py # MediaPipe pose analysis
│   └── websocket_manager.py # WebSocket connection management
├── models/
│   ├── __init__.py
│   └── posture_models.py   # Pydantic data models
└── data/                  # Session data storage
```

### Frontend Structure

```
frontend/
├── public/
│   ├── index.html
│   ├── favicon.ico
│   └── alert-sound.mp3
├── src/
│   ├── App.js             # Main React component
│   ├── App.css
│   ├── index.js
│   ├── index.css
│   ├── components/
│   │   ├── Dashboard.js   # Main dashboard
│   │   ├── Dashboard.css
│   │   ├── VideoStream.js # Camera component
│   │   ├── Analytics.js   # Statistics component
│   │   └── Settings.js    # Settings component
│   └── utils/
│       ├── websocket.js   # WebSocket utilities
│       └── helpers.js     # Helper functions
├── package.json
└── .env
```

## Development Workflow

### 1. Feature Development

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/new-feature
   ```

2. **Development**
   - Backend: Implement API endpoints
   - Frontend: Create React components
   - Test integration

3. **Testing**
   ```bash
   # Backend tests
   cd backend
   python -m pytest
   
   # Frontend tests
   cd frontend
   npm test
   ```

4. **Commit Changes**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

### 2. Code Quality

**Backend:**
- Use type hints
- Follow PEP 8 style guide
- Add docstrings
- Use Pydantic for validation

**Frontend:**
- Use functional components with hooks
- Follow ESLint rules
- Add PropTypes or TypeScript
- Use consistent naming conventions

### 3. Testing Strategy

**Unit Tests:**
- Backend: pytest for API endpoints
- Frontend: Jest for React components

**Integration Tests:**
- WebSocket communication
- API integration
- Camera functionality

**Manual Testing:**
- Cross-browser compatibility
- Mobile responsiveness
- Performance testing

## API Development

### Adding New Endpoints

1. **Define Model**
   ```python
   # models/posture_models.py
   class NewRequest(BaseModel):
       field1: str
       field2: int
   ```

2. **Create Endpoint**
   ```python
   # main.py
   @app.post("/new-endpoint")
   async def new_endpoint(request: NewRequest):
       # Implementation
       return {"status": "success"}
   ```

3. **Add Documentation**
   ```python
   @app.post("/new-endpoint", 
            summary="New endpoint description",
            response_model=ResponseModel)
   ```

### WebSocket Development

1. **Message Handler**
   ```python
   # utils/websocket_manager.py
   async def handle_new_message(websocket, data):
       # Process message
       await websocket_manager.send_personal_message(
           {"type": "response"}, websocket
       )
   ```

2. **Register Handler**
   ```python
   websocket_manager.register_message_handler(
       "new_message_type", handle_new_message
   )
   ```

## Frontend Development

### Adding New Components

1. **Create Component**
   ```jsx
   // src/components/NewComponent.js
   import React, { useState, useEffect } from 'react';
   
   const NewComponent = ({ prop1, prop2 }) => {
     const [state, setState] = useState(null);
     
     useEffect(() => {
       // Side effects
     }, []);
     
     return (
       <div className="new-component">
         {/* JSX */}
       </div>
     );
   };
   
   export default NewComponent;
   ```

2. **Add Styles**
   ```css
   /* src/components/NewComponent.css */
   .new-component {
     /* Styles */
   }
   ```

3. **Import and Use**
   ```jsx
   // src/components/Dashboard.js
   import NewComponent from './NewComponent';
   
   // Use in component
   <NewComponent prop1={value1} prop2={value2} />
   ```

### WebSocket Integration

1. **Custom Hook**
   ```javascript
   // src/utils/websocket.js
   export const useCustomWebSocket = (url, options = {}) => {
     // Implementation
     return { isConnected, sendMessage, lastMessage };
   };
   ```

2. **Component Usage**
   ```jsx
   const { isConnected, sendMessage } = useCustomWebSocket(
     'ws://localhost:8000/ws'
   );
   ```

## Database Integration

### Current State
- Data stored in memory (sessions)
- Local file storage for session data
- No persistent database

### Future Database Options

**SQLite (Recommended for MVP):**
```python
# models/database.py
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./ergonomic_data.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()
```

**PostgreSQL (Production):**
```python
SQLALCHEMY_DATABASE_URL = "postgresql://user:password@localhost/ergonomic_db"
```

## Deployment

### Docker Deployment

1. **Build Images**
   ```bash
   docker build -f docker/Dockerfile.backend -t ergonomic-backend .
   docker build -f docker/Dockerfile.frontend -t ergonomic-frontend .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose -f docker/docker-compose.yml up -d
   ```

### Production Deployment

**Backend (FastAPI):**
- Use Gunicorn with Uvicorn workers
- Set up reverse proxy (Nginx)
- Configure SSL/TLS
- Set up monitoring

**Frontend (React):**
- Build production bundle
- Serve with Nginx
- Configure caching
- Set up CDN

## Performance Optimization

### Backend Optimization

1. **Async Processing**
   ```python
   @app.post("/analyze-posture")
   async def analyze_posture(request: PostureRequest):
       # Async processing
       result = await process_frame_async(request.image)
       return result
   ```

2. **Caching**
   ```python
   from functools import lru_cache
   
   @lru_cache(maxsize=128)
   def expensive_calculation(data):
       # Cached calculation
       pass
   ```

3. **Connection Pooling**
   ```python
   # For database connections
   from sqlalchemy.pool import QueuePool
   
   engine = create_engine(
       DATABASE_URL,
       poolclass=QueuePool,
       pool_size=10,
       max_overflow=20
   )
   ```

### Frontend Optimization

1. **Code Splitting**
   ```javascript
   // Lazy load components
   const Analytics = React.lazy(() => import('./Analytics'));
   
   function Dashboard() {
     return (
       <Suspense fallback={<div>Loading...</div>}>
         <Analytics />
       </Suspense>
     );
   }
   ```

2. **Memoization**
   ```javascript
   const MemoizedComponent = React.memo(ExpensiveComponent);
   
   const expensiveValue = useMemo(() => {
     return expensiveCalculation(props.data);
   }, [props.data]);
   ```

3. **WebSocket Optimization**
   ```javascript
   // Throttle WebSocket messages
   const throttledSend = useCallback(
     throttle(sendMessage, 100), // 100ms throttle
     [sendMessage]
   );
   ```

## Security Considerations

### Backend Security

1. **Input Validation**
   ```python
   from pydantic import validator
   
   class PostureRequest(BaseModel):
       image: str
       
       @validator('image')
       def validate_image(cls, v):
           if not v.startswith('data:image/'):
               raise ValueError('Invalid image format')
           return v
   ```

2. **Rate Limiting**
   ```python
   from slowapi import Limiter, _rate_limit_exceeded_handler
   from slowapi.util import get_remote_address
   
   limiter = Limiter(key_func=get_remote_address)
   app.state.limiter = limiter
   
   @app.post("/analyze-posture")
   @limiter.limit("10/minute")
   async def analyze_posture(request: Request, posture_request: PostureRequest):
       # Implementation
   ```

3. **CORS Configuration**
   ```python
   from fastapi.middleware.cors import CORSMiddleware
   
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["http://localhost:3000"],
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )
   ```

### Frontend Security

1. **Input Sanitization**
   ```javascript
   const sanitizeInput = (input) => {
     return input.replace(/[<>]/g, '');
   };
   ```

2. **Content Security Policy**
   ```html
   <!-- public/index.html -->
   <meta http-equiv="Content-Security-Policy" 
         content="default-src 'self'; script-src 'self' 'unsafe-inline';">
   ```

## Monitoring and Logging

### Backend Logging

```python
import logging
from fastapi import FastAPI

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f"Request: {request.method} {request.url}")
    response = await call_next(request)
    logger.info(f"Response: {response.status_code}")
    return response
```

### Frontend Logging

```javascript
// utils/logger.js
export const logger = {
  info: (message, data) => {
    console.log(`[INFO] ${message}`, data);
  },
  error: (message, error) => {
    console.error(`[ERROR] ${message}`, error);
  },
  warn: (message, data) => {
    console.warn(`[WARN] ${message}`, data);
  }
};
```

## Contributing Guidelines

### Code Style

**Backend (Python):**
- Follow PEP 8
- Use Black for formatting
- Use isort for imports
- Add type hints

**Frontend (JavaScript):**
- Use Prettier for formatting
- Follow ESLint rules
- Use consistent naming

### Git Workflow

1. **Branch Naming**
   - `feature/feature-name`
   - `bugfix/bug-description`
   - `hotfix/urgent-fix`

2. **Commit Messages**
   - `feat: add new feature`
   - `fix: resolve bug`
   - `docs: update documentation`
   - `style: format code`
   - `refactor: improve code structure`

3. **Pull Request**
   - Clear description
   - Link to issue
   - Add tests
   - Update documentation

## Resources

### Documentation
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [MediaPipe Documentation](https://mediapipe.dev/)
- [React Documentation](https://reactjs.org/docs/)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

### Tools
- [Postman](https://www.postman.com/) - API testing
- [WebSocket King](https://websocketking.com/) - WebSocket testing
- [Chrome DevTools](https://developers.google.com/web/tools/chrome-devtools) - Frontend debugging

### Community
- [FastAPI Discord](https://discord.gg/VQjKvN3QJB)
- [React Community](https://reactjs.org/community/support.html)
- [GitHub Issues](https://github.com/rakadwiananta/Ergonomics/issues)
