import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlus, FiArrowRight, FiFeather, FiLayers, FiShield, FiCpu, FiMessageSquare } from 'react-icons/fi';
import confetti from 'canvas-confetti';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { userName, setUserName } = useStore();
  
  const [targetRoomId, setTargetRoomId] = useState('');
  const [tempName, setTempName] = useState(userName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const handleCreateRoom = async () => {
    if (!tempName.trim()) {
      setErrorMsg('Please enter a username first');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    setUserName(tempName);

    try {
      const response = await fetch('/api/rooms/create', { method: 'POST' });
      if (!response.ok) throw new Error('Failed to create room');
      const data = await response.json();
      
      triggerConfetti();
      setTimeout(() => {
        navigate(`/room/${data.roomId}`);
      }, 800);
    } catch (err) {
      console.error(err);
      // Local fallback in case server REST is down
      const fallbackRoomId = Math.random().toString(36).substring(2, 11);
      navigate(`/room/${fallbackRoomId}`);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!tempName.trim()) {
      setErrorMsg('Please enter a username first');
      return;
    }
    if (!targetRoomId.trim()) {
      setErrorMsg('Please enter a Room ID');
      return;
    }
    setErrorMsg('');
    setUserName(tempName);

    setLoading(true);
    // Directly navigate to room ID, useSocket hook will handle connecting or fallback
    navigate(`/room/${targetRoomId.trim()}`);
  };

  return (
    <div className={`min-h-screen relative flex flex-col items-center justify-center p-6 overflow-hidden ${
      isDark ? 'bg-slate-950 text-white grid-bg-dark' : 'bg-slate-50 text-slate-900 grid-bg-light'
    }`}>
      
      {/* Background Animated Blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-brand-500/20 dark:bg-brand-500/10 rounded-full blur-3xl pointer-events-none animate-float" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-purple-500/20 dark:bg-purple-500/10 rounded-full blur-3xl pointer-events-none animate-float" style={{ animationDelay: '2s' }} />

      <div className="max-w-6xl w-full z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Side: SaaS Brand Presentation */}
        <div className="lg:col-span-7 flex flex-col space-y-6 text-center lg:text-left">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase self-center lg:self-start bg-brand-100 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-900/50"
          >
            <span>✨ Introducing Infinity Board v1.0</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold font-outfit leading-tight tracking-tight"
          >
            Real-time <span className="bg-gradient-to-r from-brand-500 to-purple-500 bg-clip-text text-transparent">Collaborative</span> Workspace
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-base sm:text-lg text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed self-center lg:self-start"
          >
            A high-performance visual whiteboard platform. Build schemas, design interfaces, attach code logs, and solve architecture issues collaboratively.
          </motion.p>

          {/* Quick Info Grid */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="grid grid-cols-2 gap-4 mt-4 max-w-md mx-auto lg:mx-0"
          >
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                <FiFeather />
              </div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Vector Drawing</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-brand-500/10 text-brand-500">
                <FiCpu />
              </div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">AI Assistant</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500">
                <FiMessageSquare />
              </div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Realtime Chat</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-pink-500/10 text-pink-500">
                <FiLayers />
              </div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Attachment Sidebar</span>
            </div>
          </motion.div>
        </div>

        {/* Right Side: Join/Create Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-5 w-full max-w-md mx-auto"
        >
          <div className={`p-8 rounded-2xl border backdrop-blur-xl shadow-2xl flex flex-col space-y-6 ${
            isDark ? 'bg-slate-900/80 border-slate-800 shadow-glass-dark' : 'bg-white/80 border-slate-200 shadow-glass-light'
          }`}>
            <h2 className="text-2xl font-bold font-outfit">Get Started</h2>

            {/* ERROR MSG */}
            {errorMsg && (
              <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* USERNAME INPUT */}
            <div className="flex flex-col space-y-2">
              <label className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Your Nickname</label>
              <input
                type="text"
                placeholder="Enter name (e.g. Alice)"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all ${
                  isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-100 border-slate-200 text-slate-950'
                }`}
              />
            </div>

            {/* SEPARATOR */}
            <div className="h-[1px] bg-slate-200 dark:bg-slate-800" />

            {/* ACTION PANELS */}
            <div className="flex flex-col space-y-4">
              {/* CREATE ACTION */}
              <button
                onClick={handleCreateRoom}
                disabled={loading}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-semibold rounded-xl shadow-lg hover:shadow-brand-500/20 flex items-center justify-center space-x-2 transition-all duration-300 transform active:scale-95 disabled:opacity-55"
              >
                <FiPlus className="w-5 h-5" />
                <span>{loading ? 'Creating...' : 'Create Collaborative Board'}</span>
              </button>

              {/* JOIN FORM */}
              <form onSubmit={handleJoinRoom} className="flex flex-col space-y-2">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Enter Workspace Room ID"
                    value={targetRoomId}
                    onChange={(e) => setTargetRoomId(e.target.value)}
                    className={`w-full pl-4 pr-12 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all ${
                      isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-100 border-slate-200 text-slate-950'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="absolute right-2 top-2 p-1.5 bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-800 rounded-lg hover:bg-brand-500 hover:text-white dark:hover:bg-brand-500 dark:hover:text-white transition-colors"
                  >
                    <FiArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
            
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Free collaborative workspace. Share the generated link to design together in real-time.
            </p>
          </div>
        </motion.div>
        
      </div>
    </div>
  );
};

export default LandingPage;
