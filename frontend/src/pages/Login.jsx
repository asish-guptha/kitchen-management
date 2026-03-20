import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import CustomAlert from '../components/CustomAlert';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });

  // Grab the context setters (if your AuthContext provides them) to update global state
  const { setUser, setAuthTokens } = useContext(AuthContext) || {};
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Hit our custom Django JWT endpoint
      const response = await axios.post('http://127.0.0.1:8000/api/auth/login/', {
        username,
        password
      });

      const data = response.data;

      // 2. Save the tokens to LocalStorage
      localStorage.setItem('authTokens', JSON.stringify(data));

      // 3. Extract the custom user payload we built in serializers.py!
      const loggedInUser = data.user;

      // 4. Update AuthContext so the Navbar updates instantly
      if (setAuthTokens) setAuthTokens(data);
      if (setUser) setUser(loggedInUser);

      // 🚀 5. SMART ROUTING BASED ON ROLE
      if (loggedInUser.role === 'ADMIN') {
        navigate('/admin');
      } else if (loggedInUser.role === 'WAITER') {
        navigate('/waiter');
      } else if (loggedInUser.role === 'KITCHEN') {
        navigate('/kitchen');
      } else {
        // If they just signed up, they are a 'USER' and go to the waiting room!
        navigate('/pending');
      }

      // Force a generic storage event just in case other tabs/components need to know we logged in
      window.dispatchEvent(new Event('storage'));

    } catch (error) {
      setAlert({
        isOpen: true,
        title: 'Access Denied',
        message: 'Invalid username or password. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Matches the dark background from your screenshot (assumes Navbar takes up 64px)
    <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8 font-sans relative">
      
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-sm animate-in zoom-in duration-300">
        
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
            <span className="text-3xl">🧑‍🍳</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Darshana's Kitchen</h2>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Staff Portal Login</p>
        </div>

        {/* Login Form */}
        <form className="space-y-5" onSubmit={handleLogin}>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wide">Username</label>
            <input 
              type="text" 
              required 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="appearance-none block w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold bg-gray-50 lowercase"
              placeholder="e.g. waiter1"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wide">Password</label>
            <input 
              type="password" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="appearance-none block w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold bg-gray-50"
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full flex justify-center items-center gap-2 py-4 px-4 border border-transparent rounded-xl shadow-md text-sm font-black text-white bg-gray-900 hover:bg-gray-800 focus:outline-none transition active:scale-95 disabled:opacity-70 mt-4"
          >
            {isLoading ? 'Verifying...' : 'Secure Login ➔'}
          </button>
        </form>

        <div className="mt-6 text-center border-t border-gray-100 pt-6">
          <p className="text-xs font-bold text-gray-500">
            New Staff Member?{' '}
            <Link to="/signup" className="text-blue-600 hover:text-blue-500 transition">
              Create an account
            </Link>
          </p>
        </div>

      </div>

      <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
    </div>
  );
};

export default Login;