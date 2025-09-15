package com.ssafy.error;

public class RoomFullException extends RuntimeException {
  public RoomFullException() {
    super("더 이상 참가할 수 없습니다.");
  }

  public RoomFullException(String message) {
    super(message);
  }
}

