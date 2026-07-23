import React, { useState, useEffect, useRef } from 'react';
import { FiSend, FiMessageSquare, FiX, FiSmile } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { socket } from '../socket/socket';

const ChatPanel = () => {
  const { isDark } = useTheme();
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const {
    userName,
    userColor,
    messages,
    isChatOpen,
    toggleChat,
    typingUsers
  } = useStore();

  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatOpen]);

  // TYPING INDICATOR COORDINATOR
  const handleInputChange = (e) => {
    setText(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing-start');
    }

    // Debounce typing closure
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('typing-end');
    }, 2000);
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!text.trim()) return;

    const messageData = {
      id: `msg_${Date.now()}`,
      user: userName,
      color: userColor,
      text: text.trim()
    };

    // Emit to socket server (server will broadcast to room including sender)
    socket.emit('chat-message', messageData);
    
    // Reset inputs
    setText('');
    setIsTyping(false);
    socket.emit('typing-end');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const handleEmojiClick = (emoji) => {
    setText((prev) => prev + emoji);
  };

  if (!isChatOpen) return null;

  const typingArray = Object.values(typingUsers);

  return (
    <div className={`fixed bottom-6 right-6 w-80 h-96 rounded-2xl border shadow-xl z-40 flex flex-col overflow-hidden transition-all ${
      isDark ? 'glass-panel-dark text-white' : 'glass-panel-light text-slate-800'
    }`}>
      
      {/* CHAT HEADER */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FiMessageSquare className="text-brand-500" />
          <h3 className="font-bold font-outfit text-sm">Room Chat</h3>
        </div>
        <button
          onClick={toggleChat}
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-400 hover:text-rose-500 transition-colors"
        >
          <FiX className="w-4 h-4" />
        </button>
      </div>

      {/* MESSAGES LIST */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <span className="text-2xl mb-1">💬</span>
            <p className="text-xs text-slate-400 font-medium">No messages yet. Start collaborating!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            return (
              <div key={msg.id} className="flex flex-col space-y-0.5 max-w-[85%] self-start">
                <div className="flex items-baseline space-x-2">
                  <span className="text-[10px] font-bold" style={{ color: msg.color }}>{msg.user}</span>
                  <span className="text-[8px] text-slate-400 font-mono">{time}</span>
                </div>
                <div className={`p-2 rounded-xl text-xs leading-relaxed ${
                  isDark ? 'bg-slate-950 text-slate-200' : 'bg-slate-100 text-slate-700'
                }`}>
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* TYPING STATUS BAR */}
      {typingArray.length > 0 && (
        <div className="px-4 py-1 text-[9px] text-slate-400 font-medium bg-slate-100/50 dark:bg-slate-950/50 italic animate-pulse">
          {typingArray.join(', ')} {typingArray.length === 1 ? 'is' : 'are'} typing...
        </div>
      )}

      {/* EMOJI BAR */}
      <div className="px-3 py-1 flex items-center justify-between border-t border-slate-200 dark:border-slate-850 bg-slate-50/55 dark:bg-slate-950/20">
        <div className="flex space-x-2">
          {['👍', '❤️', '🔥', '😂', '😮', '🚀'].map(emoji => (
            <button
              key={emoji}
              onClick={() => handleEmojiClick(emoji)}
              className="text-xs hover:scale-125 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
        <FiSmile className="w-3.5 h-3.5 text-slate-400 cursor-pointer hover:text-brand-500" />
      </div>

      {/* INPUT FORM */}
      <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-850 flex space-x-2">
        <input
          type="text"
          placeholder="Send a chat message..."
          value={text}
          onChange={handleInputChange}
          className={`flex-1 px-3 py-2 text-xs font-semibold rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 border ${
            isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-slate-100 border-slate-250 text-slate-900'
          }`}
        />
        <button
          type="submit"
          className="p-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl shadow-lg hover:shadow-brand-500/20 transition-all active:scale-95 flex items-center justify-center"
        >
          <FiSend className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
};

export default ChatPanel;
