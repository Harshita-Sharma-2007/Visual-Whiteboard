import { io } from 'socket.io-client';
import { useStore } from '../store/useStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  timeout: 20000
});

// Configure base status updates in Zustand
socket.on('connect', () => {
  console.log('⚡ Socket connected to backend');
  useStore.getState().setConnectionStatus('connected');
});

socket.on('disconnect', (reason) => {
  console.warn(`⚠️ Socket disconnected: ${reason}`);
  useStore.getState().setConnectionStatus('disconnected');
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
  useStore.getState().setConnectionStatus('disconnected');
});

socket.on('reconnecting', (attempt) => {
  console.log(`🔌 Reconnecting to room server... Attempt ${attempt}`);
  useStore.getState().setConnectionStatus('connecting');
});

export const connectToRoom = (roomId, userName, color) => {
  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('join-room', { roomId, userName, color });
};

export const disconnectFromRoom = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};
