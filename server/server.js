const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const { initRedis } = require('./config/redis');
const { configureSockets } = require('./config/socket');
const roomRoutes = require('./routes/roomRoutes');
const errorHandler = require('./middleware/errorHandler');

// Load configurations
dotenv.config();

const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());

// REST Routes
app.use('/api/rooms', roomRoutes);

// Status route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// Error handling
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Initialize Redis, then start Server
const startServer = async () => {
  try {
    await initRedis();
    configureSockets(server);

    server.listen(PORT, () => {
      console.log(`🌐 Collaboration server listening on port: ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to launch whiteboard server:', error);
    process.exit(1);
  }
};

startServer();
