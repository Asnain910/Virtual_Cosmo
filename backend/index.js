const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
app.use(cors());
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/cosmos';

// Optional: DB Connection if URI provided
if (process.env.MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));
}

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Radius for proximity interaction (in distance units)
const PROXIMITY_RADIUS = 150;

// Store users: { socketId: { id, name, avatar, x, y, connections: Set(socketId) } }
const users = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('join', (userData) => {
    const newUser = {
      id: socket.id,
      name: userData.name || `User_${socket.id.substring(0, 4)}`,
      avatar: userData.avatar || '#3b82f6', // Default blue
      x: userData.x || Math.random() * 800,
      y: userData.y || Math.random() * 600,
      connections: new Set()
    };
    users.set(socket.id, newUser);

    // Initial sync
    socket.emit('init_sync', Array.from(users.values()));
    socket.broadcast.emit('user_joined', newUser);
  });

  socket.on('move', (pos) => {
    const user = users.get(socket.id);
    if (!user) return;

    user.x = pos.x;
    user.y = pos.y;

    // Broadcast movement to others
    socket.broadcast.emit('user_moved', { id: socket.id, x: user.x, y: user.y });

    // Check proximity with every other user
    users.forEach((otherUser, otherId) => {
      if (otherId === socket.id) return;

      const dx = user.x - otherUser.x;
      const dy = user.y - otherUser.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      const isAlreadyConnected = user.connections.has(otherId);

      if (distance < PROXIMITY_RADIUS && !isAlreadyConnected) {
        // Connect them
        user.connections.add(otherId);
        otherUser.connections.add(socket.id);

        const roomId = [socket.id, otherId].sort().join('_');
        socket.join(roomId);
        io.to(otherId).socketsJoin(roomId);

        socket.emit('proximity_connect', { otherId, roomId });
        io.to(otherId).emit('proximity_connect', { otherId: socket.id, roomId });
        
        console.log(`Proximity connect: ${socket.id} <-> ${otherId}`);
      } else if (distance >= PROXIMITY_RADIUS && isAlreadyConnected) {
        // Disconnect them
        user.connections.delete(otherId);
        otherUser.connections.delete(socket.id);

        socket.emit('proximity_disconnect', { otherId });
        io.to(otherId).emit('proximity_disconnect', { otherId: socket.id });

        console.log(`Proximity disconnect: ${socket.id} -/- ${otherId}`);
      }
    });
  });

  socket.on('send_message', ({ roomId, message }) => {
    io.to(roomId).emit('receive_message', {
      senderId: socket.id,
      message,
      timestamp: new Date().toISOString()
    });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    const user = users.get(socket.id);
    if (user) {
      // Clean up connections records in other users
      user.connections.forEach(otherId => {
        const otherUser = users.get(otherId);
        if (otherUser) {
          otherUser.connections.delete(socket.id);
          io.to(otherId).emit('proximity_disconnect', { otherId: socket.id });
        }
      });
      users.delete(socket.id);
      io.emit('user_left', socket.id);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
