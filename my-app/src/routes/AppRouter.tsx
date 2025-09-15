import React from 'react';
import { Routes, Route } from 'react-router-dom';
import IntroPage from '../pages/IntroPage';
import LoginPage from '../pages/LoginPage';
import PasswordResetPage from '../pages/PasswordResetPage';
import RegisterPage from '../pages/RegisterPage';
import ProfileEditPage from '../pages/ProfileEditPage';
import MainPage from '../pages/MainPage';
import WaitingRoomPage from '../pages/WaitingRoomPage';
import GameRoomPage from '../pages/GameRoomPage';
import CountDownPage from '../pages/CountDownPage';
import { LiveKitProvider } from '@/components/LiveKitContext';
import LiveKitLayout from '@/context/LivekitLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import RoomProtectedRoute from '../components/RoomProtectedRoute';

const AppRouter:React.FC = () => {
  return (
      <Routes>
          <Route path="/" element={< IntroPage/>}/>
          <Route path="/login" element={< LoginPage/>}/>
          <Route path="/password-reset" element={< PasswordResetPage/>}/>
          <Route path="/register" element={< RegisterPage/>}/>
          <Route path="/profile-edit" element={<ProtectedRoute>< ProfileEditPage/></ProtectedRoute>}/>
          <Route path="/main" element={<ProtectedRoute>< MainPage/></ProtectedRoute>}/>

          <Route element={<LiveKitLayout />}>
              <Route path="/waiting-room/:roomId" element={<RoomProtectedRoute>< WaitingRoomPage/></RoomProtectedRoute>}/>
              <Route path="/game-room/:roomId" element={<RoomProtectedRoute>< GameRoomPage/></RoomProtectedRoute>}/>
              <Route path="/countdown/:roomId" element={<RoomProtectedRoute><CountDownPage /></RoomProtectedRoute>} />
          </Route>

          {/* 테스트 페이지들 */}
          
      </Routes>
  )
}

export default AppRouter