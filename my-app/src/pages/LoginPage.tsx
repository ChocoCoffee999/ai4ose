import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { loginUser, checkEmailExists } from '../api/auth';
import type { LoginRequest } from '../types/auth';
import { useAuth } from '@/context/auth/useAuth';
import ai4oseLogo from '../assets/ai4ose_logo.png';
import personIcon from '../assets/person_icon.png';
import keyIcon from '../assets/key_icon.png';
import googleIcon from '../assets/google_icon.png';
import greenCharacter from '../assets/캐릭터_초록.png';
import styles from '@/css/LoginPage.module.css';
import LoginPopup from '@/features/LoginPopup';

const LoginPage: React.FC = () => {
  const [form, setForm] = useState<LoginRequest>({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [popupDetail, setPopupDetail] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  // ProtectedRoute에서 전달받은 원래 가려던 페이지 정보
  const from = location.state?.from?.pathname || '/main';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // 이메일 존재 여부 먼저 확인
      const exists = await checkEmailExists(form.email);
      if (!exists) {
        setPopupDetail('가입되지 않은 이메일입니다.');
        return;
      }

      const data = await loginUser(form); // 로그인 성공 시 userId 저장
      setUser({ userId: data.userId, nickname: data.nickname });
      
      // 원래 가려던 페이지로 리다이렉트, 없으면 메인 페이지로
      navigate(from, { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setPopupDetail('비밀번호가 잘못되었습니다.');
      } else {
        setPopupDetail('로그인에 실패했습니다.');
      }
      setError('로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${import.meta.env.VITE_API_URL}/oauth2/authorization/google`;
  };

  return (
    <div className={styles.loginPage}>
      {popupDetail && (
        <LoginPopup
          detail={popupDetail}
          onClose={() => setPopupDetail(null)}
        />
      )}
      <div className={styles.overlap}></div>
      <div className={styles.centerBox}>
        <div className={styles.backRec}>
          <div className={styles.overlapGroup}>
            <div className={styles.backRectangle} />
            <img className={styles.img} alt="Img" src={greenCharacter} />
          </div>
        </div>

        <div className={styles.div} />

        <button className={styles.googleLoginButton} onClick={handleGoogleLogin} disabled={loading}>
          <div className={styles.label}>Sign in with Google</div>
          <img className={styles.icon} alt="Icon" src={googleIcon} />
        </button>

        <button className={styles.goButton} onClick={handleSubmit} disabled={loading}>
          <div className={styles.divWrapper}>
            <div className={styles.textWrapper}>GO</div>
          </div>
        </button>

        <button className={styles.signupButton} onClick={() => navigate('/register')}>
          <div className={styles.overlap2}>
            <div className={styles.rectangle} />
            <div className={styles.textWrapper2}>회원가입</div>
          </div>
        </button>

        <button className={styles.forgetPassword} onClick={() => navigate('/password-reset')}>
          <div className={styles.overlap2}>
            <div className={styles.rectangle} />
            <div className={styles.textWrapper3}>비밀번호 재설정</div>
          </div>
        </button>

        <div className={styles.emailInput}>
          <div className={styles.overlap2}>
            <div className={styles.rectangle2} />
            <input
              ref={emailInputRef}
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="이메일"
              className={styles.textWrapper4}
              style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%' }}
              autoComplete="off"
            />
            <img className={styles.person} alt="Person" src={personIcon} />
          </div>
        </div>

        <div className={styles.passwordInput}>
          <div className={styles.overlap2}>
            <div className={styles.rectangle2} />
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="비밀번호"
              className={styles.textWrapper5}
              style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%' }}
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSubmit(e as unknown as React.FormEvent);
                }
              }}
            />
            <img className={styles.key} alt="Key" src={keyIcon} />
          </div>
        </div>

        <div className={styles.textWrapper6}>로그인</div>

        <img className={styles.logo} alt="Logo" src={ai4oseLogo} />

        <button className={styles.closeButton} onClick={() => navigate('/')}>
          ✕
        </button>
      </div>
    </div>
  );
};

export default LoginPage;
