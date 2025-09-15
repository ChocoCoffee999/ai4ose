// src/pages/RoomSettingTestPage.tsx
import React, { useState } from 'react';
import RoomSettingPopup from '@/features/RoomSettingPopup';
import Button from '@/components/Button';

const RoomSettingTestPage: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button onClick={() => setOpen(true)}>방 설정 열기</Button>
      {open && <RoomSettingPopup onClose={() => setOpen(false)} />}
    </div>
  );
};

export default RoomSettingTestPage;
