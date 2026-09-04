import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [latestMetric, setLatestMetric] = useState(null);
  const [latestAlert, setLatestAlert] = useState(null);
  const [latestNotification, setLatestNotification] = useState(null);
  const [activeToasts, setActiveToasts] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    // Connect to current origin or backend port 5000
    const socket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[WebSocket] Connected successfully:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[WebSocket] Disconnected from telemetry stream');
      setIsConnected(false);
    });

    socket.on('metric:new', (metric) => {
      setLatestMetric(metric);
    });

    socket.on('alert:created', (alert) => {
      setLatestAlert({ action: 'created', alert });
      addToast({
        id: `toast-${Date.now()}-${Math.random()}`,
        title: `${alert.severity === 'CRITICAL' ? '🔴 Critical Alert' : '🟡 Warning Alert'}: ${alert.serverName}`,
        message: alert.message,
        severity: alert.severity.toLowerCase(),
      });
    });

    socket.on('alert:resolved', (alert) => {
      setLatestAlert({ action: 'resolved', alert });
      addToast({
        id: `toast-${Date.now()}-${Math.random()}`,
        title: `🟢 Alert Resolved: ${alert.serverName}`,
        message: `${alert.metric.toUpperCase()} recovered to nominal state.`,
        severity: 'success',
      });
    });

    socket.on('notification:new', (notification) => {
      setLatestNotification(notification);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const addToast = (toast) => {
    setActiveToasts((prev) => [toast, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setActiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 6000);
  };

  const removeToast = (id) => {
    setActiveToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        latestMetric,
        latestAlert,
        latestNotification,
        addToast,
      }}
    >
      {children}
      {/* Real-time floating telemetry alerts */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-3 pointer-events-none">
        {activeToasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl shadow-2xl border text-sm max-w-sm backdrop-blur-lg transition-all transform translate-y-0 animate-slide-in ${
              toast.severity === 'critical'
                ? 'bg-rose-950/90 border-rose-700 text-rose-100'
                : toast.severity === 'warning'
                ? 'bg-amber-950/90 border-amber-700 text-amber-100'
                : toast.severity === 'success'
                ? 'bg-emerald-950/90 border-emerald-700 text-emerald-100'
                : 'bg-slate-900/90 border-slate-700 text-slate-100'
            }`}
          >
            <div className="flex-1">
              <div className="font-bold flex items-center justify-between">
                <span>{toast.title}</span>
                <button
                  onClick={() => removeToast(toast.id)}
                  className="text-xs opacity-70 hover:opacity-100 ml-2"
                >
                  ✕
                </button>
              </div>
              <p className="mt-1 text-xs opacity-90 line-clamp-2">{toast.message}</p>
            </div>
          </div>
        ))}
      </div>
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
