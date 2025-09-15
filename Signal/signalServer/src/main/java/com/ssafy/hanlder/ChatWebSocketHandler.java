package com.ssafy.hanlder;

import com.fasterxml.jackson.core.JsonParseException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.member.Member;
import com.ssafy.member.MemberState;
import com.ssafy.message.ServerMessage;
import com.ssafy.message.enumState.State;
import com.ssafy.room.Room;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private static final ObjectMapper mapper = new ObjectMapper();

    public static final ConcurrentHashMap<String, Room> roomMap = new ConcurrentHashMap<>();
    public static final ConcurrentHashMap<Integer, Member> allClients = new ConcurrentHashMap<>();

    public static final ConcurrentHashMap<String, StateHandler> sessionHandlerMap = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        System.out.println("✅ WebSocket 연결됨: " + session.getId());
        Member member = new Member();
        member.setSession(session); // Member 객체에 WebSocketSession 연결

        StateHandler stateHandler = new StateHandler(member, null); // 기존 구조에 맞춰 null 넘김 또는 구조 수정
        sessionHandlerMap.put(session.getId(), stateHandler);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        StateHandler handler = null;
        try {
            String raw = message.getPayload();
            handler = sessionHandlerMap.get(session.getId());
            if (handler == null){
                handler.sendRequest(session, State.BAD, "핸들러 생성 에러");
                return;
            }

            ServerMessage msg = mapper.readValue(raw.trim(), ServerMessage.class);
            log.info(msg.toString());


            if (msg.type != State.LOGIN && !handler.getMember().isLogin()) {
                handler.sendRequest(session, State.INFORMATION, "로그인이 안되어있습니다.");
                return;
            }

            switch (msg.type) {
                case LOGIN -> handler.login(msg.data, session);
                case LOGOUT -> handler.logOut(session);
                case ROOM_JOIN -> handler.joinRoom(msg.data, session);
                case ROOM_CREATE -> handler.createRoom(msg.data, session);
                case ROOM_KICK -> handler.kickRoom(msg.data,session);
                case ROOM_LIST -> handler.RoomList(session);
                case ROOM_CHANGE -> handler.changeRoom(msg.data,session);
                case ROOM_MAX_MEMBER_CHANGE -> handler.maxUser(msg.data,session);
                case ROOM_LEAVE -> handler.leaveRoom(session,false);
                case FRIEND_INVITE -> handler.friendInvte(session,msg.data);
                case FRIEND_INVITE_PERMIT -> handler.friendPermit(session,msg.data);
                case TOTAL_MESSAGE -> handler.sendMessageToAll(msg.data, session);
                case ROOM_MESSAGE -> handler.sendMessageToRoom(msg.data, session);
                case WHISPER -> handler.sendWhisperMessage(msg.data , session);
                case ROOM_PASSWORD -> handler.roomPasswordCheck(msg.data , session);
                case GAME_START -> handler.gameStart(session);
                case GAME_READY-> handler.gameReady(session , msg.data);
                case GAME_LOADING-> handler.gameLoading(session , msg.data);
                case FRIEND_LIST -> handler.freindList(session, msg.data);
                case FRIEND_FOLLOW->handler.freindFollow(session, msg.data);
                case VOTE->handler.vote(session, msg.data);
                //case IMG->handler.imageReceive(session, msg.data);
                default -> handler.badRequest(session);
            }
        }
        catch (JsonProcessingException e){
            log.error("파싱이 잘못되었습니다. : {}", e.getMessage(), e);
            if(handler !=null)
                //handler.sendRequest(session, State.BAD, "파싱이 잘못되었습니다.");
                handler.sendRequest(session, State.BAD, e.getMessage());
        }
        catch (NullPointerException e) {
            log.error("매개변수가 잘못되었습니다. : {}", e.getMessage(), e);
            if(handler !=null)
                //handler.sendRequest(session, State.BAD, "매개변수가 잘못되었습니다.");
                handler.sendRequest(session, State.BAD, e.getMessage());
        }
        catch (Exception e) {
            log.error("잘못된 요청: {}", e.getMessage(), e);
            if(handler !=null)
                //handler.sendRequest(session, State.BAD, "잘못된 요청");
                handler.sendRequest(session, State.BAD, e.getMessage());
        }

    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        log.info("❌ 연결 종료: " + session.getId());
        StateHandler handler = sessionHandlerMap.remove(session.getId());
        if (handler != null) {
            //멤버 호출
            Member member = handler.getMember();
            if(member.getRoomId() !=null){
                // 룸에서 제거 절차
                //Room room  =roomMap.get(member.getRoomId());
                //방 나감
                //room.close(member);
                handler.leaveRoom(session,true);
            }
            //클라이언트 제거
            member.setState(MemberState.OFFLINE);
            member.setLogin(false);
            allClients.remove(member.getId());
        }
        sessionHandlerMap.remove(session.getId());
    }
}
