import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RegisterRequest } from '../types/auth';
import { sendAuthCode, verifyAuthCode, registerUser, checkEmailDuplicate, checkNicknameDuplicate } from '../api/auth';
import ai4oseLogo from '../assets/ai4ose_logo.png';
import googleIcon from '@/assets/google_icon.png';
import ghostCharacter from '../assets/캐릭터_노랑.png';
import styles from '@/css/RegisterPage.module.css';

const RegisterPage: React.FC = () => {
  const [formData, setFormData] = useState<RegisterRequest & { authCode: number | '' }>({
    email: '',
    authCode: '',
    password: '',
    passwordConfirm: '',
    nickname: '',
  });
  const [codeSent, setCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const [nicknameChecked, setNicknameChecked] = useState(false);
  const [nicknameCheckMessage, setNicknameCheckMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordConfirmMessage, setPasswordConfirmMessage] = useState('');

  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'authCode') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
      if (name === 'password') {
        if (value.length < 6) {
          setPasswordMessage('비밀번호는 6자 이상이어야 합니다.');
        } else {
          setPasswordMessage('');
        }
        if (formData.passwordConfirm && value !== formData.passwordConfirm) {
          setPasswordConfirmMessage('비밀번호가 일치하지 않습니다.');
        } else {
          setPasswordConfirmMessage('');
        }
      }
      if (name === 'passwordConfirm') {
        if (formData.password !== value) {
          setPasswordConfirmMessage('비밀번호가 일치하지 않습니다.');
        } else {
          setPasswordConfirmMessage('');
        }
      }
      if (name === 'email') {
        setCodeSent(false);
        setEmailVerified(false);
        setError('');
        setSuccess('');
      }
      if (name === 'nickname') {
        setNicknameChecked(false);
        setNicknameCheckMessage('');
      }
    }
  };

  const handleNicknameCheck = async () => {
    setError('');
    setSuccess('');
    setNicknameChecked(false);
    setNicknameCheckMessage('');
    if (formData.nickname.trim().length < 2) {
      setNicknameCheckMessage('닉네임은 2자 이상이어야 합니다.');
      return;
    }
    setLoading(true);
    try {
      const available = await checkNicknameDuplicate(formData.nickname);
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

  const handleSendCode = async () => {
    setError('');
    setSuccess('');
    setCodeSent(false);
    setEmailVerified(false);
    if (!formData.email.includes('@')) {
      setError('올바른 이메일을 입력하세요.');
      return;
    }
    setLoading(true);
    try {
      // 이메일 중복 체크 먼저
      const available = await checkEmailDuplicate(formData.email);
      if (!available) {
        setError('이미 가입된 이메일입니다.');
        setLoading(false);
        return;
      }
      // 중복이 아니면 인증번호 발송
      await sendAuthCode(formData.email);
      setCodeSent(true);
      setSuccess('인증번호를 이메일로 전송했습니다.');
    } catch {
      setCodeSent(false);
      setError('인증번호 전송에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    setError('');
    setSuccess('');
    if (!formData.authCode || formData.authCode <= 0) {
      setError('인증번호를 입력해주세요.');
      return;
    }
    setLoading(true);
    try {
      const verified = await verifyAuthCode(formData.email, formData.authCode);
      if (verified) {
        setEmailVerified(true);
        setSuccess('이메일 인증에 성공했습니다!');
      } else {
        setError('인증번호가 올바르지 않습니다.');
      }
    } catch {
      setError('인증번호 검증 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!emailVerified) {
      setError('이메일 인증을 완료해주세요.');
      return;
    }
    if (!nicknameChecked) {
      setError('닉네임 중복 확인을 완료해주세요.');
      return;
    }
    if (formData.password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    if (formData.password !== formData.passwordConfirm) {
      setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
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

    setLoading(true);
    try {
      await registerUser(formData);
      setSuccess('회원가입을 축하합니다! 1초 뒤에 로그인 페이지로 이동합니다.');
      setTimeout(() => {
        navigate('/login');
      }, 1000);
    } catch {
      setError('회원가입 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid =
    emailVerified &&
    nicknameChecked &&
    formData.password.length >= 6 &&
    formData.password === formData.passwordConfirm &&
    formData.nickname.trim().length >= 2;

  return (
    <div className={styles.registerPage}>
      <div className={styles.overlap}></div>
      <div className={styles.centerBox}>
        <div className={styles.backRec}>
          <div className={styles.overlapGroup}>
            <div className={styles.backRectangle} />
            <img className={styles.img} alt="Ghost" src={ghostCharacter} />
          </div>
        </div>

        <div className={styles.div}>
  {/* 이메일 */}
  <div className={styles.fieldRow}>
    <div className={styles.labelBox}>이메일</div>
    <div className={styles.inputWrapper}>
      <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        className={styles.inputField}
        placeholder="이메일 입력"
        disabled={emailVerified}
        autoComplete="off"
      />
      <button
        type="button"
        onClick={handleSendCode}
        disabled={emailVerified || loading || codeSent}
        className={styles.actionButton}
      >
        인증
      </button>
    </div>
  </div>

  {/* 인증번호 */}
  <div className={styles.fieldRow}>
    <div className={styles.labelBox}>인증번호</div>
    <div className={styles.inputWrapper}>
      <input
        type="number"
        name="authCode"
        value={formData.authCode || ''}
        onChange={handleChange}
        className={styles.inputField}
        placeholder="인증번호 입력"
        disabled={emailVerified || !codeSent}
      />
      <button
        type="button"
        onClick={handleVerifyCode}
        disabled={emailVerified || !codeSent || loading}
        className={styles.actionButton}
      >
        확인
      </button>
    </div>
  </div>

  {/* 비밀번호 */}
  <div className={styles.fieldRow}>
    <div className={styles.labelBox}>비밀번호</div>
    <div className={styles.inputWrapper}>
      <input
        type="password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        className={styles.inputField}
        placeholder="비밀번호 입력"
        autoComplete="off"
      />
    </div>
  </div>

  {/* 비밀번호 확인 */}
  <div className={styles.fieldRow}>
    <div className={styles.labelBox}>비밀번호 확인</div>
    <div className={styles.inputWrapper}>
      <input
        type="password"
        name="passwordConfirm"
        value={formData.passwordConfirm}
        onChange={handleChange}
        className={styles.inputField}
        placeholder="비밀번호 입력"
        autoComplete="off"
      />
    </div>
  </div>

  {/* 닉네임 */}
  <div className={styles.fieldRow}>
    <div className={styles.labelBox}>닉네임</div>
    <div className={styles.inputWrapper}>
             <input
         type="text"
         name="nickname"
         value={formData.nickname}
         onChange={handleChange}
         className={styles.inputField}
         placeholder="닉네임 입력"
         maxLength={12}
         autoComplete="off"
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

</div>

        {/* 하단 가로 버튼: OK / Google */}
        <div className={styles.buttonsRow}>
          <button 
            className={styles.okButtonInline}
            onClick={handleSubmit} 
            disabled={!isFormValid || loading}
          >
            <div className={styles.okButtonText}>확인</div>
          </button>
          <button
            type="button"
            className={styles.googleButton}
            onClick={() => (window.location.href = `${import.meta.env.VITE_API_URL}/oauth2/authorization/google`)}
          >
            <img src={googleIcon} alt="Google" className={styles.googleIcon} />
            <span className={styles.googleLabel}>Google</span>
          </button>
        </div>

        {/* 제목 */}
        <div className={styles.textWrapper6}>회원가입</div>

        {/* 로고 */}
        <img className={styles.logo} alt="Logo" src={ai4oseLogo} />

        {/* 닫기 버튼 */}
        <button className={styles.closeButton} onClick={() => navigate('/login')}>
          ✕
        </button>

        {/* 에러/성공 메시지 */}
        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}
        {success && (
          <div className={styles.successMessage}>
            {success}
          </div>
        )}

      </div>
    </div>
  );
};

export default RegisterPage;
