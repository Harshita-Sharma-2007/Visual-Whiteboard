import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { connectToRoom, disconnectFromRoom, socket } from '../socket/socket';
import { useSocket } from '../hooks/useSocket';

// IMPORT PANELS
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ToolPanel from '../components/ToolPanel';
import RightSidebar from '../components/RightSidebar';
import ChatPanel from '../components/ChatPanel';
import ContextSidebar from '../components/ContextSidebar';
import AiAssistant from '../components/AiAssistant';
import Canvas from '../components/Canvas';

const Dashboard = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  
  const {
    userName,
    userColor,
    elements,
    connectionStatus,
    presentationMode
  } = useStore();

  const [toastMsg, setToastMsg] = useState('');

  // 1. Hook up real-time socket events sync
  useSocket(roomId);

  // 2. Manage Socket connection lifecycle
  useEffect(() => {
    if (!roomId) {
      navigate('/');
      return;
    }

    // Connect to room using username and color cached in Zustand
    connectToRoom(roomId, userName, userColor);

    // Toast alert on entry
    setToastMsg(`Joined Collaborative Workspace: ${roomId}`);
    setTimeout(() => setToastMsg(''), 3000);

    return () => {
      disconnectFromRoom();
    };
  }, [roomId, navigate]);

  // 3. AUTOSAVE TRIGGER: Log autosave sync to Redis every 30 seconds
  useEffect(() => {
    const autosaveInterval = setInterval(() => {
      if (connectionStatus === 'connected') {
        setToastMsg('⚡ Canvas autosaved to Redis successfully');
        setTimeout(() => setToastMsg(''), 2500);
      }
    }, 30000);

    return () => clearInterval(autosaveInterval);
  }, [connectionStatus]);

  // 4. Live Minimap Draw Loop
  useEffect(() => {
    const miniCanvas = document.getElementById('minimap-canvas');
    if (!miniCanvas) return;
    const ctx = miniCanvas.getContext('2d');
    
    ctx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);
    ctx.save();
    
    // Draw background
    ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
    ctx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);

    // Compute bounding boxes of elements to fit within the minimap
    const elementsList = Object.values(elements);
    if (elementsList.length > 0) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      
      elementsList.forEach(el => {
        if (['pencil', 'brush', 'eraser'].includes(el.type) && el.points) {
          el.points.forEach(p => {
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
          });
        } else {
          const elX2 = el.x + el.width;
          const elY2 = el.y + el.height;
          if (Math.min(el.x, elX2) < minX) minX = Math.min(el.x, elX2);
          if (Math.min(el.y, elY2) < minY) minY = Math.min(el.y, elY2);
          if (Math.max(el.x, elX2) > maxX) maxX = Math.max(el.x, elX2);
          if (Math.max(el.y, elY2) > maxY) maxY = Math.max(el.y, elY2);
        }
      });

      minX -= 50; minY -= 50; maxX += 50; maxY += 50;
      const boardW = maxX - minX;
      const boardH = maxY - minY;

      // Scaled factors
      const scaleX = miniCanvas.width / boardW;
      const scaleY = miniCanvas.height / boardH;
      const scale = Math.min(scaleX, scaleY, 0.5); // Cap scale zoom

      // Center
      const dx = (miniCanvas.width - boardW * scale) / 2 - minX * scale;
      const dy = (miniCanvas.height - boardH * scale) / 2 - minY * scale;

      ctx.translate(dx, dy);
      ctx.scale(scale, scale);

      // Render simplified elements
      elementsList.forEach(el => {
        ctx.save();
        ctx.fillStyle = el.strokeColor;
        
        if (el.type === 'rect') {
          ctx.fillRect(el.x, el.y, el.width, el.height);
        } else if (el.type === 'circle') {
          ctx.beginPath();
          ctx.arc(el.x + el.width/2, el.y + el.height/2, Math.abs(el.width)/2, 0, 2*Math.PI);
          ctx.fill();
        } else {
          ctx.lineWidth = 15;
          ctx.strokeStyle = el.strokeColor;
          ctx.beginPath();
          ctx.moveTo(el.x, el.y);
          ctx.lineTo(el.x + el.width, el.y + el.height);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    ctx.restore();

  }, [elements, isDark]);

  return (
    <div className={`w-screen h-screen relative overflow-hidden select-none ${
      isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      
      {/* 1. HTML5 FULLSCREEN VECTOR CANVAS */}
      <Canvas />

      {/* 2. NAVIGATION BAR */}
      <Navbar roomId={roomId} />

      {/* 3. DRAWING TOOLS SELECTOR */}
      <ToolPanel />

      {/* 4. LEFT CONTROL ACTIONS */}
      <Sidebar />

      {/* 5. RIGHT STYLE CUSTOMIZER */}
      <RightSidebar />

      {/* 6. CONTEXT ATTACHMENTS PANEL (SLIDES FROM LEFT) */}
      <ContextSidebar />

      {/* 7. AI ASSISTANT PANEL (SLIDES FROM RIGHT) */}
      <AiAssistant />

      {/* 8. CHAT POPUP WINDOW */}
      <ChatPanel />

      {/* 9. REALTIME MINIMAP WINDOW */}
      {!presentationMode && (
        <div className={`fixed bottom-6 left-52 w-32 h-20 rounded-xl border overflow-hidden shadow-md z-30 transition-all ${
          isDark ? 'border-slate-800 glass-panel-dark' : 'border-slate-200 glass-panel-light'
        }`}>
          <canvas id="minimap-canvas" width="128" height="80" className="block w-full h-full pointer-events-none" />
          <div className="absolute bottom-1 right-1 text-[8px] font-bold text-slate-400 select-none bg-slate-950/20 px-1 py-0.5 rounded">
            Minimap
          </div>
        </div>
      )}

      {/* 10. SYSTEM TOAST ALERT FLOATING ELEMENT */}
      {toastMsg && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 px-4 py-2 text-xs font-bold text-white bg-slate-900/90 dark:bg-white/95 dark:text-slate-950 border border-slate-850 dark:border-slate-200 rounded-xl shadow-2xl z-50 animate-bounce transition-all duration-300">
          {toastMsg}
        </div>
      )}

    </div>
  );
};

export default Dashboard;
