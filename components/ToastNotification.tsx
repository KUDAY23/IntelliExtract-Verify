
import React, { useState, useEffect } from 'react';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3" style={{ maxWidth: '380px' }}>
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: Toast; onRemove: (id: string) => void }> = ({ toast, onRemove }) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true);
      setTimeout(() => onRemove(toast.id), 300);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const config = {
    success: { bg: 'bg-gradient-to-r from-emerald-500 to-cyan-500', icon: 'fa-circle-check' },
    error: { bg: 'bg-gradient-to-r from-rose-500 to-pink-500', icon: 'fa-circle-xmark' },
    warning: { bg: 'bg-gradient-to-r from-amber-500 to-orange-500', icon: 'fa-triangle-exclamation' },
    info: { bg: 'bg-gradient-to-r from-purple-500 to-indigo-500', icon: 'fa-circle-info' },
  }[toast.type];

  return (
    <div
      className={`${config.bg} text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 cursor-pointer transition-all duration-300 ${
        isExiting ? 'opacity-0 translate-x-8' : 'opacity-100 translate-x-0'
      }`}
      style={{ animation: isExiting ? 'none' : 'slideInRight 0.3s ease-out' }}
      onClick={() => { setIsExiting(true); setTimeout(() => onRemove(toast.id), 300); }}
    >
      <i className={`fas ${config.icon} text-lg`}></i>
      <p className="text-sm font-bold flex-1">{toast.message}</p>
      <i className="fas fa-xmark text-white/60 hover:text-white text-xs"></i>
    </div>
  );
};

export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: Toast['type'] = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return { toasts, addToast, removeToast };
};

export default ToastContainer;
