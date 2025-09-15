// src/components/FullscreenPrompt.tsx
import React from 'react';
import styles from '@/css/FullscreenPrompt.module.css';

interface FullscreenPromptProps {
  onClose: () => void;
}

const FullscreenPrompt: React.FC<FullscreenPromptProps> = ({ onClose }) => {
  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <p>전체화면으로 이용해주세요.</p>
      </div>
    </div>
  );
};

export default FullscreenPrompt;
                                                                                                                                                                                                                                                                                                                                                                                                                                                     