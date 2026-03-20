import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Security & Context
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import AdminPanel from './pages/AdminPanel';
import KitchenDisplay from './pages/KitchenDisplay';
import WaiterDashboard from './pages/WaiterDashboard';
import CustomerMenu from './pages/CustomerMenu';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import Navbar from './components/Navbar';
import PendingApproval from './pages/PendingApproval';

function App() {
  return (
    // The Router MUST wrap the AuthProvider because our AuthContext uses 'useNavigate'
    <Router>
      <AuthProvider>
        <Navbar />
        <Routes>
          
          {/* 🔓 PUBLIC ROUTES */}
          <Route path="/pending" element={<PendingApproval />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Notice we changed this to a dynamic URL! /menu/5 means Table 5 */}
          <Route path="/menu/:tableId" element={<CustomerMenu />} /> 

          {/* 🔒 PROTECTED ROUTES (The Bouncer is watching these) */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPanel />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/kitchen" 
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KITCHEN']}>
                <KitchenDisplay />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/waiter" 
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'WAITER']}>
                <WaiterDashboard />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/profile" 
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'WAITER', 'KITCHEN']}>
                <Profile />
              </ProtectedRoute>
            } 
          />

          {/* Fallback route: If they type a random URL, send them to login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
          
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;