import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from '@/css/ProfileEditPage.module.css';
import ai4oseLogo from '../assets/ai4ose_logo.png';
import defaultProfile from '../assets/default_profile.png';
import ConfirmModal from '@/features/ConfirmModal';
import { useAuth } from '@/context/auth/useAuth';
import { isUploadedProfileUrl } from '@/utils/imageUtils';
import { 
  //getMyInfo, 
  getUserInfo,
  updateUserInfo, 
  uploadProfileImage, 
  deleteUser, 
  logout, 
  checkNicknameDuplicate,
  changePassword
} from '../api/auth';

interface UserInfo {
  userId: number;
  nickname: string;
  email: string;
  registDate: string;
  profileImage?: {
    profileId: number;
    profileImageUrl: string;
  };
}

const ProfileEditPage: React.FC = () => {
  // 사용자 정보
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  
  // 폼 데이터
  const [formData, setFormData] = useState({
    nickname: '',
    password: '',
    passwordConfirm: '',
  });
  
  // 프로필 이미지
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string>('');
  const [hasProfileImage, setHasProfileImage] = useState(false);
  const [shouldDeleteImage, setShouldDeleteImage] = useState(false);

  // UI 상태
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  
  // 유효성 검사 메시지
  const [nicknameChecked, setNicknameChecked] = useState(false);
  const [nicknameCheckMessage, setNicknameCheckMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordConfirmMessage, setPasswordConfirmMessage] = useState('');

  // 안내창
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nicknameTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();
  
  // Auth 컨텍스트에서 사용자 정보 가져오기
  const { user, setUser } = useAuth();
  const userId = user?.userId;

  // 상대 경로 이미지 URL을 절대 경로로 변환
  const getFullImageUrl = (imageUrl: string): string => {
    if (!imageUrl) return '';
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
  
    // 상대 경로인 경우 서버 베이스 URL 추가 -> 이거 안해주면 안뜸
    return `${import.meta.env.VITE_API_URL}${imageUrl}`;
  };



  // 페이지 로드 시 사용자 정보 가져오기
  useEffect(() => {
    const fetchUserInfo = async () => {
      if (!userId) {
        setError('사용자 정보를 찾을 수 없습니다.');
        return;
      }
      
      try {
        const data = await getUserInfo(userId);
        setUserInfo(data);
        
        setFormData(prev => ({
          ...prev,
          nickname: data.nickname
        }));
        const imgUrl = data.profileImage?.profileImageUrl;
        if (imgUrl && isUploadedProfileUrl(imgUrl)) {
          const fullImageUrl = getFullImageUrl(imgUrl);
          setPreviewImage(fullImageUrl);
          setHasProfileImage(true);
        } else {
          setPreviewImage('');
          setHasProfileImage(false);
        }
      } catch (error: any) {
        setError('사용자 정보를 불러오는데 실패했습니다.');
      }
    };
    
    fetchUserInfo();
    
    return () => {
      if (nicknameTimeoutRef.current) {
        clearTimeout(nicknameTimeoutRef.current);
      }
    };
  }, [userId, navigate]);

 
  // 폼 입력값 변경 처리
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'password') {
      setPasswordMessage(value.length < 6 && value.length > 0 ? '비밀번호는 6자 이상이어야 합니다.' : '');
      if (formData.passwordConfirm && value !== formData.passwordConfirm) {
        setPasswordConfirmMessage('비밀번호가 일치하지 않습니다.');
      } else {
        setPasswordConfirmMessage('');
      }
    }
    
    if (name === 'passwordConfirm') {
      setPasswordConfirmMessage(formData.password !== value ? '비밀번호가 일치하지 않습니다.' : '');
    }
    
    if (name === 'nickname') {
      setNicknameChecked(false);
      setNicknameCheckMessage('');
      
      if (nicknameTimeoutRef.current) {
        clearTimeout(nicknameTimeoutRef.current);
      }
    }
  };

  // 프로필 이미지 선택 처리
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImage(file);
      setShouldDeleteImage(false); // 새 이미지 선택 시 삭제 플래그 초기화
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
        setHasProfileImage(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // 이미지 업로드 버튼 클릭 처리
  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  // 프로필 이미지 삭제 처리
  const handleDeleteImage = () => {
    setProfileImage(null);
    setPreviewImage('');
    setHasProfileImage(false);
    setShouldDeleteImage(true);
    setSuccess('프로필 이미지가 삭제되었습니다.\n확인 버튼을 눌러 저장하세요.');
  };

  // 닉네임 중복 확인 (수동)
  const handleNicknameCheck = async () => {
    setError('');
    setSuccess('');
    setNicknameChecked(false);
    setNicknameCheckMessage('');
    
    const nickname = formData.nickname.trim();
    
    // 닉네임 글자수 검증 (한글: 2~8글자, 영어: 3~12글자)
    const isKorean = /[가-힣]/.test(nickname);
    
    if (isKorean) {
      if (nickname.length < 2) {
        setNicknameCheckMessage('한글 닉네임은 2자 이상이어야 합니다.');
        return;
      }
      if (nickname.length > 8) {
        setNicknameCheckMessage('한글 닉네임은 8자 이하여야 합니다.');
        return;
      }
    } else {
      if (nickname.length < 3) {
        setNicknameCheckMessage('영어 닉네임은 3자 이상이어야 합니다.');
        return;
      }
      if (nickname.length > 12) {
        setNicknameCheckMessage('영어 닉네임은 12자 이하여야 합니다.');
        return;
      }
    }
    
    if (userInfo && nickname === userInfo.nickname) {
      setNicknameCheckMessage('이미 사용 중인 닉네임입니다.');
      setNicknameChecked(false);
      return;
    }
    
    setLoading(true);
    try {
      const available = await checkNicknameDuplicate(nickname);
      if (available) {
        setNicknameCheckMessage('사용 가능한 닉네임입니다.');
        setNicknameChecked(true);
      } else {
        setNicknameCheckMessage('이미 사용 중인 닉네임입니다.');
        setNicknameChecked(false);
      }
    } catch {
      setNicknameCheckMessage('닉네임 중복 확인 중 오류가 발생했습니다.');
      setNicknameChecked(false);
    } finally {
      setLoading(false);
    }
  };

  // 닉네임 중복 확인 (자동)
  const handleNicknameCheckAuto = async (nickname: string) => {
    if (userInfo && nickname === userInfo.nickname) {
      setNicknameCheckMessage('이미 사용 중인 닉네임입니다.');
      setNicknameChecked(false);
      return;
    }
    
    try {
      const available = await checkNicknameDuplicate(nickname);
      if (available) {
        setNicknameCheckMessage('사용 가능한 닉네임입니다.');
        setNicknameChecked(true);
      } else {
        setNicknameCheckMessage('이미 사용 중인 닉네임입니다.');
        setNicknameChecked(false);
      }
    } catch {
      setNicknameCheckMessage('닉네임 중복 확인 중 오류가 발생했습니다.');
      setNicknameChecked(false);
    }
  };


  // 정보 수정 제출 처리
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!userInfo) {
      setError('사용자 정보를 불러올 수 없습니다.');
      return;
    }

    // 닉네임 변경 시 중복 체크 필요
    if (formData.nickname !== userInfo.nickname) {
      // 닉네임이 변경되었는데 중복체크를 하지 않은 경우
      if (!nicknameChecked) {
        setError('닉네임 중복 확인을 완료해주세요.');
        return;
      }
      // 이미 중복체크를 했지만 실패한 경우 (이미 사용 중인 닉네임)
      if (nicknameChecked && nicknameCheckMessage === '이미 사용 중인 닉네임입니다.') {
        setError('사용 가능한 닉네임을 입력해주세요.');
        return;
      }
      // 중복체크를 했지만 성공하지 않은 경우 (에러 발생 등)
      if (nicknameChecked && nicknameCheckMessage !== '사용 가능한 닉네임입니다.') {
        setError('닉네임 중복 확인을 다시 해주세요.');
        return;
      }
    }

    // 닉네임 글자수 검증 (한글: 2~8글자, 영어: 3~12글자)
    const nickname = formData.nickname.trim();
    const isKorean = /[가-힣]/.test(nickname);
    
    if (isKorean) {
      if (nickname.length < 2) {
        setError('한글 닉네임은 2자 이상이어야 합니다.');
        return;
      }
      if (nickname.length > 8) {
        setError('한글 닉네임은 8자 이하여야 합니다.');
        return;
      }
    } else {
      if (nickname.length < 3) {
        setError('영어 닉네임은 3자 이상이어야 합니다.');
        return;
      }
      if (nickname.length > 12) {
        setError('영어 닉네임은 12자 이하여야 합니다.');
        return;
      }
    }

    // 비밀번호 입력 시 유효성 검사
    if (formData.password && formData.password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }

    if (formData.password && formData.password !== formData.passwordConfirm) {
      setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setLoading(true);
    try {
      // 비밀번호 변경 (별도 처리)
      if (formData.password) {
        await changePassword(userInfo.email, formData.password);
      }

      // 유저 정보 업데이트 (닉네임만)
      const updateData: { nickname?: string; email?: string } = {};
      if (formData.nickname !== userInfo.nickname) {
        updateData.nickname = formData.nickname;
        updateData.email = userInfo.email;
      }
      
      if (Object.keys(updateData).length > 0) {
        await updateUserInfo(userInfo.userId, updateData);
      }

      // 프로필 이미지 업로드 또는 삭제
      if (profileImage) {
        await uploadProfileImage(userInfo.userId, profileImage);
      } else if (shouldDeleteImage && userInfo.profileImage) {
        // 프로필 이미지 삭제
        // 삭제 API가 없어서 빈 파일을 업로드하여 삭제한 것 처럼 했음
        const emptyFile = new File([''], 'empty.png', { type: 'image/png' });
        await uploadProfileImage(userInfo.userId, emptyFile);
      }

      // 업데이트된 사용자 정보 다시 가져오기 (프로필 이미지 포함)
      if (userId) {
        const updatedUserInfo = await getUserInfo(userId);
        setUserInfo(updatedUserInfo);
        setUser(updatedUserInfo);

        if (shouldDeleteImage) {
          // 삭제 플래그가 있었다면 서버 응답과 무관하게 프론트 상태는 '없음'으로 유지
          setPreviewImage('');
          setHasProfileImage(false);
        } else if (profileImage) {
          // 새로 업로드한 이미지가 있다면 미리보기 이미지 유지
          setHasProfileImage(true);
        } else if (
          updatedUserInfo.profileImage?.profileImageUrl &&
          isUploadedProfileUrl(updatedUserInfo.profileImage.profileImageUrl)
        ) {
          const fullImageUrl = getFullImageUrl(updatedUserInfo.profileImage.profileImageUrl);
          setPreviewImage(fullImageUrl);
          setHasProfileImage(true);
        } else {
          setPreviewImage('');
          setHasProfileImage(false);
        }
      }

      setSuccess('정보가 성공적으로 수정되었습니다.');
      
      // 폼 초기화 (프로필 이미지는 유지)
      setFormData(prev => ({
        ...prev,
        password: '',
        passwordConfirm: ''
      }));
      setShouldDeleteImage(false);
      setPasswordMessage('');
      setPasswordConfirmMessage('');
      
    } catch {
      setError('정보 수정 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };


  // 회원 탈퇴 처리
  const handleDeleteAccount = () => {
    if (!userInfo) return;

    setConfirmMessage('회원 탈퇴를 하시겠습니까?');
    setShowConfirmModal(true);
    setConfirmAction(() => async () => {
      setShowConfirmModal(false);
      setLoading(true);
      try {
        await deleteUser(userInfo.userId);
        await logout();
        setSuccess('회원 탈퇴가 완료되었습니다.');
        setTimeout(() => navigate('/login'), 1000);
      } catch {
        setError('회원 탈퇴 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    });
  };

  // 취소 버튼 처리
  const handleCancel = () => {
    navigate('/main');
  };

  if (!userInfo) {
    return <div>로딩 중...</div>;
  }

  return (
    <div className={styles.profileEditPage}>
      <div className={styles.overlap}></div>
      <div className={styles.centerBox}>
        <div className={styles.backRec}>
          <div className={styles.overlapGroup}>
            <div className={styles.backRectangle} />
          </div>
        </div>

        <div className={styles.textWrapper6}>마이페이지</div>
        <img className={styles.logo} alt="Logo" src={ai4oseLogo} />
        <button className={styles.closeButton} type="button" onClick={handleCancel}>
          ✕
        </button>

        <form onSubmit={handleSubmit}>
          <div className={styles.panel}>
            {/* 프로필 열 */}
            <div className={styles.profileBox}>
              {(() => {
                // 프로필 이미지가 있는지 확인 (미리보기 이미지 또는 서버에서 가져온 이미지)
                const hasRealProfile = hasProfileImage && previewImage && !/default/i.test(previewImage);
                return (
                  <>
              <div className={styles.avatar} onClick={handleImageClick} role="button">
                {previewImage ? (
                  <img
                    className={styles.avatarImage}
                    src={previewImage}
                    alt="프로필 이미지"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = defaultProfile;
                          setHasProfileImage(false);
                          setPreviewImage('');
                    }}
                  />
                ) : (
                  <img className={styles.avatarImage} src={defaultProfile} alt="기본 프로필" />
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
              />
              <div className={styles.avatarButtons}>
                <button type="button" className={styles.smallButton} onClick={handleImageClick}>
                      {hasRealProfile ? '변경' : '등록'}
                </button>
                    {hasRealProfile && (
                  <button type="button" className={styles.smallButton} onClick={handleDeleteImage}>
                    삭제
                  </button>
                )}
              </div>
                  </>
                );
              })()}
            </div>

            {/* 폼 컬럼 */}
            <div className={styles.formCol}>
                             <div className={styles.fieldRow}>
                 <div className={styles.labelBox}>닉네임</div>
                 <div className={styles.inputWrapper}>
                   <input
                     className={styles.inputField}
                     id="nickname"
                     name="nickname"
                     type="text"
                     value={formData.nickname}
                     onChange={handleChange}
                     maxLength={12}
                     required
                   />
                   <button
                     type="button"
                     onClick={handleNicknameCheck}
                     disabled={loading}
                     className={styles.actionButton}
                   >
                     확인
                   </button>
                 </div>
               </div>
                             {nicknameCheckMessage && (
                 <div 
                   className={`${styles.fieldMessage} ${
                     nicknameCheckMessage === '사용 가능한 닉네임입니다.' 
                       ? styles.success 
                       : styles.error
                   }`}
                 >
                   {nicknameCheckMessage}
                 </div>
               )}

              <div className={styles.fieldRow}>
                <div className={styles.labelBox}>이메일</div>
                <div className={styles.inputWrapper}>
                  <input
                    className={styles.inputField}
                    id="email"
                    name="email"
                    type="email"
                    value={userInfo.email}
                    disabled
                  />
                </div>
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.labelBox}>비밀번호</div>
                <div className={styles.inputWrapper}>
                  <input
                    className={styles.inputField}
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={6}
                  />
                </div>
              </div>
              {passwordMessage && <div className={styles.fieldMessage}>{passwordMessage}</div>}

              <div className={styles.fieldRow}>
                <div className={styles.labelBox}>비밀번호 확인</div>
                <div className={styles.inputWrapper}>
                  <input
                    className={styles.inputField}
                    id="passwordConfirm"
                    name="passwordConfirm"
                    type="password"
                    value={formData.passwordConfirm}
                    onChange={handleChange}
                    minLength={6}
                  />
                </div>
              </div>
              {passwordConfirmMessage && <div className={styles.fieldMessage}>{passwordConfirmMessage}</div>}
              {error && <div className={styles.fieldMessage} style={{ color: 'red' }}>{error}</div>}
              {success && (
                <div
                  className={styles.fieldMessage}
                  style={{ color: 'green', whiteSpace: 'pre-line' }}
                >
                  {success}
                </div>
              )}
            </div>
          </div>

          <div className={styles.actions}>
            <button className={styles.primaryButton} type="submit" disabled={loading}>
              {loading ? '처리 중...' : '저장'}
            </button>
            <button className={styles.dangerButton} type="button" onClick={handleDeleteAccount} disabled={loading}>
              회원탈퇴
            </button>
          </div>
        </form>
      </div>
    {showConfirmModal && (
      <ConfirmModal
        message={confirmMessage}
        onConfirm={() => {
          if (confirmAction) confirmAction();
        }}
        onCancel={() => setShowConfirmModal(false)}
        title="확인"
        confirmText="확인"
        cancelText="취소"
      />
    )}
    </div>
  );
};

export default ProfileEditPage;