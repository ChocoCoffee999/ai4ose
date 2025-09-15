export interface ChatSocket {
  message: string;
  nickName: string;
}

export interface ChatMessage extends ChatSocket {
  type: 'room' | 'whisper' | 'total';
}