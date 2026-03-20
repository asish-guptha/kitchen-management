import React, { useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logoutUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  if (location.pathname.includes('/menu')) {
    return null;
  }

  if (!user) return null; // Don't show navbar if not logged in!

  return (
    <nav className="w-full bg-gray-900 text-white shadow-md z-50 sticky top-0">
      <div className="w-full px-4 md:px-8 flex justify-between items-center h-16">
        
        {/* BRANDING */}
        <div className="flex items-center gap-2">
          <span className="text-2xl">🍽️</span>
          <h1 className="text-xl font-black tracking-widest uppercase text-white">Darshana's POS</h1>
        </div>

        {/* DYNAMIC NAVIGATION LINKS */}
        <div className="hidden md:flex items-center gap-6 font-bold text-sm text-gray-300">
          {user.role === 'ADMIN' && <Link to="/admin" className="hover:text-white transition">Admin Panel</Link>}
          {(user.role === 'WAITER' || user.role === 'ADMIN') && <Link to="/waiter" className="hover:text-white transition">Waiter Dashboard</Link>}
          {(user.role === 'KITCHEN' || user.role === 'ADMIN') && <Link to="/kitchen" className="hover:text-white transition">Kitchen Display</Link>}
        </div>

        {/* USER PROFILE & LOGOUT */}
        <div className="flex items-center gap-3">
          {/* Clickable Name for Desktop */}
          <Link to="/profile" className="text-right hidden sm:block hover:opacity-80 transition">
            <p className="text-sm font-bold leading-tight hover:underline text-white">{user.first_name || user.username}</p>
            <p className="text-[10px] text-gray-400 font-black tracking-widest uppercase">{user.role}</p>
          </Link>
          
          {/* Profile Button */}
          <Link to="/profile" className="bg-gray-800 hover:bg-blue-600 border border-gray-700 hover:border-blue-600 text-gray-300 hover:text-white w-10 h-10 rounded-full flex items-center justify-center transition" title="My Profile">
            <span className="text-lg">👤</span>
          </Link>

          {/* Logout Button */}
          <button onClick={handleLogout} className="bg-gray-800 hover:bg-red-600 border border-gray-700 hover:border-red-600 text-gray-300 hover:text-white w-10 h-10 rounded-full flex items-center justify-center transition" title="Logout">
            <span className="text-lg">🚪</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;