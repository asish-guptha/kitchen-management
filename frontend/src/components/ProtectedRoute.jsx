import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useContext(AuthContext);

  // 1. If there is no user logged in at all, kick them to the login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 2. If they are logged in, but their role isn't on the allowed list, kick them out
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    alert("🛑 Access Denied: You do not have permission to view this page.");
    return <Navigate to="/login" replace />; 
  }

  // 3. If they pass both checks, let them see the page!
  return children;
};

export default ProtectedRoute;