package com.ssafy.config;

import com.ssafy.hanlder.ChatWebSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(new ChatWebSocketHandler(), "/ws") // ws://localhost:8081/ws
                .setAllowedOrigins("*") ;// CORS 허용
    }
}

//ws://localhost:9000/ws