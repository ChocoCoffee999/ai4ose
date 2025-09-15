import React from 'react';
import styles from '@/css/IngameLayout.module.css';

import logoImg from '@/assets/AI4OSE_logo_small.png';

interface IngameLayoutProps {
  roomTitle: string;
  children: React.ReactNode;
  showRoomSettingsButton?: boolean;
  onClickRoomSettings?: () => void;
}

const IngameLayout: React.FC<IngameLayoutProps> = ({
  roomTitle,
  children,
  showRoomSettingsButton,
  onClickRoomSettings,
}) => (
  <div className={styles.background}>
    <div className={styles.frameBox}>
      {/* 상단바 */}
      <div className={styles.topBar}>
        <div style={{display: 'flex', alignItems: 'center'}}>
          <div className={styles.logo}>
            <img src={logoImg} alt="logo" />
          </div>
          <div className={styles.roomTitle}>{roomTitle}</div>
        </div>
        {showRoomSettingsButton && (
          <button onClick={onClickRoomSettings} className={styles.roomSettingsBtn}>
            ⚙️ 방 설정
          </button>
        )}
      </div>
      {/* 아래 children */}
      <div className={styles.mainContent}>{children}</div>
    </div>
  </div>
);

export default IngameLayout;
