import React, { useEffect, useState } from 'react';
import type { User } from '../types/auth';
import styles from '@/css/ProfileToggle.module.css';
import { getSafeProfileImageUrl, handleImageError } from '@/utils/imageUtils';
import { useAuth } from '@/context/auth/useAuth';
import { getUserInfo } from '@/api/auth';

type ProfileToggleProps = {
  onEditProfile: () => void;
  onLogout: () => void;
  onClose: () => void;
};

const ProfileToggle: React.FC<ProfileToggleProps> = ({ onEditProfile, onLogout, onClose }) => {
  const { user } = useAuth();
  const [myProfile, setMyProfile] = useState<User | null>(null);
  const userId = user?.userId;

  // 프로필 정보 로드
  useEffect(() => {
    const loadProfile = async () => {
      if (!userId) return;
      try {
        const data = await getUserInfo(userId);
        setMyProfile(data as User);
      } catch (error) {
      }
    };
    loadProfile();
  }, [userId]);

  // 페이지 포커스 시 프로필 정보 새로고침
  useEffect(() => {
    const handleFocus = async () => {
      if (!userId) return;
      try {
        const data = await getUserInfo(userId);
        setMyProfile(data as User);
      } catch (error) {
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [userId]);
  
  // 프로필 정보가 로드되지 않았으면 로딩 표시
  if (!myProfile) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.avatar}>로딩...</div>
          <div className={styles.nickname}>로딩 중...</div>
          <button className={styles.closeButton} onClick={onClose} aria-label="닫기">✕</button>
        </div>
        <div className={styles.body}>
          <button className={`${styles.button} ${styles.editButton}`} onClick={onEditProfile}>정보수정</button>
          <button className={`${styles.button} ${styles.logoutButton}`} onClick={onLogout}>로그아웃</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <img
          className={styles.avatar}
          src={`${import.meta.env.VITE_API_URL}` + getSafeProfileImageUrl(myProfile.profileImage?.profileImageUrl)}
          alt="프로필"
          onError={handleImageError}
        />
        <div className={styles.nickname}>{myProfile.nickname}</div>
        <button className={styles.closeButton} onClick={onClose} aria-label="닫기">✕</button>
      </div>
      <div className={styles.body}>
        <button className={`${styles.button} ${styles.editButton}`} onClick={onEditProfile}>정보수정</button>
        <button className={`${styles.button} ${styles.logoutButton}`} onClick={onLogout}>로그아웃</button>
      </div>
    </div>
  );
};

export default ProfileToggle;
