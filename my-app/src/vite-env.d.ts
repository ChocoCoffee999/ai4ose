/// <reference types="vite/client" />

// 전역 Window에 BGM 인스턴스를 보존하여 HMR 시 중복 재생을 방지
declare global {
  interface Window {
    __bgmHowl?: import('howler').Howl;
  }
  
  // 귓속말 명령어 삽입 이벤트 타입 정의
  interface WindowEventMap {
    'insertWhisperCommand': CustomEvent<{ command: string }>;
  }
}

export {};

// 오디오 관련 Vite 모듈 타입 선언
declare module '*.mp3' {
  const src: string;
  export default src;
}
declare module '*.mp3?url' {
  const src: string;
  export default src;
}