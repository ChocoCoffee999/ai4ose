import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth/useAuth';
import { useRoom } from '../context/room/RoomProvider';

interface RoomProtectedRouteProps {
  children: React.ReactNode;
}

const RoomProtectedRoute: React.FC<RoomProtectedRouteProps> = ({ children }) => {
  const { user } = useAuth();
  const { roomInfo } = useRoom();
  const location = useLocation();

  // 로그인하지 않은 경우
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 방 정보가 없는 경우 (직접 링크로 접근한 경우)
  if (!roomInfo) {
    return <Navigate to="/main" replace />;
  }

  return <>{children}</>;
};

export default RoomProtectedRoute;
