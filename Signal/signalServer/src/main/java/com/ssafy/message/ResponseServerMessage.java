package com.ssafy.message;

import com.ssafy.message.enumState.State;

public class ResponseServerMessage<T> {
    public State state;
    public T data;

    public ResponseServerMessage(State state , T data) {
        this.data = data;
        this.state = state;
    }
}
