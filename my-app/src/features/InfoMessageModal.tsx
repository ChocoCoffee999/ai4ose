// features/InfoMessageModal.tsx
import React from 'react';
import ModalPopup from '@/components/ModalPopup';

type InfoMessageModalProps = {
  message: string;
  onClose: () => void;
};

const InfoMessageModal: React.FC<InfoMessageModalProps> = ({ message, onClose }) => {
  return (
    <ModalPopup
      title="안내창"
      content={message}
      onClose={onClose}
    />
  );
};

export default InfoMessageModal;
