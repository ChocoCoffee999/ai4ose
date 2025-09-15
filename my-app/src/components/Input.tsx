import React from 'react';

interface InputProps {
  label?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
}

const Input: React.FC<InputProps> = ({ label, value, onChange, type = 'text', placeholder }) => (
  <div>
    {label && <label>{label}</label>}
    <input type={type} value={value} onChange={onChange} placeholder={placeholder} />
  </div>
);

export default Input;
