// src/hooks/useChat.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import type { ChatMessage } from '@/types/chat';
import type {
  TotalMessageRequest,
  TotalMessageResponse,
  RoomMessageRequest,
  RoomMessageResponse,
  WhisperRequest,
  WhisperResponse,
  BadResponse
} from '@/types/wsMessage';
import { useWebSocket } from '@/context/websocket/useWebSocket';
import { useAuth } from '@/context/auth/useAuth';

// type Mode = 'total' | 'room';

export type UseChatOptions =
  | { mode: 'total' }
  | { mode: 'room' };

export function useChat(options: UseChatOptions) {
  const ws = useWebSocket();
  const { user } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0); // 읽지 않은 메시지 개수
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 귓속말 명령어 자동 변환 함수
  const convertWhisperCommand = useCallback((text: string): string => {
    const whisperCommands = ['/r', '/R', '/ㄱ', '/ㄲ', '/귓', '/귓속'];
    
    for (const command of whisperCommands) {
      if (text.startsWith(command + ' ')) {
        // 명령어 부분을 /귓속말로 변환
        return text.replace(command, '/귓속말');
      }
    }
    
    return text;
  }, []);

  // 입력값 설정 함수 (자동 변환 포함)
  const setInputWithConversion = useCallback((value: string) => {
    // 스페이스가 포함되어 있고 귓속말 명령어 패턴이면 자동 변환
    if (value.includes(' ') && value.match(/^\/[rRㄱㄲ귓귓속]\s/)) {
      const convertedValue = convertWhisperCommand(value);
      setInput(convertedValue);
    } else {
      setInput(value);
    }
  }, [convertWhisperCommand]);

  // 읽지 않은 메시지 카운트 초기화 함수
  const markAsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendWhisper = useCallback(
    async (targetNickName: string, message: string) => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/user/find?nickname=${encodeURIComponent(targetNickName)}`);
        if (res.status === 400) throw new Error(`사용자 "${targetNickName}"을(를)s 찾을 수 없습니다.`);
        const data = await res.json();
        const targetId = data.userId;
        if (!targetId) throw new Error('상대방 ID가 없습니다.');

        const whisperPacket: WhisperRequest = {
          type: 'WHISPER',
          data: {
            targetId,
            message,
            nickName: user?.nickname || '알수없음'
          }
        };
        ws?.send(JSON.stringify(whisperPacket));

        setMessages(prev => [
          ...prev,
          { nickName: user?.nickname ?? '나', message: `(To ${targetNickName}) ${message}`, type: 'whisper' }
        ]);
        setInput('');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : '귓속말 전송 중 오류가 발생했습니다.');
        setTimeout(() => setError(null), 3000);
      }
    },
    [ws, user]
  );

  const sendMessage = useCallback(async () => {
    try{
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (!input.trim() || !user?.nickname) return;

    // /귓속말 명령어 처리 (기존 /r과 호환)
    if (input.startsWith('/귓속말 ') || input.startsWith('/r ')) {
      const parts = input.trim().split(' ');
      if (parts.length < 3) {
        setError('귓속말 형식이 올바르지 않습니다. /귓속말 닉네임 메시지');
        return;
      }
      const targetNickName = parts[1];
      const message = parts.slice(2).join(' ');
      await sendWhisper(targetNickName, message);
      return;
    }

    if (options.mode === 'total') {
      const sendData: TotalMessageRequest = {
        type: 'TOTAL_MESSAGE',
        data: { message: input.trim(), nickName: user.nickname }
      };
      ws.send(JSON.stringify(sendData));
      setMessages(prev => [...prev, { nickName: user.nickname, message: input.trim(), type: 'total' }]);
    } else {
      const sendData: RoomMessageRequest = {
        type: 'ROOM_MESSAGE',
        data: {
          message: input.trim(),
          nickName: user.nickname
        }
      };
      ws.send(JSON.stringify(sendData));
      setMessages(prev => [...prev, { nickName: user.nickname, message: input.trim(), type: 'room' }]);
    }

    setInput('');
  } catch(e) {
    console.log(e);
  }
  }, [ws, user, input, sendWhisper, options.mode]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') void sendMessage();
    },
    [sendMessage]
  );

  useEffect(() => {
    if (!ws) return;

    const onMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as
          | TotalMessageResponse
          | RoomMessageResponse
          | WhisperResponse
          | BadResponse;

        if ('state' in msg) {
          if (options.mode === 'total' && msg.state === 'TOTAL_MESSAGE') {
            setMessages(prev => [...prev, { ...msg.data, type: 'total' }]);
            // 내가 보낸 메시지가 아닌 경우에만 읽지 않은 메시지로 카운트
            if (msg.data.nickName !== user?.nickname) {
              setUnreadCount(prev => prev + 1);
            }
          } else if (options.mode === 'room' && msg.state === 'ROOM_MESSAGE') {
            setMessages(prev => [...prev, { ...msg.data, type: 'room' }]);
            // 내가 보낸 메시지가 아닌 경우에만 읽지 않은 메시지로 카운트
            if (msg.data.nickName !== user?.nickname) {
              setUnreadCount(prev => prev + 1);
            }
          } else if (msg.state === 'WHISPER') {
            setMessages(prev => [...prev, { ...msg.data, type: 'whisper' }]);
            // 내가 보낸 메시지가 아닌 경우에만 읽지 않은 메시지로 카운트
            if (msg.data.nickName !== user?.nickname) {
              setUnreadCount(prev => prev + 1);
            }
          } else if (msg.state === 'BAD' && typeof msg.data === 'string') {
            setError(msg.data);
            setTimeout(() => setError(null), 2000);
          }
        }
      } catch {
      }
    };

    ws.addEventListener('message', onMessage);
    return () => ws.removeEventListener('message', onMessage);
  }, [ws, options.mode, user?.nickname]);

  return {
    messages,
    input,
    setInput: setInputWithConversion, // 자동 변환 함수로 교체
    handleKeyDown,
    sendMessage,
    error,
    scrollRef,
    unreadCount, // 읽지 않은 메시지 개수 추가
    markAsRead, // 읽음 표시 함수 추가
  };
}
