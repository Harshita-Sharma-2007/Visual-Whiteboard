import React from 'react';
import { FiRotateCcw, FiRotateCw, FiZoomIn, FiZoomOut, FiMaximize, FiTrash2, FiGrid, FiEye, FiUser } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { socket } from '../socket/socket';

const Sidebar = () => {
  const { isDark } = useTheme();
  
  const {
    zoom,
    setZoom,
    setPanOffset,
    gridEnabled,
    setGridEnabled,
    snapToGrid,
    setSnapToGrid,
    clearCanvas,
    undo,
    redo,
    undoStack,
    redoStack,
    presentationMode,
    setPresentationMode,
    userName,
    setUserName
  } = useStore();

  const handleZoomIn = () => setZoom(zoom * 1.1);
  const handleZoomOut = () => setZoom(zoom / 1.1);
  
  const handleResetView = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // Helper to emit structural changes to other clients during undo/redo reverts
  const emitUndoRedoSync = (type, data) => {
    if (type === 'add') {
      socket.emit('draw-element', data);
    } else if (type === 'update') {
      socket.emit('update-element', data);
    } else if (type === 'delete') {
      socket.emit('delete-elements', data); // array of ids
    } else if (type === 'clear') {
      socket.emit('clear-canvas');
    }
  };

  const handleUndo = () => {
    undo(emitUndoRedoSync);
  };

  const handleRedo = () => {
    redo(emitUndoRedoSync);
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear the entire whiteboard?')) {
      clearCanvas();
      socket.emit('clear-canvas');
    }
  };

  const handleChangeName = () => {
    const newName = window.prompt('Change your username:', userName);
    if (newName && newName.trim()) {
      setUserName(newName.trim());
      // Re-trigger presence registry update
      socket.emit('join-room', {
        roomId: window.location.pathname.split('/').pop(),
        userName: newName.trim(),
        color: useStore.getState().userColor
      });
    }
  };

  return (
    <div className={`fixed bottom-6 left-6 flex flex-col space-y-2 z-30 transition-all ${
      presentationMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
    }`}>
      
      {/* ZOOM & GRID SYSTEM CONTROLS CARD */}
      <div className={`p-2 rounded-2xl border flex flex-col space-y-1 shadow-lg ${
        isDark ? 'glass-panel-dark' : 'glass-panel-light'
      }`}>
        <button
          onClick={handleZoomIn}
          className="p-2.5 rounded-xl hover:bg-brand-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400"
          title="Zoom In (+10%)"
        >
          <FiZoomIn className="w-4 h-4" />
        </button>
        
        {/* Zoom Percent indicator */}
        <button
          onClick={handleResetView}
          className="py-1 text-[10px] font-bold text-center text-slate-500 hover:text-brand-500 select-none transition-colors"
          title="Reset Zoom & Pan"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          onClick={handleZoomOut}
          className="p-2.5 rounded-xl hover:bg-brand-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400"
          title="Zoom Out (-10%)"
        >
          <FiZoomOut className="w-4 h-4" />
        </button>

        <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />

        {/* Toggle Grid */}
        <button
          onClick={() => setGridEnabled(!gridEnabled)}
          className={`p-2.5 rounded-xl transition-colors duration-200 ${
            gridEnabled 
              ? 'bg-brand-500/10 text-brand-500 dark:text-brand-400' 
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Toggle Grid Lines"
        >
          <FiGrid className="w-4 h-4" />
        </button>

        {/* Snap to grid checkbox */}
        <button
          onClick={() => setSnapToGrid(!snapToGrid)}
          className={`p-1.5 text-[9px] font-semibold border rounded-lg transition-colors ${
            snapToGrid
              ? 'bg-brand-500 text-white border-brand-600'
              : 'border-slate-300 dark:border-slate-800 text-slate-400'
          }`}
          title="Toggle Grid Alignment Snapping"
        >
          Snap
        </button>
      </div>

      {/* REVERT & DELETE CONTROLS CARD */}
      <div className={`p-2 rounded-2xl border flex flex-col space-y-1 shadow-lg ${
        isDark ? 'glass-panel-dark' : 'glass-panel-light'
      }`}>
        <button
          onClick={handleUndo}
          disabled={undoStack.length === 0}
          className="p-2.5 rounded-xl hover:bg-brand-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500"
          title="Undo (Ctrl+Z)"
        >
          <FiRotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={handleRedo}
          disabled={redoStack.length === 0}
          className="p-2.5 rounded-xl hover:bg-brand-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500"
          title="Redo (Ctrl+Y)"
        >
          <FiRotateCw className="w-4 h-4" />
        </button>
        <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />
        <button
          onClick={handleClear}
          className="p-2.5 rounded-xl hover:bg-rose-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400"
          title="Wipe Whiteboard Canvas"
        >
          <FiTrash2 className="w-4 h-4" />
        </button>
      </div>

      {/* USER & SETTING CARD */}
      <div className={`p-2 rounded-2xl border flex flex-col space-y-1 shadow-lg ${
        isDark ? 'glass-panel-dark' : 'glass-panel-light'
      }`}>
        <button
          onClick={handleChangeName}
          className="p-2.5 rounded-xl hover:bg-brand-500 hover:text-white transition-colors duration-200 text-slate-500 dark:text-slate-400"
          title="Change Username"
        >
          <FiUser className="w-4 h-4" />
        </button>
        <button
          onClick={() => setPresentationMode(!presentationMode)}
          className={`p-2.5 rounded-xl transition-colors duration-200 ${
            presentationMode 
              ? 'bg-brand-500 text-white' 
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Toggle Fullscreen Presentation Mode"
        >
          <FiMaximize className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

export default Sidebar;
