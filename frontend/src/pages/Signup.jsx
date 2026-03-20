import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import CustomAlert from '../components/CustomAlert';

const Signup = () => {
  const [formData, setFormData] = useState({
    username: '',
    first_name: '',
    password: '',
    secret_code: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Send the data to our secure Django endpoint, hardcoding the role to 'USER'
      await axios.post('http://127.0.0.1:8000/api/auth/register/', {
        ...formData,
        role: 'USER'
      });
      
      setAlert({ isOpen: true, title: 'Welcome!', message: 'Account created successfully. Please log in.', type: 'success' });
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Registration failed. Check your invite code.';
      setAlert({ isOpen: true, title: 'Access Denied', message: errorMsg, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <span className="text-6xl">🍽️</span>
        <h2 className="mt-4 text-3xl font-black text-gray-900 tracking-tight">Join the Team</h2>
        <p className="mt-2 text-sm text-gray-600 font-medium">Create your staff account below.</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl border border-gray-100 sm:rounded-3xl sm:px-10">
          <form className="space-y-5" onSubmit={handleSignup}>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Manager Invite Code 🔒</label>
              <input 
                type="text" required 
                value={formData.secret_code} 
                onChange={e => setFormData({...formData, secret_code: e.target.value})} 
                className="appearance-none block w-full px-4 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold tracking-widest uppercase bg-blue-50"
                placeholder="ASK YOUR MANAGER"
              />
            </div>

            <div className="border-t border-gray-200 my-4 pt-4"></div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">First Name</label>
              <input 
                type="text" required 
                value={formData.first_name} 
                onChange={e => setFormData({...formData, first_name: e.target.value})} 
                className="appearance-none block w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Username</label>
              <input 
                type="text" required 
                value={formData.username} 
                onChange={e => setFormData({...formData, username: e.target.value})} 
                className="appearance-none block w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium lowercase"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
              <input 
                type="password" required 
                value={formData.password} 
                onChange={e => setFormData({...formData, password: e.target.value})} 
                className="appearance-none block w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div>
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-md text-sm font-black text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition active:scale-95 disabled:opacity-70 mt-6"
              >
                {isLoading ? 'Verifying...' : 'Create Account'}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm font-medium text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-blue-600 hover:text-blue-500">Log in here</Link>
            </p>
          </div>
        </div>
      </div>
      
      <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
    </div>
  );
};

export default Signup;