package com.ssafy.member;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import org.springframework.web.socket.WebSocketSession;

import java.net.Socket;
import java.util.List;
import java.util.Objects;

@Getter
@Setter
@ToString
public class Member {
    private int id;
    private String roomId;
    private boolean isHost;
    private boolean isLogin;
    private boolean isReady;
    private MemberState state;
    private WebSocketSession session;

}
