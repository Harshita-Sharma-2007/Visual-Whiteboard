import React from 'react';
import { FiMousePointer, FiEdit2, FiDroplet, FiTrash2, FiSquare, FiCircle, FiCornerRightUp, FiType, FiMinus } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { socket } from '../socket/socket';

const ToolPanel = () => {
  const { isDark } = useTheme();
  
  const {
    activeTool,
    setActiveTool,
    selectedElementIds,
    deleteElements,
    presentationMode
  } = useStore();

  const tools = [
    { id: 'select', icon: <FiMousePointer />, label: 'Selection Tool (V)' },
    { id: 'pencil', icon: <FiEdit2 />, label: 'Pencil (P)' },
    { id: 'brush', icon: <FiDroplet />, label: 'Brush (B)' },
    { id: 'line', icon: <FiMinus />, label: 'Line (L)' },
    { id: 'arrow', icon: <FiCornerRightUp />, label: 'Arrow (A)' },
    { id: 'rect', icon: <FiSquare />, label: 'Rectangle (R)' },
    { id: 'circle', icon: <FiCircle />, label: 'Circle (O)' },
    { id: 'text', icon: <FiType />, label: 'Text Tool (T)' }
  ];

  const handleDeleteSelected = () => {
    if (selectedElementIds.length > 0) {
      deleteElements(selectedElementIds);
      socket.emit('delete-elements', selectedElementIds);
    }
  };

  return (
    <div className={`fixed top-24 left-1/2 -translate-x-1/2 flex items-center p-2 rounded-2xl border shadow-lg z-30 transition-all ${
      presentationMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
    } ${isDark ? 'glass-panel-dark' : 'glass-panel-light'}`}>
      
      {/* TOOL LIST */}
      <div className="flex items-center space-x-1">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`p-3 rounded-xl transition-all duration-200 ${
              activeTool === tool.id
                ? 'bg-brand-500 text-white shadow-md'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title={tool.label}
          >
            {tool.icon}
          </button>
        ))}

        {/* SEPARATOR */}
        <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

        {/* ERASER TOOL */}
        <button
          onClick={() => setActiveTool('eraser')}
          className={`p-3 rounded-xl transition-all duration-200 ${
            activeTool === 'eraser'
              ? 'bg-rose-500 text-white shadow-md'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Eraser (E)"
        >
          <span className="text-sm font-bold">🧹</span>
        </button>

        {/* DELETE SELECTION TOOL BUTTON */}
        <button
          onClick={handleDeleteSelected}
          disabled={selectedElementIds.length === 0}
          className={`p-3 rounded-xl transition-all duration-200 ${
            selectedElementIds.length > 0
              ? 'text-rose-500 hover:bg-rose-500/10 cursor-pointer'
              : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
          }`}
          title="Delete Selected Elements (Delete)"
        >
          <FiTrash2 />
        </button>
      </div>

    </div>
  );
};

export default ToolPanel;
