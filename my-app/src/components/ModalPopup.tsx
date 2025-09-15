import React from 'react';
import styles from '@/css/ModalPopup.module.css';

type ModalPopupProps = {
  title?: string;
  content: React.ReactNode;
  onClose: () => void;
  showCloseButton?: boolean;
  width?: string;
  height?: string;
};

const ModalPopup: React.FC<ModalPopupProps> = ({ 
  title = '안내창', 
  content, 
  onClose, 
  showCloseButton = true,
  width = '360px',
  height = '160px'
}) => {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.popup}>
        <div 
          className={styles['overlap-group-wrapper']} 
          style={{ width, height }}
        >
          {/* 전체 배경 */}
          <div className={styles.rectangle} />

          {/* 닫기 버튼 */}
          {showCloseButton && (
            <button className={styles['close-button']} aria-label="닫기" onClick={onClose}>
              ✕
            </button>
          )}

          {/* 헤더 배지 */}
          <div className={styles['div']}>
            <span className={styles['text-wrapper']}>{title}</span>
          </div>

          {/* 본문 영역 */}
          <div className={styles['rectangle-2']}>
            <div className={styles['text-wrapper-2']}>{content}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalPopup;
