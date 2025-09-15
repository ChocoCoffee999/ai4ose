// features/PasswordInputModal.tsx
import React, { useState } from 'react';
import styles from '@/css/PasswordInputModal.module.css';

type Props = {
  roomTitle: string;
  onSubmit: (password: string) => void;
  onClose: () => void;
};

const PasswordInputModal: React.FC<Props> = ({ onSubmit, onClose }) => {
  const [password, setPassword] = useState('');
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length > 0) {
      onSubmit(password);
      setPassword('');
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.popup} onClick={e => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose} aria-label="닫기">
          ✕
        </button>
        
        <div className={styles.titleBox}>
          <div className={styles.titleText}>비밀방</div>
        </div>
        
        <div className={styles.contentArea}>
          <div className={styles.instructionText}>
            방 비밀번호를 입력해주세요.
          </div>
          
          <form onSubmit={handleSubmit}>
            <div className={styles.inputContainer}>
              <input
                type="password"
                className={styles.passwordInput}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
                autoFocus
              />
            </div>
            
            <div className={styles.buttonContainer}>
              <button 
                type="submit" 
                className={styles.submitButton}
                disabled={password.length === 0}
              >
                입력
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PasswordInputModal;
