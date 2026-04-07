import React from 'react';
import { Users, User, Circle } from 'lucide-react';

const UserList = ({ currentUser, otherUsers, activeConnections }) => {
  const allUsers = [
    { ...currentUser, isLocal: true },
    ...Object.values(otherUsers)
  ];

  return (
    <div className="absolute top-20 left-6 w-56 glass-panel overflow-hidden animate-in slide-in-from-left duration-500">
      <div className="bg-slate-800/60 p-3 flex items-center space-x-2 border-b border-slate-700/50">
        <Users size={16} className="text-sky-400" />
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-300">Active Explorers ({allUsers.length})</h3>
      </div>
      
      <div className="max-h-64 overflow-y-auto p-2 space-y-1">
        {allUsers.map((user) => {
          const isConnected = activeConnections.some(c => c.otherId === user.id);
          
          return (
            <div 
              key={user.id} 
              className={`flex items-center justify-between p-2 rounded-lg transition-all ${
                user.isLocal ? 'bg-sky-500/10' : 'hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center space-x-2 overflow-hidden">
                <div 
                  className="w-2 h-2 rounded-full flex-shrink-0" 
                  style={{ backgroundColor: user.avatar || '#38bdf8' }}
                />
                <span className={`text-xs truncate ${user.isLocal ? 'font-bold text-sky-400' : 'text-slate-300'}`}>
                  {user.name} {user.isLocal && <span className="text-[9px] opacity-70 ml-1">(You)</span>}
                </span>
              </div>
              
              {isConnected && (
                <div className="flex-shrink-0 ml-2 bg-emerald-500/20 px-1 py-0.5 rounded flex items-center">
                   <Circle size={6} className="text-emerald-400 fill-emerald-400 animate-pulse" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      <div className="p-2 bg-slate-900/40 text-[9px] text-slate-500 font-medium text-center uppercase tracking-tighter">
         Connected via Socket.io
      </div>
    </div>
  );
};

export default UserList;
