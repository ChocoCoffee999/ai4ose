// src/components/waitingRoom/ExitButton.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/Button';

const ExitButton: React.FC = () => {
  const navigate = useNavigate();

  const handleExit = () => {
    navigate('/main');
  };

  return (
    <Button variant="danger" onClick={handleExit}>
      나가기
    </Button>
  );
};

export default ExitButton;
