package com.ssafy;

import jakarta.websocket.*;

import java.net.URI;

@ClientEndpoint
public class WebSocketClient {

    private Session session;

    @OnOpen
    public void onOpen(Session session) {
        System.out.println("✅ 연결됨: " + session.getId());
        this.session = session;

        // 메시지 전송 예시
        sendMessage("안녕 서버!");
    }

    @OnMessage
    public void onMessage(String message) {
        System.out.println("📩 받은 메시지: " + message);
    }

    @OnClose
    public void onClose(Session session, CloseReason closeReason) {
        System.out.println("❌ 연결 종료: " + closeReason.getReasonPhrase());
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        System.out.println("⚠️ 에러: " + throwable.getMessage());
    }

    public void sendMessage(String msg) {
        if (session != null && session.isOpen()) {
            session.getAsyncRemote().sendText(msg);
        }
    }

    public static void main(String[] args) {
        try {
            WebSocketContainer container = ContainerProvider.getWebSocketContainer();
            String uri = System.getenv("SIG_WS_URL"); // ✅ 여기에 상대 서버 주소 입력
            container.connectToServer(WebSocketClient.class, URI.create(uri));
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
