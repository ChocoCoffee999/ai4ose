import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireAuth = true 
}) => {
  const { user } = useAuth();
  const location = useLocation();

  // 로그인이 필요한 페이지인데 로그인하지 않은 경우
  if (requireAuth && !user) {
    // 로그인 페이지로 리다이렉트하고, 현재 위치를 state로 전달
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 로그인한 사용자가 로그인/회원가입 페이지에 접근하려는 경우
  if (!requireAuth && user) {
    return <Navigate to="/main" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
