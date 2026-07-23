const { getClient, isMemoryFallback, memoryDb } = require('../config/redis');

// Helper to check room maps in memory database
const getOrCreateRoomMap = (roomMap, roomId) => {
  if (!roomMap.has(roomId)) {
    roomMap.set(roomId, new Map());
  }
  return roomMap.get(roomId);
};

const getOrCreateRoomArray = (roomMap, roomId) => {
  if (!roomMap.has(roomId)) {
    roomMap.set(roomId, []);
  }
  return roomMap.get(roomId);
};

// --- ELEMENT OPERATIONS ---

const addElement = async (roomId, element) => {
  if (isMemoryFallback()) {
    const roomElements = getOrCreateRoomMap(memoryDb.elements, roomId);
    roomElements.set(element.id, element);
    return element;
  }
  
  const client = getClient();
  const key = `room:${roomId}:elements`;
  await client.hSet(key, element.id, JSON.stringify(element));
  return element;
};

const updateElement = async (roomId, element) => {
  if (isMemoryFallback()) {
    const roomElements = getOrCreateRoomMap(memoryDb.elements, roomId);
    roomElements.set(element.id, element);
    return element;
  }

  const client = getClient();
  const key = `room:${roomId}:elements`;
  await client.hSet(key, element.id, JSON.stringify(element));
  return element;
};

const deleteElements = async (roomId, elementIds) => {
  if (isMemoryFallback()) {
    const roomElements = getOrCreateRoomMap(memoryDb.elements, roomId);
    elementIds.forEach(id => roomElements.delete(id));
    return true;
  }

  const client = getClient();
  const key = `room:${roomId}:elements`;
  if (elementIds.length > 0) {
    await client.hDel(key, elementIds);
  }
  return true;
};

const getElements = async (roomId) => {
  if (isMemoryFallback()) {
    const roomElements = getOrCreateRoomMap(memoryDb.elements, roomId);
    return Array.from(roomElements.values());
  }

  const client = getClient();
  const key = `room:${roomId}:elements`;
  const data = await client.hGetAll(key);
  if (!data) return [];
  return Object.values(data).map(val => JSON.parse(val));
};

const clearRoom = async (roomId) => {
  if (isMemoryFallback()) {
    memoryDb.elements.delete(roomId);
    return true;
  }

  const client = getClient();
  await client.del(`room:${roomId}:elements`);
  return true;
};

// --- USER PRESENCE OPERATIONS ---

const addUser = async (roomId, socketId, user) => {
  if (isMemoryFallback()) {
    const roomUsers = getOrCreateRoomMap(memoryDb.users, roomId);
    roomUsers.set(socketId, user);
    return user;
  }

  const client = getClient();
  const key = `room:${roomId}:users`;
  await client.hSet(key, socketId, JSON.stringify(user));
  return user;
};

const removeUser = async (roomId, socketId) => {
  if (isMemoryFallback()) {
    const roomUsers = getOrCreateRoomMap(memoryDb.users, roomId);
    roomUsers.delete(socketId);
    return true;
  }

  const client = getClient();
  const key = `room:${roomId}:users`;
  await client.hDel(key, socketId);
  return true;
};

const getUsers = async (roomId) => {
  if (isMemoryFallback()) {
    const roomUsers = getOrCreateRoomMap(memoryDb.users, roomId);
    return Array.from(roomUsers.values());
  }

  const client = getClient();
  const key = `room:${roomId}:users`;
  const data = await client.hGetAll(key);
  if (!data) return [];
  return Object.values(data).map(val => JSON.parse(val));
};

// --- CHAT SYSTEM OPERATIONS ---

const addMessage = async (roomId, message) => {
  if (isMemoryFallback()) {
    const roomMessages = getOrCreateRoomArray(memoryDb.messages, roomId);
    roomMessages.push(message);
    // Keep last 100 messages for optimization
    if (roomMessages.length > 100) {
      roomMessages.shift();
    }
    return message;
  }

  const client = getClient();
  const key = `room:${roomId}:messages`;
  await client.rPush(key, JSON.stringify(message));
  // Trim message list to save Redis storage
  await client.lTrim(key, -100, -1);
  return message;
};

const getMessages = async (roomId) => {
  if (isMemoryFallback()) {
    return getOrCreateRoomArray(memoryDb.messages, roomId);
  }

  const client = getClient();
  const key = `room:${roomId}:messages`;
  const data = await client.lRange(key, 0, -1);
  if (!data) return [];
  return data.map(val => JSON.parse(val));
};

// --- ATTACHMENTS (CONTEXT) OPERATIONS ---

const addAttachment = async (roomId, attachment) => {
  if (isMemoryFallback()) {
    const roomAttachments = getOrCreateRoomArray(memoryDb.attachments, roomId);
    roomAttachments.push(attachment);
    return attachment;
  }

  const client = getClient();
  const key = `room:${roomId}:attachments`;
  await client.hSet(key, attachment.id, JSON.stringify(attachment));
  return attachment;
};

const deleteAttachment = async (roomId, attachmentId) => {
  if (isMemoryFallback()) {
    const roomAttachments = getOrCreateRoomArray(memoryDb.attachments, roomId);
    const index = roomAttachments.findIndex(item => item.id === attachmentId);
    if (index !== -1) {
      roomAttachments.splice(index, 1);
      return true;
    }
    return false;
  }

  const client = getClient();
  const key = `room:${roomId}:attachments`;
  const deleted = await client.hDel(key, attachmentId);
  return deleted > 0;
};

const renameAttachment = async (roomId, attachmentId, newName) => {
  if (isMemoryFallback()) {
    const roomAttachments = getOrCreateRoomArray(memoryDb.attachments, roomId);
    const item = roomAttachments.find(item => item.id === attachmentId);
    if (item) {
      item.name = newName;
      return item;
    }
    return null;
  }

  const client = getClient();
  const key = `room:${roomId}:attachments`;
  const itemStr = await client.hGet(key, attachmentId);
  if (!itemStr) return null;
  const item = JSON.parse(itemStr);
  item.name = newName;
  await client.hSet(key, attachmentId, JSON.stringify(item));
  return item;
};

const getAttachments = async (roomId) => {
  if (isMemoryFallback()) {
    return getOrCreateRoomArray(memoryDb.attachments, roomId);
  }

  const client = getClient();
  const key = `room:${roomId}:attachments`;
  const data = await client.hGetAll(key);
  if (!data) return [];
  return Object.values(data).map(val => JSON.parse(val));
};

module.exports = {
  addElement,
  updateElement,
  deleteElements,
  getElements,
  clearRoom,
  addUser,
  removeUser,
  getUsers,
  addMessage,
  getMessages,
  addAttachment,
  deleteAttachment,
  renameAttachment,
  getAttachments
};
