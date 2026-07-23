const { Server } = require('socket.io');
const roomStore = require('../redis/roomStore');

const configureSockets = (server) => {
  const io = new Server(server, {
    cors: {
      origin: '*', // For development flexibility
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    let currentRoom = null;
    let currentUser = null;

    console.log(`🔌 Client connected: ${socket.id}`);

    // JOIN ROOM
    socket.on('join-room', async ({ roomId, userName, color }) => {
      currentRoom = roomId;
      currentUser = { socketId: socket.id, userName, color, cursor: null };

      socket.join(roomId);
      console.log(`👤 User ${userName} joined room: ${roomId}`);

      // Add user to the storage list
      await roomStore.addUser(roomId, socket.id, currentUser);

      // Load existing room state from Redis
      const [elements, users, messages, attachments] = await Promise.all([
        roomStore.getElements(roomId),
        roomStore.getUsers(roomId),
        roomStore.getMessages(roomId),
        roomStore.getAttachments(roomId)
      ]);

      // Emit room init packet to the joining user
      socket.emit('room-init', {
        elements,
        users,
        messages,
        attachments
      });

      // Broadcast join event to all other clients in the room
      socket.to(roomId).emit('user-joined', currentUser);
    });

    // DRAW ELEMENT
    socket.on('draw-element', async (element) => {
      if (!currentRoom) return;
      await roomStore.addElement(currentRoom, element);
      socket.to(currentRoom).emit('element-drawn', element);
    });

    // UPDATE ELEMENT (Resize, Drag, Rotate, etc.)
    socket.on('update-element', async (element) => {
      if (!currentRoom) return;
      await roomStore.updateElement(currentRoom, element);
      socket.to(currentRoom).emit('element-updated', element);
    });

    // DELETE ELEMENTS
    socket.on('delete-elements', async (elementIds) => {
      if (!currentRoom || !elementIds) return;
      await roomStore.deleteElements(currentRoom, elementIds);
      socket.to(currentRoom).emit('elements-deleted', elementIds);
    });

    // CLEAR CANVAS
    socket.on('clear-canvas', async () => {
      if (!currentRoom) return;
      await roomStore.clearRoom(currentRoom);
      socket.to(currentRoom).emit('canvas-cleared');
    });

    // CURSOR MOVEMENT (Throttled on client)
    socket.on('cursor-move', (cursorCoords) => {
      if (!currentRoom || !currentUser) return;
      currentUser.cursor = cursorCoords;
      // Broadcast cursor changes to other room members
      socket.to(currentRoom).emit('cursor-moved', {
        socketId: socket.id,
        cursor: cursorCoords
      });
    });

    // TYPING STATE FOR CHAT
    socket.on('typing-start', () => {
      if (!currentRoom || !currentUser) return;
      socket.to(currentRoom).emit('user-typing', {
        socketId: socket.id,
        userName: currentUser.userName,
        isTyping: true
      });
    });

    socket.on('typing-end', () => {
      if (!currentRoom) return;
      socket.to(currentRoom).emit('user-typing', {
        socketId: socket.id,
        isTyping: false
      });
    });

    // SEND CHAT MESSAGE
    socket.on('chat-message', async (messageData) => {
      if (!currentRoom) return;
      const completeMessage = {
        ...messageData,
        timestamp: new Date().toISOString()
      };
      await roomStore.addMessage(currentRoom, completeMessage);
      io.to(currentRoom).emit('message-received', completeMessage);
    });

    // ADD CONTEXT ATTACHMENT
    socket.on('attachment-add', async (attachment) => {
      if (!currentRoom) return;
      await roomStore.addAttachment(currentRoom, attachment);
      io.to(currentRoom).emit('attachment-added', attachment);
    });

    // DELETE CONTEXT ATTACHMENT
    socket.on('attachment-delete', async (attachmentId) => {
      if (!currentRoom) return;
      const success = await roomStore.deleteAttachment(currentRoom, attachmentId);
      if (success) {
        io.to(currentRoom).emit('attachment-deleted', attachmentId);
      }
    });

    // RENAME CONTEXT ATTACHMENT
    socket.on('attachment-rename', async ({ id, name }) => {
      if (!currentRoom) return;
      const updatedItem = await roomStore.renameAttachment(currentRoom, id, name);
      if (updatedItem) {
        io.to(currentRoom).emit('attachment-renamed', updatedItem);
      }
    });

    // RECONNECT HANDLING / SYNC STATE REQUEST
    socket.on('request-sync', async (clientLastElements) => {
      if (!currentRoom) return;
      const serverElements = await roomStore.getElements(currentRoom);
      // Sync client with server copy
      socket.emit('room-init', {
        elements: serverElements,
        users: await roomStore.getUsers(currentRoom),
        messages: await roomStore.getMessages(currentRoom),
        attachments: await roomStore.getAttachments(currentRoom)
      });
    });

    // DISCONNECT
    socket.on('disconnecting', async () => {
      if (currentRoom) {
        await roomStore.removeUser(currentRoom, socket.id);
        socket.to(currentRoom).emit('user-left', socket.id);
        console.log(`👤 User left: ${socket.id} from room ${currentRoom}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

module.exports = { configureSockets };
