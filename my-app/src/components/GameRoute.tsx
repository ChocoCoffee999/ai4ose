import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/auth/useAuth';
import { useRoom } from '../context/room/RoomProvider';

interface GameRouteProps {
  children: React.ReactNode;
}

const GameRoute: React.FC<GameRouteProps> = ({ children }) => {
  const { user } = useAuth();
  const { roomInfo } = useRoom();
  const { roomId } = useParams();
  const location = useLocation();

  // 로그인하지 않은 경우
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 방 정보가 없는 경우 (방에 입장하지 않은 상태)
  if (!roomInfo || roomInfo.roomId !== roomId) {
    // 메인 페이지로 리다이렉트
    return <Navigate to="/main" replace />;
  }

  return <>{children}</>;
};

export default GameRoute;
