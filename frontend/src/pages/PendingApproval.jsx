import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const PendingApproval = () => {
  const { user } = useContext(AuthContext);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
      <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl max-w-lg w-full text-center border border-gray-100 animate-in zoom-in duration-300">
        <span className="text-7xl mb-6 block drop-shadow-sm">⏳</span>
        <h1 className="text-3xl font-black text-gray-900 mb-2">Welcome, {user?.first_name || user?.username}!</h1>
        <p className="text-gray-500 font-bold mb-8">Your account is currently pending assignment.</p>

        <div className="bg-blue-50 text-blue-800 p-6 rounded-2xl mb-8 text-sm font-semibold text-left border border-blue-100 shadow-inner">
          <p className="mb-3 flex items-start gap-2"><span className="text-lg leading-none">1️⃣</span> <span>You have successfully securely joined the Darshana's Kitchen network.</span></p>
          <p className="mb-3 flex items-start gap-2"><span className="text-lg leading-none">2️⃣</span> <span>Your current security clearance is restricted to: <span className="bg-blue-200 text-blue-900 px-2 py-0.5 rounded text-xs font-black tracking-widest ml-1">USER</span></span></p>
          <p className="flex items-start gap-2"><span className="text-lg leading-none">3️⃣</span> <span>Please ask your Manager to open the Admin Panel and assign you a Waiter or Kitchen role.</span></p>
        </div>

        <button 
          onClick={() => window.location.reload()} 
          className="w-full bg-gray-900 hover:bg-gray-800 text-white font-black py-4 rounded-xl shadow-md transition active:scale-95 flex justify-center items-center gap-2"
        >
          <span>🔄</span> Check My Status
        </button>
      </div>
    </div>
  );
};

export default PendingApproval;