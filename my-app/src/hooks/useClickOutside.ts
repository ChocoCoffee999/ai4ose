// 토글 외부 클릭 로직
import { useEffect } from 'react';

type UseClickOutsideProps = {
  onOutsideClick: () => void;
  selectors?: string[];
};

export const useClickOutside = ({ onOutsideClick, selectors = ['.toggleButton', '.togglePanel'] }: UseClickOutsideProps) => {
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // 지정된 선택자들 중 하나라도 클릭된 요소가 포함되어 있는지 확인
      const isInsideTarget = selectors.some(selector => 
        target.closest(selector)
      );
      
      // 타겟 영역 밖을 클릭했을 때만 콜백 실행
      if (!isInsideTarget) {
        onOutsideClick();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onOutsideClick, selectors]);
};
