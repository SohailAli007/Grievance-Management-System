import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function ProtectedRoute({ children, allowedRoles }) {
  const { token, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner label="Checking access" />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Redirect to a generic default route based on role
    const fallback =
      role === 'ADMIN' ? '/admin' :
        (role === 'ADMIN_OFFICER' || role === 'FIELD_OFFICER') ? '/officer' :
          '/citizen/file-complaint';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

export default ProtectedRoute;
