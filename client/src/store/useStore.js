import { create } from 'zustand';

// Random color picker for collaborators
const randomColor = () => {
  const colors = [
    '#ec4899', '#f43f5e', '#e11d48', '#d946ef', '#a855f7',
    '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4',
    '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const useStore = create((set, get) => ({
  // USER PRESENCE
  userName: localStorage.getItem('board-user-name') || `User_${Math.floor(1000 + Math.random() * 9000)}`,
  userColor: randomColor(),
  connectionStatus: 'disconnected', // 'connected' | 'connecting' | 'disconnected'
  collaborators: {}, // socketId -> { socketId, userName, color }
  cursors: {}, // socketId -> { x, y }
  typingUsers: {}, // socketId -> userName
  
  // VIEWPORT
  panOffset: { x: 0, y: 0 },
  zoom: 1,
  gridEnabled: true,
  snapToGrid: false,
  canvasBg: '#ffffff',
  presentationMode: false,

  // TOOL SETTINGS
  activeTool: 'select', // select, pencil, brush, eraser, rect, circle, line, arrow, text
  strokeColor: '#3b66ff',
  fillColor: 'transparent',
  opacity: 1,
  strokeWidth: 3,

  // CANVAS ELEMENTS
  elements: {}, // id -> ElementObj
  selectedElementIds: [],
  
  // UNDO/REDO HISTORY STACKS
  undoStack: [],
  redoStack: [],

  // CONTEXT LAYERS (ATTACHMENTS)
  attachments: [],
  isAttachmentSidebarOpen: false,

  // CHAT LAYER
  messages: [],
  isChatOpen: false,

  // AI ASSISTANT LAYERS
  isAiPanelOpen: false,
  aiSuggestions: [
    { id: '1', title: 'Security Best Practice', content: 'Authentication module missing. Consider introducing an OAuth2 or JWT boundary before elements routing.', type: 'security' },
    { id: '2', title: 'Scalability Suggestion', content: 'Redis cache is recommended for scaling room states across distributed servers.', type: 'scale' },
    { id: '3', title: 'Architecture Standard', content: 'Use an API Gateway pattern to route drawing events vs chat attachments separately.', type: 'architecture' },
    { id: '4', title: 'Design Review', content: 'This diagram violates Single Responsibility Principle. Separating presentation layers from core whiteboard state logic is advised.', type: 'design' }
  ],

  // --- SETTERS & MUTATORS ---

  setUserName: (name) => {
    localStorage.setItem('board-user-name', name);
    set({ userName: name });
  },
  
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  
  setCollaborators: (users) => {
    const collabs = {};
    users.forEach(u => {
      collabs[u.socketId] = u;
    });
    set({ collaborators: collabs });
  },

  addCollaborator: (user) => set((state) => ({
    collaborators: { ...state.collaborators, [user.socketId]: user }
  })),

  removeCollaborator: (socketId) => set((state) => {
    const nextCollabs = { ...state.collaborators };
    delete nextCollabs[socketId];
    
    const nextCursors = { ...state.cursors };
    delete nextCursors[socketId];
    
    const nextTyping = { ...state.typingUsers };
    delete nextTyping[socketId];

    return {
      collaborators: nextCollabs,
      cursors: nextCursors,
      typingUsers: nextTyping
    };
  }),

  updateCursor: (socketId, cursor) => set((state) => ({
    cursors: { ...state.cursors, [socketId]: cursor }
  })),

  removeCursor: (socketId) => set((state) => {
    const nextCursors = { ...state.cursors };
    delete nextCursors[socketId];
    return { cursors: nextCursors };
  }),

  setTypingUser: (socketId, userName, isTyping) => set((state) => {
    const nextTyping = { ...state.typingUsers };
    if (isTyping) {
      nextTyping[socketId] = userName;
    } else {
      delete nextTyping[socketId];
    }
    return { typingUsers: nextTyping };
  }),

  setPanOffset: (offset) => set({ panOffset: offset }),
  setZoom: (zoomVal) => set({ zoom: Math.max(0.1, Math.min(20, zoomVal)) }),
  setGridEnabled: (enabled) => set({ gridEnabled: enabled }),
  setSnapToGrid: (snap) => set({ snapToGrid: snap }),
  setCanvasBg: (bg) => set({ canvasBg: bg }),
  setPresentationMode: (mode) => set({ presentationMode: mode }),

  setActiveTool: (tool) => set({
    activeTool: tool,
    // Reset selection if changing to active drawing tools
    selectedElementIds: tool !== 'select' ? [] : get().selectedElementIds
  }),
  setStrokeColor: (color) => set({ strokeColor: color }),
  setFillColor: (color) => set({ fillColor: color }),
  setOpacity: (opacityVal) => set({ opacity: opacityVal }),
  setStrokeWidth: (width) => set({ strokeWidth: width }),

  setElements: (elementsList) => {
    const elMap = {};
    elementsList.forEach(e => {
      elMap[e.id] = e;
    });
    set({ elements: elMap });
  },

  // ELEMENTS MUTATION (WITH LOCAL HISTORY LOGGING)
  addElement: (element, isRemote = false) => set((state) => {
    const nextElements = { ...state.elements, [element.id]: element };
    
    // Save to undo stack if local action
    let nextUndo = state.undoStack;
    if (!isRemote) {
      nextUndo = [...state.undoStack, { action: 'add', elementId: element.id, element: null }];
    }
    
    return {
      elements: nextElements,
      undoStack: nextUndo,
      redoStack: !isRemote ? [] : state.redoStack // Clear redo stack on new local actions
    };
  }),

  updateElement: (element, isRemote = false) => set((state) => {
    const previous = state.elements[element.id];
    if (!previous) return {};

    const nextElements = { ...state.elements, [element.id]: element };
    
    let nextUndo = state.undoStack;
    if (!isRemote) {
      // Record previous state for undo revert action
      nextUndo = [...state.undoStack, { action: 'update', elementId: element.id, element: previous }];
    }

    return {
      elements: nextElements,
      undoStack: nextUndo,
      redoStack: !isRemote ? [] : state.redoStack
    };
  }),

  deleteElements: (elementIds, isRemote = false) => set((state) => {
    const nextElements = { ...state.elements };
    const deletedList = [];

    elementIds.forEach(id => {
      if (nextElements[id]) {
        deletedList.push(nextElements[id]);
        delete nextElements[id];
      }
    });

    let nextUndo = state.undoStack;
    if (!isRemote) {
      nextUndo = [...state.undoStack, { action: 'delete', elements: deletedList }];
    }

    // Clear selection if selected items are deleted
    const nextSelected = state.selectedElementIds.filter(id => !elementIds.includes(id));

    return {
      elements: nextElements,
      selectedElementIds: nextSelected,
      undoStack: nextUndo,
      redoStack: !isRemote ? [] : state.redoStack
    };
  }),

  clearCanvas: (isRemote = false) => set((state) => {
    const currentList = Object.values(state.elements);
    
    let nextUndo = state.undoStack;
    if (!isRemote && currentList.length > 0) {
      nextUndo = [...state.undoStack, { action: 'clear', elements: currentList }];
    }

    return {
      elements: {},
      selectedElementIds: [],
      undoStack: nextUndo,
      redoStack: !isRemote ? [] : state.redoStack
    };
  }),

  setSelectedElementIds: (ids) => set({ selectedElementIds: ids }),

  // UNDO & REDO LOGIC
  undo: (emitUpdate) => {
    const { undoStack, elements, redoStack } = get();
    if (undoStack.length === 0) return;

    const action = undoStack[undoStack.length - 1];
    const newUndoStack = undoStack.slice(0, -1);
    let nextElements = { ...elements };
    let newRedoAction = null;

    switch (action.action) {
      case 'add':
        // Undo add = delete
        newRedoAction = { action: 'add', elementId: action.elementId, element: elements[action.elementId] };
        delete nextElements[action.elementId];
        if (emitUpdate) emitUpdate('delete', [action.elementId]);
        break;

      case 'update':
        // Undo update = restore previous
        const current = elements[action.elementId];
        newRedoAction = { action: 'update', elementId: action.elementId, element: current };
        nextElements[action.elementId] = action.element;
        if (emitUpdate) emitUpdate('update', action.element);
        break;

      case 'delete':
        // Undo delete = restore deleted items
        action.elements.forEach(el => {
          nextElements[el.id] = el;
          if (emitUpdate) emitUpdate('add', el);
        });
        newRedoAction = { action: 'delete', elements: action.elements };
        break;

      case 'clear':
        // Undo clear = restore all elements
        action.elements.forEach(el => {
          nextElements[el.id] = el;
          if (emitUpdate) emitUpdate('add', el);
        });
        newRedoAction = { action: 'clear', elements: action.elements };
        break;
    }

    set({
      elements: nextElements,
      undoStack: newUndoStack,
      redoStack: [...redoStack, newRedoAction]
    });
  },

  redo: (emitUpdate) => {
    const { redoStack, elements, undoStack } = get();
    if (redoStack.length === 0) return;

    const action = redoStack[redoStack.length - 1];
    const newRedoStack = redoStack.slice(0, -1);
    let nextElements = { ...elements };
    let newUndoAction = null;

    switch (action.action) {
      case 'add':
        // Redo delete undo = add back
        nextElements[action.elementId] = action.element;
        newUndoAction = { action: 'add', elementId: action.elementId, element: null };
        if (emitUpdate) emitUpdate('add', action.element);
        break;

      case 'update':
        // Redo restore undo = apply update again
        const prev = elements[action.elementId];
        newUndoAction = { action: 'update', elementId: action.elementId, element: prev };
        nextElements[action.elementId] = action.element;
        if (emitUpdate) emitUpdate('update', action.element);
        break;

      case 'delete':
        // Redo restore delete undo = delete again
        const idsToDelete = action.elements.map(el => el.id);
        idsToDelete.forEach(id => delete nextElements[id]);
        newUndoAction = { action: 'delete', elements: action.elements };
        if (emitUpdate) emitUpdate('delete', idsToDelete);
        break;

      case 'clear':
        // Redo restore clear undo = clear again
        nextElements = {};
        newUndoAction = { action: 'clear', elements: action.elements };
        if (emitUpdate) emitUpdate('clear');
        break;
    }

    set({
      elements: nextElements,
      redoStack: newRedoStack,
      undoStack: [...undoStack, newUndoAction]
    });
  },

  // ATTACHMENTS
  setAttachments: (list) => set({ attachments: list }),
  addAttachment: (item) => set((state) => ({ attachments: [...state.attachments, item] })),
  deleteAttachment: (id) => set((state) => ({ attachments: state.attachments.filter(item => item.id !== id) })),
  renameAttachment: (id, name) => set((state) => ({
    attachments: state.attachments.map(item => item.id === id ? { ...item, name } : item)
  })),
  toggleAttachmentSidebar: () => set((state) => ({ isAttachmentSidebarOpen: !state.isAttachmentSidebarOpen })),

  // CHAT SYSTEM
  setMessages: (list) => set({ messages: list }),
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),

  // AI ASSISTANT PANELS
  toggleAiPanel: () => set((state) => ({ isAiPanelOpen: !state.isAiPanelOpen })),
  addAiSuggestion: (sug) => set((state) => ({ aiSuggestions: [sug, ...state.aiSuggestions] })),
  removeAiSuggestion: (id) => set((state) => ({ aiSuggestions: state.aiSuggestions.filter(sug => sug.id !== id) }))
}));
