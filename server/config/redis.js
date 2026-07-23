const redis = require('redis');
const dotenv = require('dotenv');

dotenv.config();

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';

let redisClient = null;
let useMemoryFallback = false;

// In-memory fallback database structure
const memoryDb = {
  elements: new Map(), // roomId -> Map(elementId -> elementObj)
  users: new Map(),    // roomId -> Map(socketId -> userObj)
  messages: new Map(), // roomId -> Array(messageObj)
  attachments: new Map() // roomId -> Array(attachmentObj)
};

const initRedis = async () => {
  if (process.env.NODE_ENV === 'test') {
    useMemoryFallback = true;
    console.log('🧪 Running in test environment. Using in-memory store.');
    return;
  }

  const url = REDIS_PASSWORD 
    ? `redis://:${REDIS_PASSWORD}@${REDIS_HOST}:${REDIS_PORT}`
    : `redis://${REDIS_HOST}:${REDIS_PORT}`;

  redisClient = redis.createClient({ url });

  redisClient.on('error', (err) => {
    console.warn('⚠️ Redis Client Error. Falling back to in-memory store.', err.message);
    useMemoryFallback = true;
  });

  redisClient.on('connect', () => {
    console.log('🔌 Connecting to Redis...');
  });

  redisClient.on('ready', () => {
    console.log('⚡ Redis is ready and connected!');
    useMemoryFallback = false;
  });

  try {
    await redisClient.connect();
  } catch (error) {
    console.warn('⚠️ Could not connect to Redis. Enabling in-memory fallback.', error.message);
    useMemoryFallback = true;
  }
};

const getClient = () => redisClient;
const isMemoryFallback = () => useMemoryFallback;

module.exports = {
  initRedis,
  getClient,
  isMemoryFallback,
  memoryDb
};
