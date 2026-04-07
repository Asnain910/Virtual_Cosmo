# Virtual Cosmos - Proximity-Based Virtual environment

A real-time 2D virtual space where users move as avatars and automatically connect via chat when in close proximity.

## Web Application Overview
- **Core Technology**: React (Vite) + PixiJS (Canvas Rendering) + TailwindCSS
- **Real-time Engine**: Socket.IO
- **Backend Architecture**: Node.js (Express)
- **Design Aesthetic**: Premium glassmorphism, dark mode, and smooth micro-animations.

## 🚀 Key Features
- **Fluid Movement**: Use **WASD** or **Arrow Keys** to navigate the cosmos smoothly.
- **Dynamic Proximity**: Automatic chat room entry when users are within 150px of each other.
- **Multiplayer Sync**: Real-time position updates and connection status for all users.
- **Micro-Room Chat**: Dedicated chat panels that appear when connections are established.

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v18+)
- npm

### 1. Clone & Install
```bash
# Install Backend dependencies
cd backend
npm install

# Install Frontend dependencies
cd ../frontend
npm install
```

### 2. Run the Application
Start the backend first:
```bash
# In /backend
node index.js
```

Then start the frontend:
```bash
# In /frontend
npm run dev
```

The application will be available at `http://localhost:5173` (or the next available port).

## 🚢 Submission Details
- **Movement**: WASD / Arrows
- **Logic**: Server-side distance calculation for proximity rooms.
- **Rendering**: PixiJS for high-performance canvas interaction.
