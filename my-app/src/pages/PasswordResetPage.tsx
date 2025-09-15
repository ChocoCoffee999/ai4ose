import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PasswordResetRequest } from '../types/auth';
import { 
  checkEmailExists,
  sendAuthCode, 
  verifyAuthCode, 
  resetPassword 
} from '../api/auth';
import ai4oseLogo from '../assets/ai4ose_logo.png';
import ghostCharacter from '../assets/캐릭터_노랑.png';
import styles from '@/css/PasswordResetPage.module.css';

const PasswordResetPage: React.FC = () => {
  const [formData, setFormData] = useState<PasswordResetRequest>({
    email: '',
    authCode: '',
    password: '',
    passwordConfirm: '',
  });
  const [emailChecked, setEmailChecked] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const navigate = useNavigate();

  // 입력값 변경 핸들러
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'authCode') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
      if (name === 'email') {
        // 이메일 변경 시 초기화
        setEmailChecked(false);
        setCodeSent(false);
        setEmailVerified(false);
        setError('');
        setSuccess('');
      }
      if (name === 'password' || name === 'passwordConfirm') {
        setError('');
        setSuccess('');
      }
    }
  };

  // 이메일 확인 + 인증번호 전송 (통합)
  const handleCheckAndSend = async () => {
    setError('');
    setSuccess('');
    if (!formData.email.includes('@')) {
      setError('올바른 이메일을 입력하세요.');
      return;
    }
    setLoading(true);
    try {
      const exists = await checkEmailExists(formData.email);
      if (!exists) {
        setEmailChecked(false);
        setCodeSent(false);
        setError('가입되지 않은 이메일입니다.');
        return;
      }
      setEmailChecked(true);
      await sendAuthCode(formData.email);
      setCodeSent(true);
      setSuccess('인증번호를 이메일로 전송했습니다.');
    } catch {
      setError('인증번호 전송에 실패했습니다.');
      setCodeSent(false);
    } finally {
      setLoading(false);
    }
  };

  // 인증번호 검증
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
        setEmailVerified(false);
        setError('인증번호가 올바르지 않습니다.');
      }
    } catch {
      setEmailVerified(false);
      setError('인증번호 검증 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 비밀번호 재설정 제출
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!emailChecked) {
      setError('이메일 확인을 완료해주세요.');
      return;
    }
    if (!emailVerified) {
      setError('이메일 인증을 완료해주세요.');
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

    setLoading(true);
    try {
      await resetPassword(formData);
      setSuccess('비밀번호가 재설정되었습니다. 1초 후 로그인 페이지로 이동합니다.');
      setTimeout(() => {
        navigate('/login');
      }, 1000);
    } catch {
      setError('비밀번호 재설정 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled =
    loading ||
    !emailChecked ||
    !emailVerified ||
    formData.password.length < 6 ||
    formData.password !== formData.passwordConfirm;

  return (
    <div className={styles.passwordResetPage}>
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
                onClick={handleCheckAndSend}
                disabled={loading || emailVerified || codeSent}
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
                disabled={!emailChecked || emailVerified || !codeSent}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={handleVerifyCode}
                disabled={!emailChecked || emailVerified || !codeSent || loading}
                className={styles.actionButton}
              >
                확인
              </button>
            </div>
          </div>

          {/* 새 비밀번호 */}
          <div className={styles.fieldRow}>
            <div className={styles.labelBox}>새 비밀번호</div>
            <div className={styles.inputWrapper}>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={styles.inputField}
                placeholder="새 비밀번호 입력"
                minLength={6}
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
                placeholder="비밀번호 확인"
                minLength={6}
                autoComplete="off"
              />
            </div>
          </div>
        </div>

        {/* OK 버튼 */}
        <button 
          className={styles.okButton}
          onClick={handleSubmit} 
          disabled={isSubmitDisabled}
        >
          <div className={styles.okButtonText}>확인</div>
        </button>

        {/* 제목 */}
        <div className={styles.textWrapper6}>비밀번호 재설정</div>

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

export default PasswordResetPage;
