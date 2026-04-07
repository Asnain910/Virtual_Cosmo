import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Users, MessageCircle } from 'lucide-react';

const ChatPanel = ({ socket, connectedUsers, otherUsers }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const chatRef = useRef(null);

  useEffect(() => {
    socket.on('receive_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => socket.off('receive_message');
  }, [socket]);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim() || connectedUsers.length === 0) return;

    // Send to all active proximity rooms
    connectedUsers.forEach(conn => {
      socket.emit('send_message', {
        roomId: conn.roomId,
        message: input
      });
    });

    setInput('');
  };

  if (connectedUsers.length === 0) {
    return (
      <div className="absolute top-4 transition-all right-4 glass-panel p-4 flex items-center space-x-3 text-slate-300">
        <Users size={20} className="text-slate-500 animate-pulse" />
        <span className="text-sm font-medium">Move closer to others to chat 🚀</span>
      </div>
    );
  }

  return (
    <div className="absolute top-4 right-4 w-80 h-[500px] max-h-[80vh] glass-panel flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
      <div className="bg-slate-800/80 p-4 flex items-center justify-between border-b border-slate-700/50">
        <div className="flex items-center space-x-2">
          <div className="bg-emerald-500/20 p-1.5 rounded-lg">
             <MessageCircle size={18} className="text-emerald-400" />
          </div>
          <h2 className="font-semibold text-slate-100 uppercase tracking-wider text-xs">Chatting with {connectedUsers.length} users</h2>
        </div>
        <div className="text-[10px] bg-slate-700 px-2 py-0.5 rounded-full text-slate-400">ACTIVE</div>
      </div>

      <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-2">
            <MessageCircle size={32} />
            <p className="text-xs">Connection established. Say hello!</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex flex-col ${msg.senderId === socket.id ? 'items-end' : 'items-start'}`}>
            <span className="text-[10px] text-slate-500 mb-1">
              {otherUsers[msg.senderId]?.name || 'Me'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
              msg.senderId === socket.id 
                ? 'bg-sky-600/90 text-white rounded-tr-none' 
                : 'bg-slate-700/80 text-slate-100 rounded-tl-none'
            }`}>
              {msg.message}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="p-4 bg-slate-800/40 border-t border-slate-700/50">
        <div className="flex items-center space-x-2">
          <input
            type="text"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500 text-slate-100 placeholder:text-slate-600"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button 
            type="submit"
            className="p-2 bg-sky-500/90 hover:bg-sky-400 text-white rounded-xl transition-all shadow-lg shadow-sky-500/20 active:scale-95 disabled:opacity-50 disabled:grayscale"
            disabled={!input.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
