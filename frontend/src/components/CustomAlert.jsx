import React from 'react';

// A reusable UI component for beautiful alerts
const CustomAlert = ({ isOpen, title, message, type = 'info', onClose }) => {
  if (!isOpen) return null;

  const getColors = () => {
    switch(type) {
      case 'success': return { bg: 'bg-green-100', text: 'text-green-800', icon: '✅', btn: 'bg-green-600 hover:bg-green-700' };
      case 'error': return { bg: 'bg-red-100', text: 'text-red-800', icon: '🚨', btn: 'bg-red-600 hover:bg-red-700' };
      case 'warning': return { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: '⚠️', btn: 'bg-yellow-600 hover:bg-yellow-700' };
      default: return { bg: 'bg-blue-100', text: 'text-blue-800', icon: 'ℹ️', btn: 'bg-blue-600 hover:bg-blue-700' };
    }
  };

  const style = getColors();

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all scale-100 animate-in fade-in zoom-in duration-200">
        <div className={`${style.bg} p-6 text-center flex flex-col items-center`}>
          <span className="text-4xl mb-2">{style.icon}</span>
          <h3 className={`font-black text-xl uppercase tracking-wider ${style.text}`}>{title}</h3>
        </div>
        <div className="p-6 text-center">
          <p className="text-gray-600 font-medium mb-6">{message}</p>
          <button 
            onClick={onClose}
            className={`w-full text-white font-bold py-3 rounded-xl shadow-md transition ${style.btn}`}
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomAlert;