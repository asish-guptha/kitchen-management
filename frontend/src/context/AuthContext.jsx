import React, { createContext, useState } from 'react';

// 1. Create the Context
export const AuthContext = createContext();

// 2. Create the Provider Component
export const AuthProvider = ({ children }) => {
  
  // 3. Initialize state directly from LocalStorage so users stay logged in across refreshes!
  const [authTokens, setAuthTokens] = useState(() => {
    const storedTokens = localStorage.getItem('authTokens');
    return storedTokens ? JSON.parse(storedTokens) : null;
  });

  const [user, setUser] = useState(() => {
    const storedTokens = localStorage.getItem('authTokens');
    return storedTokens ? JSON.parse(storedTokens).user : null;
  });

  // 4. The Logout Function (Clears state and storage)
  // NOTICE: We removed useNavigate() from here to prevent crashes!
  const logoutUser = () => {
    setAuthTokens(null);
    setUser(null);
    localStorage.removeItem('authTokens');
  };

  // 5. Bundle everything we want to share with the rest of the app
  const contextData = {
    user,
    setUser,
    authTokens,
    setAuthTokens,
    logoutUser
  };

  return (
    <AuthContext.Provider value={contextData}>
      {children}
    </AuthContext.Provider>
  );
};