import { useEffect } from 'react';
import { socket } from '../socket/socket';
import { useStore } from '../store/useStore';

export const useSocket = (roomId) => {
  const {
    addElement,
    updateElement,
    deleteElements,
    clearCanvas,
    addCollaborator,
    removeCollaborator,
    setCollaborators,
    updateCursor,
    setTypingUser,
    addMessage,
    addAttachment,
    deleteAttachment,
    renameAttachment,
    setElements,
    setMessages,
    setAttachments
  } = useStore();

  useEffect(() => {
    if (!roomId) return;

    // ROOM INITIALIZATION
    socket.on('room-init', ({ elements, users, messages, attachments }) => {
      setElements(elements || []);
      setCollaborators(users || []);
      setMessages(messages || []);
      setAttachments(attachments || []);
    });

    // COLLABORATORS presence
    socket.on('user-joined', (user) => {
      addCollaborator(user);
    });

    socket.on('user-left', (socketId) => {
      removeCollaborator(socketId);
    });

    // DRAWING ELEMENTS
    socket.on('element-drawn', (element) => {
      addElement(element, true);
    });

    socket.on('element-updated', (element) => {
      updateElement(element, true);
    });

    socket.on('elements-deleted', (elementIds) => {
      deleteElements(elementIds, true);
    });

    socket.on('canvas-cleared', () => {
      clearCanvas(true);
    });

    // CURSORS PRESENCE
    socket.on('cursor-moved', ({ socketId, cursor }) => {
      updateCursor(socketId, cursor);
    });

    // CHAT TYPING INDICATORS
    socket.on('user-typing', ({ socketId, userName, isTyping }) => {
      setTypingUser(socketId, userName, isTyping);
    });

    // CHAT MESSAGES
    socket.on('message-received', (message) => {
      addMessage(message);
    });

    // ATTACHMENTS
    socket.on('attachment-added', (attachment) => {
      addAttachment(attachment);
    });

    socket.on('attachment-deleted', (attachmentId) => {
      deleteAttachment(attachmentId);
    });

    socket.on('attachment-renamed', (updatedItem) => {
      renameAttachment(updatedItem.id, updatedItem.name);
    });

    // Cleanup listeners on unmount
    return () => {
      socket.off('room-init');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('element-drawn');
      socket.off('element-updated');
      socket.off('elements-deleted');
      socket.off('canvas-cleared');
      socket.off('cursor-moved');
      socket.off('user-typing');
      socket.off('message-received');
      socket.off('attachment-added');
      socket.off('attachment-deleted');
      socket.off('attachment-renamed');
    };
  }, [roomId]);
};
