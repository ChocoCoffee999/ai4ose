// features/ConfirmModal.tsx
import React from 'react';
import ModalPopup from '@/components/ModalPopup'; // 기존 디자인 그대로 사용

type ConfirmModalProps = {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  confirmText?: string;
  cancelText?: string;
};

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  message,
  onConfirm,
  onCancel,
  title = '확인',
  confirmText = '확인',
  cancelText = '취소',
}) => {
  return (
    <ModalPopup
      title={title}
      content={
        <div>
          <div style={{ marginBottom: '10px', fontSize: '16px' }}>
            {message}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
            <button
              style={{
                padding: '4px 24px',
                background: '#5a3b3b',
                color: 'white',
                border: '2px solid #988383',
                borderRadius: '22px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
              onClick={onConfirm}
            >
              {confirmText}
            </button>
            <button
              style={{
                padding: '4px 24px',
                background: '#e9dada',
                color: '#5a3b3b',
                border: '2px solid #988383',
                borderRadius: '22px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
              onClick={onCancel}
            >
              {cancelText}
            </button>
          </div>
        </div>
      }
      onClose={onCancel}
      showCloseButton={true}
    />
  );
};

export default ConfirmModal;
