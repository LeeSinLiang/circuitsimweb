# Running CircuitSim Web Application

## Prerequisites

- Java 17+ (conda environment `circuitsim-server` has Java 21)
- Node.js 18+ with npm

## Quick Start

### Terminal 1: Start Backend Server

```bash
cd /home/sllee/coding/cs2110/circuitsimserver

# Activate conda environment with Java 21
source ~/anaconda3/etc/profile.d/conda.sh
conda activate circuitsim-server

# Run the Spring Boot server
./gradlew :backend:bootRun
```

The backend will start on **http://localhost:8080**

WebSocket endpoint: **ws://localhost:8080/ws/simulation**

### Terminal 2: Start Frontend Dev Server

```bash
cd /home/sllee/coding/cs2110/circuitsimserver/frontend

# Install dependencies (first time only)
npm install

# Start Vite dev server
npm run dev
```

The frontend will start on **http://localhost:5173**

## Access the Application

Open your browser and navigate to:
**http://localhost:5173**

## Building for Production

### Build Backend JAR
```bash
source ~/anaconda3/etc/profile.d/conda.sh
conda activate circuitsim-server
./gradlew :backend:build

# JAR file will be at:
# backend/build/libs/backend-0.0.1-SNAPSHOT.jar
```

### Build Frontend Static Files
```bash
cd frontend
npm run build

# Static files will be in:
# frontend/dist/
```

### Run Production Backend
```bash
java -jar backend/build/libs/backend-0.0.1-SNAPSHOT.jar
```

## Testing the Application

1. **Connect to Server**: The frontend should auto-connect via WebSocket
2. **Load a Circuit**: Use the file upload to load a `.sim` file
3. **Interact with Circuit**:
   - Click on output pins to toggle values
   - Click and hold buttons to press them
   - Watch wires change color based on logic state:
     - Bright green = logic 1
     - Dark green = logic 0
     - Blue = high impedance (Z)
     - Red = short circuit
4. **Simulation Controls**:
   - Step: Advance one simulation step
   - Step All: Run to stable state
   - Reset: Reset all components
   - Clock: Start/stop automatic clock

## Troubleshooting

### Port Already in Use
If port 8080 or 5173 is already in use:

**Backend** - Change in `backend/src/main/resources/application.properties`:
```properties
server.port=8081
```

**Frontend** - Change in `frontend/vite.config.ts`:
```typescript
server: {
  port: 5174
}
```

### WebSocket Connection Issues
- Ensure backend is running before starting frontend
- Check browser console for connection errors
- Verify WebSocket URL in `frontend/src/api/websocket.ts`

### Java Version Issues
```bash
# Check Java version
java -version

# Should show Java 17 or higher
# If not, activate the conda environment:
source ~/anaconda3/etc/profile.d/conda.sh
conda activate circuitsim-server
```

## Development Commands

### Backend
```bash
./gradlew :backend:build          # Build
./gradlew :backend:bootRun        # Run
./gradlew :backend:test           # Test
./gradlew :backend:clean          # Clean
```

### Frontend
```bash
npm run dev                       # Dev server
npm run build                     # Production build
npm run preview                   # Preview production build
npm run lint                      # Lint code
```

## Architecture

```
┌─────────────────┐          WebSocket           ┌──────────────────┐
│                 │ ws://localhost:8080/ws/       │                  │
│  Frontend       │◄─────────────────────────────►│  Backend         │
│  (React + Vite) │      simulation               │  (Spring Boot)   │
│  Port 5173      │                               │  Port 8080       │
│                 │                               │                  │
└─────────────────┘                               └──────────────────┘
        │                                                  │
        │                                                  │
        ▼                                                  ▼
   Canvas Rendering                              CircuitSim Library
   Wire Colors                                   Circuit Simulation
   User Interaction                              State Management
```

## Next Steps

- Load a `.sim` file to test the circuit simulator
- Try interactive components (pins, buttons)
- Observe wire state colors during simulation
- Use simulation controls to step through circuit behavior
