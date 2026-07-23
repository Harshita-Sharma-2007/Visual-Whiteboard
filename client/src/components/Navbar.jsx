import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShare2, FiHome, FiMessageSquare, FiPaperclip, FiCpu, FiSun, FiMoon, FiCheck, FiWifi, FiWifiOff } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { disconnectFromRoom } from '../socket/socket';

const Navbar = ({ roomId }) => {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  
  const {
    userName,
    connectionStatus,
    collaborators,
    isChatOpen,
    toggleChat,
    isAttachmentSidebarOpen,
    toggleAttachmentSidebar,
    isAiPanelOpen,
    toggleAiPanel
  } = useStore();

  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExit = () => {
    disconnectFromRoom();
    navigate('/');
  };

  // Convert collaborators object to array
  const activeCollabs = Object.values(collaborators);

  return (
    <nav className={`fixed top-4 left-4 right-4 h-16 px-4 flex items-center justify-between z-30 rounded-2xl border backdrop-blur-md shadow-lg transition-all ${
      isDark ? 'glass-panel-dark' : 'glass-panel-light'
    }`}>
      
      {/* BRAND LOGO */}
      <div className="flex items-center space-x-3">
        <button
          onClick={handleExit}
          className={`p-2 rounded-xl border hover:bg-rose-500 hover:text-white transition-colors duration-200 ${
            isDark ? 'border-slate-800 text-slate-400 bg-slate-950' : 'border-slate-200 text-slate-600 bg-slate-50'
          }`}
          title="Back to Landing Page"
        >
          <FiHome className="w-4 h-4" />
        </button>
        <div className="flex flex-col">
          <span className="text-sm font-extrabold font-outfit tracking-tight">Infinity Board</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono select-text">ID: {roomId}</span>
        </div>
      </div>

      {/* PRESENCE POOL & CONNECTION STATUS */}
      <div className="hidden md:flex items-center space-x-4">
        
        {/* Connection status badge */}
        <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
          connectionStatus === 'connected' 
            ? 'bg-emerald-500/15 text-emerald-500' 
            : connectionStatus === 'connecting'
            ? 'bg-amber-500/15 text-amber-500'
            : 'bg-rose-500/15 text-rose-500'
        }`}>
          {connectionStatus === 'connected' ? <FiWifi className="w-3.5 h-3.5" /> : <FiWifiOff className="w-3.5 h-3.5" />}
          <span className="capitalize">{connectionStatus}</span>
        </div>

        {/* User Avatars Pool */}
        <div className="flex items-center -space-x-2">
          {/* Main User Avatar */}
          <div 
            className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-xs font-bold text-white shadow-md relative group cursor-default"
            style={{ backgroundColor: useStore.getState().userColor }}
          >
            {userName.charAt(0).toUpperCase()}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 bg-slate-950 text-white text-[10px] py-1 px-2 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
              {userName} (You)
            </div>
          </div>

          {/* Collaborator Avatars */}
          {activeCollabs.slice(0, 3).map((collab) => (
            <div
              key={collab.socketId}
              className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-xs font-bold text-white shadow-md relative group cursor-default"
              style={{ backgroundColor: collab.color }}
            >
              {collab.userName.charAt(0).toUpperCase()}
              <div className="absolute top-10 left-1/2 -translate-x-1/2 bg-slate-950 text-white text-[10px] py-1 px-2 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                {collab.userName}
              </div>
            </div>
          ))}

          {/* Excess Collaborators Counter */}
          {activeCollabs.length > 3 && (
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-2 border-white dark:border-slate-900 flex items-center justify-center text-xs font-semibold shadow-md">
              +{activeCollabs.length - 3}
            </div>
          )}
        </div>
      </div>

      {/* CORE CONTROLS */}
      <div className="flex items-center space-x-2">
        {/* SHARE LINK */}
        <button
          onClick={handleShare}
          className={`flex items-center space-x-1 px-3 py-2 rounded-xl text-xs font-bold transition-all border duration-200 ${
            copied
              ? 'bg-emerald-500 text-white border-emerald-600'
              : isDark
              ? 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-300'
              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
          }`}
        >
          {copied ? <FiCheck className="w-3.5 h-3.5" /> : <FiShare2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
        </button>

        {/* ATTACHMENT SIDEBAR BUTTON */}
        <button
          onClick={toggleAttachmentSidebar}
          className={`p-2 rounded-xl border transition-colors duration-200 ${
            isAttachmentSidebarOpen
              ? 'bg-brand-500 text-white border-brand-600'
              : isDark
              ? 'border-slate-800 text-slate-400 bg-slate-950 hover:bg-slate-900'
              : 'border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100'
          }`}
          title="Toggle Context Sidebar"
        >
          <FiPaperclip className="w-4 h-4" />
        </button>

        {/* CHAT TOGGLE */}
        <button
          onClick={toggleChat}
          className={`p-2 rounded-xl border transition-colors duration-200 ${
            isChatOpen
              ? 'bg-brand-500 text-white border-brand-600'
              : isDark
              ? 'border-slate-800 text-slate-400 bg-slate-950 hover:bg-slate-900'
              : 'border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100'
          }`}
          title="Toggle Chat Room"
        >
          <FiMessageSquare className="w-4 h-4" />
        </button>

        {/* AI PANEL TOGGLE */}
        <button
          onClick={toggleAiPanel}
          className={`p-2 rounded-xl border transition-colors duration-200 ${
            isAiPanelOpen
              ? 'bg-brand-500 text-white border-brand-600'
              : isDark
              ? 'border-slate-800 text-slate-400 bg-slate-950 hover:bg-slate-900'
              : 'border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100'
          }`}
          title="AI Architecture Assistant"
        >
          <FiCpu className="w-4 h-4" />
        </button>

        {/* SEPARATOR */}
        <div className="w-[1px] h-6 bg-slate-250 dark:bg-slate-800 mx-1" />

        {/* THEME TOGGLE */}
        <button
          onClick={toggleTheme}
          className={`p-2 rounded-xl border transition-colors duration-200 ${
            isDark ? 'border-slate-800 text-amber-400 bg-slate-950' : 'border-slate-200 text-slate-600 bg-slate-50'
          }`}
          title="Switch Dark/Light Theme"
        >
          {isDark ? <FiSun className="w-4 h-4" /> : <FiMoon className="w-4 h-4" />}
        </button>
      </div>

    </nav>
  );
};

export default Navbar;
