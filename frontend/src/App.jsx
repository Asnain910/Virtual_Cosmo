import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import CosmosView from './components/CosmosView';
import ChatPanel from './components/ChatPanel';
import UserList from './components/UserList';
import { Rocket, Zap, Users, ShieldCheck } from 'lucide-react';

const SOCKET_URL = 'http://localhost:5000';

const App = () => {
  const [socket, setSocket] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [otherUsers, setOtherUsers] = useState({});
  const [activeConnections, setActiveConnections] = useState([]);
  const [isJoined, setIsJoined] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on('init_sync', (users) => {
      const usersMap = {};
      users.forEach(u => {
        if (u.id !== newSocket.id) usersMap[u.id] = u;
      });
      setOtherUsers(usersMap);
    });

    newSocket.on('user_joined', (user) => {
      setOtherUsers(prev => ({ ...prev, [user.id]: user }));
    });

    newSocket.on('user_moved', ({ id, x, y }) => {
      setOtherUsers(prev => ({
        ...prev,
        [id]: { ...prev[id], x, y }
      }));
    });

    newSocket.on('user_left', (id) => {
      setOtherUsers(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setActiveConnections(prev => prev.filter(c => c.otherId !== id));
    });

    newSocket.on('proximity_connect', ({ otherId, roomId }) => {
      setActiveConnections(prev => {
        if (prev.some(c => c.otherId === otherId)) return prev;
        return [...prev, { otherId, roomId }];
      });
    });

    newSocket.on('proximity_disconnect', ({ otherId }) => {
      setActiveConnections(prev => prev.filter(c => c.otherId !== otherId));
    });

    return () => newSocket.close();
  }, []);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const userData = {
      name,
      x: Math.random() * (2000 - 100) + 500, // Spawn more center in 3000px world
      y: Math.random() * (2000 - 100) + 500,
      avatar: `hsl(${Math.floor(Math.random() * 360)}, 70%, 60%)`
    };

    socket.emit('join', userData);
    setCurrentUser({ ...userData, id: socket.id });
    setIsJoined(true);
  };

  if (!isJoined) {
    return (
      <div className="flex items-center justify-center min-h-screen w-full bg-slate-950 text-slate-100 p-6">
        <div className="absolute inset-0 overflow-hidden opacity-30 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/30 rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/30 rounded-full blur-[120px]" />
        </div>

        <div className="glass-panel max-w-md w-full p-8 space-y-10 relative z-10 border-slate-700/30 shadow-2xl">
          <div className="text-center space-y-3">
            <div className="flex justify-center mb-4">
              <div className="bg-sky-500/20 p-4 rounded-3xl ring-1 ring-sky-500/40 animate-pulse">
                <Rocket size={48} className="text-sky-400" />
              </div>
            </div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent uppercase tracking-tighter italic">Virtual Cosmos</h1>
            <p className="text-slate-400 text-sm font-medium">Step into a proximity-driven 2D world.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="flex flex-col items-center bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 hover:bg-slate-800/60 transition-all cursor-default group">
                <Zap size={20} className="text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Latency</span>
                <span className="text-xs font-semibold text-slate-200">Real-time</span>
             </div>
             <div className="flex flex-col items-center bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 hover:bg-slate-800/60 transition-all cursor-default group">
                <Users size={20} className="text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Multiplayer</span>
                <span className="text-xs font-semibold text-slate-200">Proximity</span>
             </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500 ml-1">Codename</label>
              <input
                autoFocus
                type="text"
                placeholder="Enter survivor name..."
                className="w-full bg-slate-900/80 border border-slate-700 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all text-slate-100 placeholder:text-slate-600"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            
            <button 
              type="submit"
              disabled={!name.trim()}
              className="w-full bg-sky-500 hover:bg-sky-400 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-sky-500/20 active:scale-[0.98] disabled:opacity-50 disabled:grayscale uppercase tracking-widest text-sm"
            >
              Enter the Cosmos
            </button>
          </form>

          <div className="pt-4 flex items-center justify-center space-x-2 text-[10px] text-slate-600 font-bold tracking-widest uppercase">
             <ShieldCheck size={12} />
             <span>Zero Data Persistence • Powered by WebSockets</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden select-none">
      <CosmosView 
        socket={socket} 
        currentUser={currentUser} 
        otherUsers={otherUsers} 
      />
      
      <ChatPanel 
        socket={socket} 
        connectedUsers={activeConnections} 
        otherUsers={otherUsers}
      />

      <UserList 
        currentUser={currentUser} 
        otherUsers={otherUsers} 
        activeConnections={activeConnections} 
      />

      <div className="absolute bottom-6 left-6 p-4 glass-panel border-sky-500/30 bg-slate-900/60 flex flex-col space-y-2">
         <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-[10px] text-sky-400 font-black uppercase tracking-widest italic">{currentUser?.name} (@Local)</span>
         </div>
         <div className="text-[10px] text-slate-500 font-medium">Use WASD or Arrows to Navigate</div>
      </div>

      <div className="absolute top-6 left-6 flex items-center space-x-3 pointer-events-none">
         <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg shadow-lg">
            <Rocket size={16} className="text-sky-400" />
         </div>
         <span className="text-xs font-black uppercase tracking-widest text-slate-300 italic opacity-50">Virtual Cosmos v1.0</span>
      </div>
    </div>
  );
};

export default App;
