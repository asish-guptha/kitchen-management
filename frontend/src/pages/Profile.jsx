import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    first_name: '',
    username: '',
    email: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Load the user's current data into the form
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        // Because of our AuthContext, this request automatically has the JWT token!
        const response = await axios.get(`http://127.0.0.1:8000/api/users/${user.id}/`);
        setFormData({
          first_name: response.data.first_name || '',
          username: response.data.username || '',
          email: response.data.email || ''
        });
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };
    if (user?.id) fetchProfile();
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.patch(`http://127.0.0.1:8000/api/users/${user.id}/`, formData);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile. Username might be taken.' });
    } finally {
      setIsUpdating(false);
    }
  };

  // Helper to format the role beautifully
  const getRoleBadge = (role) => {
    switch(role) {
      case 'ADMIN': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'KITCHEN': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
      
      {/* Back Button */}
      <div className="w-full max-w-md mb-4 flex justify-between items-center">
        <button 
          onClick={() => navigate(-1)} 
          className="text-gray-500 hover:text-gray-900 font-bold flex items-center gap-1 transition"
        >
          <span>⬅</span> Back to Dashboard
        </button>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100">
        
        <div className="flex flex-col items-center mb-8 pb-6 border-b border-gray-100">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-4xl mb-3 shadow-inner">
            🧑‍🍳
          </div>
          <h1 className="text-2xl font-black text-gray-800">{formData.first_name || 'Staff Member'}</h1>
          <span className={`mt-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${getRoleBadge(user?.role)}`}>
            {user?.role}
          </span>
        </div>

        {message.text && (
          <div className={`p-3 rounded-lg mb-6 text-sm font-bold text-center border ${
            message.type === 'error' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-green-50 text-green-600 border-green-200'
          }`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-gray-600 text-xs font-bold mb-1 uppercase tracking-wide">Display Name</label>
            <input 
              type="text" name="first_name" value={formData.first_name} onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:border-gray-900 font-medium"
            />
          </div>

          <div>
            <label className="block text-gray-600 text-xs font-bold mb-1 uppercase tracking-wide">Username</label>
            <input 
              type="text" name="username" value={formData.username} onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:border-gray-900 font-medium"
            />
          </div>
          
          <div>
            <label className="block text-gray-600 text-xs font-bold mb-1 uppercase tracking-wide">Email (Optional)</label>
            <input 
              type="email" name="email" value={formData.email} onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:border-gray-900 font-medium"
            />
          </div>

          <button 
            type="submit" disabled={isUpdating}
            className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg shadow hover:bg-gray-800 transition active:scale-[0.98] disabled:opacity-70 mt-4"
          >
            {isUpdating ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100">
          <button 
            onClick={logout}
            className="w-full bg-red-50 text-red-600 border border-red-200 font-bold py-3 rounded-lg shadow-sm hover:bg-red-100 transition flex justify-center items-center gap-2"
          >
            <span>🚪</span> End Shift & Log Out
          </button>
        </div>

      </div>
    </div>
  );
};

export default Profile;