package com.ssafy.message;

import com.ssafy.message.enumState.State;
import lombok.ToString;

import java.util.Map;

@ToString
public class ServerMessage{
    public State type;
    public Map<String, Object> data; // JSON 통신임으로 상관없다
}
