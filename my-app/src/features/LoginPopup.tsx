import React from 'react';
import ModalPopup from '@/components/ModalPopup';

type LoginPopupProps = {
  detail: string;
  title?: string;
  headline?: string; // 기본: 로그인에 실패하였습니다.
  onClose: () => void;
};

const LoginPopup: React.FC<LoginPopupProps> = ({ detail, title = '안내창', headline = '로그인에 실패하였습니다.', onClose }) => {
  const content = (
    <>
      {headline}
      <br />
      {detail}
    </>
  );

  return (
    <ModalPopup
      title={title}
      content={content}
      onClose={onClose}
    />
  );
};

export default LoginPopup;


