// 토글 상태 관리

import { useState } from 'react';
import { useClickOutside } from './useClickOutside';

type ToggleState = {
  [key: string]: boolean;
};

type UseToggleManagerProps = {
  initialStates?: ToggleState;
  selectors?: string[];
};

export const useToggleManager = ({ 
  initialStates = {}, 
  selectors = ['.toggleButton', '.togglePanel'] 
}: UseToggleManagerProps = {}) => {
  const [toggleStates, setToggleStates] = useState<ToggleState>(initialStates);

  // 특정 토글 열기
  const openToggle = (toggleName: string) => {
    setToggleStates(prev => ({
      ...prev,
      [toggleName]: true
    }));
  };

  // 특정 토글 닫기
  const closeToggle = (toggleName: string) => {
    setToggleStates(prev => ({
      ...prev,
      [toggleName]: false
    }));
  };

  // 특정 토글 토글
  const toggle = (toggleName: string) => {
    setToggleStates(prev => ({
      ...prev,
      [toggleName]: !prev[toggleName]
    }));
  };

  // 특정 토글만 열고 나머지는 닫기 (같은 토글 클릭 시 토글)
  const openOnly = (toggleName: string) => {
    setToggleStates(prev => {
      // 같은 토글을 클릭한 경우 토글 (열려있으면 닫기, 닫혀있으면 열기)
      if (prev[toggleName]) {
        const newStates = { ...prev };
        newStates[toggleName] = false;
        return newStates;
      }
      
      // 다른 토글을 클릭한 경우 해당 토글만 열고 나머지는 닫기
      const newStates = Object.keys(prev).reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {} as ToggleState);
      newStates[toggleName] = true;
      return newStates;
    });
  };

  // 모든 토글 닫기
  const closeAll = () => {
    setToggleStates(prev => {
      const newStates = { ...prev };
      Object.keys(newStates).forEach(key => {
        newStates[key] = false;
      });
      return newStates;
    });
  };

  // 외부 클릭 시 모든 토글 닫기
  useClickOutside({
    onOutsideClick: closeAll,
    selectors
  });

  return {
    toggleStates,
    openToggle,
    closeToggle,
    toggle,
    openOnly,
    closeAll
  };
};
