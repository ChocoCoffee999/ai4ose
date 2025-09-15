// src/components/common/Button.tsx
import React from 'react';
import styles from '@/css/Button.module.css';

interface FakeButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'danger' | 'ghost';
  type?: 'button' | 'submit' | 'reset';
}

const FakeButton: React.FC<FakeButtonProps> = ({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
}) => {
  const className = `${styles.button} ${variant && styles[variant]}`;

  return (
    <button className={className} onClick={onClick} type={type}>
      {children}
    </button>
  );
};

export default FakeButton;
