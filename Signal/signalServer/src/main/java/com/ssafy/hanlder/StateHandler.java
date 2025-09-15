package com.ssafy.hanlder;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.config.TotalConfig;
import com.ssafy.dto.freind.*;
import com.ssafy.dto.gaming.LoadingDto;
import com.ssafy.dto.gaming.VoteDto;
import com.ssafy.dto.message.ChatingMessage;
import com.ssafy.dto.message.WhisperMessage;
import com.ssafy.dto.room.*;
import com.ssafy.dto.user.RoomUserChangeDto;
import com.ssafy.dto.user.UserDto;
import com.ssafy.dto.user.UserReadyDto;
import com.ssafy.error.RoomFullException;
import com.ssafy.member.Member;
import com.ssafy.member.MemberState;
import com.ssafy.message.ResponseServerMessage;
import com.ssafy.message.enumState.State;
import com.ssafy.room.Room;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
public class StateHandler {

    @Getter
    private final Member member;
    private final ObjectMapper mapper = new ObjectMapper();

    public StateHandler(Member member, Object ignored) {
        this.member = member;
    }


    public void login(Map<String, Object> data, WebSocketSession session) {
        int memberId = (int) data.get("userId");
        //중복 허용
        //        if(ChatWebSocketHandler.allClients.containsKey(memberId)){
//            sendRequest(session, State.LOGIN, "해당하는 아이디가 접속중입니다.");
//            return;
//        }

        member.setId(memberId);
        member.setState(MemberState.ONLINE);
        member.setSession(session);
        member.setLogin(true);
        ChatWebSocketHandler.allClients.put(memberId, member);
        sendRequest(session, State.LOGIN, "로그인");
    }

    public void logOut(WebSocketSession session)throws IOException {
        sendRequest(session, State.LOGOUT, "로그아웃 완료");
        session.close();
    }

    public void joinRoom(Map<String, Object> data, WebSocketSession session) {
        try{
            JoinRoomDto dto = mapper.convertValue(data, JoinRoomDto.class);
            String roomId = dto.getRoomId();
            Room room = ChatWebSocketHandler.roomMap.get(dto.getRoomId());
            if (room == null) {
                log.error("들어갈 방이 없습니다.");
                sendRequest(session, State.INFORMATION, "들어갈 방이 없습니다.");
                return;
            }

            if(!room.getPassword().equals(dto.getPassword()==null?"":dto.getPassword())){
                log.info("비밀번호가 잘못되었습니다.");
                sendRequest(session, State.INFORMATION, "비밀번호가 잘못되었습니다.");
                return;
            }

            //TODO : 방이 게임중입니다.
            if(room.isProgress()){
                sendRequest(session, State.INFORMATION, "게임중입니다.");
            }
            else{
                room.addClient(member);
                member.setRoomId(roomId);
                member.setState(MemberState.WAITING);
                ResponseJoinRoomDto response = ResponseJoinRoomDto.builder()
                        .roomId(roomId)
                        .title(room.getTitle())
                        .password(room.getPassword())
                        .readyCount(room.getReadyCount())
                        .discussionTime(room.getDiscussionTime()/60)
                        .maxRounds(room.getMaxRounds())
                        .maxMemberCount(room.getMaxMemberCount())
                        .memberReads(room.getClients().stream()
                                .map(m -> new UserReadyDto(m.getId(), m.isReady()))
                                .collect(Collectors.toList()))
                        .members(room.getClients().stream()
                                .map(m -> new UserDto(m.getId(), m.isHost()))
                                .collect(Collectors.toList()))
                        .build();

                sendRequest(session, State.ROOM_JOIN, response);
            }


        }catch (RoomFullException e){
            log.info("인원수가 다 차서 방에 못들어갑니다.");
            sendRequest(session, State.INFORMATION, "인원수가 다 차서 방에 못들어갑니다.");
        }
    }

    public void createRoom(Map<String, Object> data, WebSocketSession session) {
        CreateRoomDto dto = mapper.convertValue(data, CreateRoomDto.class);
        String roomId;
        if(TotalConfig.isTest)
        {
            roomId = "123456";
        }
        else
        {
            roomId = UUID.randomUUID().toString();
        }
        Room room = new Room(roomId, dto.getTitle() , dto.getPassword()
                , dto.getDiscussionTime() , dto.getMaxRounds());
        System.out.println("룸정보 보기 : "+room.toString());
        ChatWebSocketHandler.roomMap.put(roomId, room);
        room.addClient(member);
        member.setRoomId(roomId);
        member.setState(MemberState.WAITING);
        member.setHost(true);
        ResponseJoinRoomDto response = ResponseJoinRoomDto.builder()
                .roomId(roomId)
                .title(room.getTitle())
                .password(room.getPassword())
                .discussionTime(room.getDiscussionTime()/60)
                .readyCount(room.getReadyCount())
                .maxRounds(room.getMaxRounds())
                .maxMemberCount(room.getMaxMemberCount())
                .memberReads(room.getClients().stream()
                        .map(m -> new UserReadyDto(m.getId(), m.isReady()))
                        .collect(Collectors.toList()))
                .members(room.getClients().stream()
                        .map(m -> new UserDto(m.getId(), m.isHost()))
                        .collect(Collectors.toList()))
                .build();
        sendRequest(session, State.ROOM_JOIN, response);
    }

    public void RoomList(WebSocketSession session) {
        List<ResponseRoomInfoDto> roomList = ChatWebSocketHandler.roomMap.values().stream()
                .map(r -> ResponseRoomInfoDto.builder()
                        .roomId(r.getRoomId())
                        .password(r.getPassword())
                        .discussionTime(r.getDiscussionTime()/60)
                        .title(r.getTitle())
                        .maxRounds(r.getMaxRounds())
                        .inProgress(r.isProgress())
                        .maxMemberCount(r.getMaxMemberCount())
                        .members(
                            r.getClients().stream()
                                    .map(m -> new UserDto(m.getId(), m.isHost()))
                                    .collect(Collectors.toList())
                        )
                        .build()
                )
                .collect(Collectors.toList());

        for(var i : roomList){
            System.out.println("방목록 : "+i.toString());
        }

        if(roomList.isEmpty()){
            sendRequest(session, State.INFORMATION, "방목록이 없습니다.");
            return;
        }

        sendRequest(session, State.ROOM_LIST, roomList);
    }



    public void changeRoom(Map<String, Object> data,WebSocketSession session) {
        RoomChangeDto dto = mapper.convertValue(data, RoomChangeDto.class);
        log.info("change 룸 dto : "+dto.toString());
        if (member.getRoomId() != null) {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            room.setTitle(dto.getTitle());
            room.setPassword(dto.getPassword());
            room.setDiscussionTime(dto.getDiscussionTime()*60);
            room.setMaxRounds(dto.getMaxRounds());
            ResponseRoomChangeDto response = ResponseRoomChangeDto.builder()
                            .title(room.getTitle())
                            .password(room.getPassword())
                            .discussionTime(room.getDiscussionTime()/60)
                            .maxRounds(room.getMaxRounds()).build();

            //변경한 사람
            sendRequest(session, State.INFORMATION, "변경되었습니다.");
            //BROADCAST
            room.broadcast(State.ROOM_CHANGE , response , member.getId(), false);
        }
        else{
            sendRequest(session, State.INFORMATION, "들어가져있는 방이 없습니다.");
        }
    }

    public void maxUser(Map<String, Object> data, WebSocketSession session) {
        int maxUsers = (int)data.get("maxMembers");
        if (member.getRoomId() != null) {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            room.maxUsersChange(member.getId(), maxUsers);
        }
    }

    public void kickRoom(Map<String, Object> data, WebSocketSession session) {
        var dto = mapper.convertValue(data, KickRoomDto.class);
        Member target =  ChatWebSocketHandler.allClients.get(dto.getUserId());
        if (target.getRoomId() != null) {
            Room room = ChatWebSocketHandler.roomMap.get(target.getRoomId());
            room.removeClient(target);
            boolean isReady = target.isReady();
            //BROADCAST
            RoomUserChangeDto response = RoomUserChangeDto.builder()
                    .id(target.getId())
                    .isHost(false)
                    .isLeave(true).build();
            room.broadcast(State.ROOM_USER , response , target.getId() ,false);
            sendRequest(session ,State.ROOM_KICK , "추방했습니다.");
            //추방당한 사람에게 메세지
            sendRequest(target.getSession() ,State.ROOM_KICK , "추방당했습니다.");
            if(isReady){
                room.gameReady(member, false);
            }

            target.setRoomId(null);
            target.setState(MemberState.ONLINE);
        }
        else{
            sendRequest(session, State.INFORMATION, "들어가져있는 방이 없습니다.");
        }

    }

    public void leaveRoom(WebSocketSession session , boolean close)
    {
        if (member.getRoomId() != null) {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            if (room == null) {
                System.out.println("map에 룸이 없습니다.");
                throw new RuntimeException();
            }

            room.leaveRoom(member);

            //룸의 사이즈별 판별 1일 경우 나갈 시 방 삭제
            if(room.getClients().isEmpty()){
                room.deleteRoom();
                member.setHost(false);
                member.setReady(false);
                ChatWebSocketHandler.roomMap.remove(member.getRoomId());
                if(!close)
                    sendRequest(session, State.ROOM_DELETE, "방이 삭제되었습니다.");
            }
            else{
                //아닐 경우 방 떠나기
                boolean isHost = member.isHost();
                boolean isReady = member.isReady();
                //BROADCAST
                RoomUserChangeDto response = RoomUserChangeDto.builder()
                        .id(member.getId())
                        .isHost(false)
                        .isLeave(true).build();
                room.broadcast(State.ROOM_USER , response , member.getId() ,false);

                member.setHost(false);
                //해당 사람이 호스트였을 경우
                if(isHost){
                    //랜덤으로 새로운 호스트를 뽑기
                    int size = room.getClients().size();
                    Random random = new Random();
                    int randomIndex = random.nextInt(size);

                    List<Member> clientList = new ArrayList<>(room.getClients());
                    Member selectedMember = clientList.get(randomIndex);
                    selectedMember.setHost(true);
                    RoomUserChangeDto responseHost = RoomUserChangeDto.builder()
                            .id(selectedMember.getId())
                            .isHost(true)
                            .isLeave(false).build();
                    room.broadcast(State.ROOM_USER , responseHost , member.getId() ,false);
                }

                if(isReady){
                    room.gameReady(member, false);
                }
            }
            member.setRoomId(null);
            member.setState(MemberState.ONLINE);
        }
        else{
            if(!close)
                sendRequest(session, State.INFORMATION, "들어가져있는 방이 없습니다.");
        }
    }

    public void sendMessageToRoom(Map<String, Object> data, WebSocketSession session) {
        if (member.getRoomId() == null){
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
            return;
        }
        try {
            String message = (String)data.get("message");
            String nickName = (String)data.get("nickName");
            ChatingMessage chat = ChatingMessage.builder()
                    .message(message)
                    .nickName(nickName).build();
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            if (room != null) {
                room.broadcast(State.ROOM_MESSAGE , chat , member.getId(),false);
            }
            else{
                sendRequest(session, State.BAD, "접속한 방이 없습니다.");
            }
        } catch (Exception e)
        {
            sendRequest(session, State.BAD, "방 메시지 전송 실패");
        }
    }

    public void sendMessageToAll(Map<String, Object> data, WebSocketSession session) {
        try {
            String message = (String) data.get("message");
            String nickName = (String) data.get("nickName");

            ChatingMessage chat = ChatingMessage.builder()
                    .nickName(nickName)
                    .message(message)
                    .build();

            sendBroadRequest(State.TOTAL_MESSAGE, chat);
        } catch (Exception e) {
            sendRequest(session, State.BAD, "전체 메시지 전송 실패");
        }
    }


    public void sendWhisperMessage(Map<String, Object> data, WebSocketSession session) {
        try {
            int targetId = (int)data.get("targetId");
            String message = (String) data.get("message");
            String nickName = (String) data.get("nickName");

            Member target = ChatWebSocketHandler.allClients.get(targetId);
            if (target == null){
                sendRequest(session, State.BAD, "상대가 없습니다.");
                return;
            }

            WhisperMessage whisper = WhisperMessage.builder()
                    .nickName(nickName)
                    .message(message)
                    .build();
            sendRequest(target.getSession(), State.WHISPER, whisper);
        } catch (Exception e) {
            sendRequest(session, State.BAD, "귓속말 전송 실패");
        }
    }
    
    /*
     게임 시작
     */
    public void gameStart(WebSocketSession session) {
        member.setState(MemberState.GAMING);
        if(member.getRoomId()==null){
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
        }
        else
        {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            if(room.getClients().size()-1 != room.getReadyCount()){
                sendRequest(session , State.INFORMATION , "모두 준비가 되지 않았습니다.");
                return;
            }
            //broadCast

            room.gameStart(member.getId());
        }
    }
    
    /*
     게임 준비 (준비상태 true , 아닐경우 false)
     */
    public void gameReady(WebSocketSession session , Map<String, Object> data) {
        if(member.getRoomId()==null){
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
        }
        else{
            var dto = mapper.convertValue(data, GameReadyDto.class);
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());

//            ResponseGameReadyDto response = ResponseGameReadyDto.builder()
//                    .userId(dto.getUserId())
//                    .ready(dto.isReady()).build();
            room.gameReady(member , dto.isReady());
        }
    }

    public void friendInvte(WebSocketSession session, Map<String, Object> data) {
        var dto = mapper.convertValue(data, FriendInvteDto.class);
        Member target = ChatWebSocketHandler.allClients.get(dto.getTargetId());
        if(target == null){
            sendRequest(session, State.BAD, "타겟 멤버가 오프라인입니다");
        }

        sendRequest(target.getSession() , State.FRIEND_INVITE , ResponseFriendInvteDto.builder()
                .inviteId(dto.getInviteId())
                .nickName(dto.getNickName())
                .build());
    }

    public void friendPermit(WebSocketSession session, Map<String, Object> data) {
        try{
            var dto = mapper.convertValue(data, FriendPermitDto.class);
            Member targetRoom = ChatWebSocketHandler.allClients.get(dto.getInviteId());
            Room room = ChatWebSocketHandler.roomMap.get(targetRoom.getRoomId());

            if(!room.getPassword().equals(dto.getPassword()==null?"":dto.getPassword())){
                log.info("비밀번호가 잘못되었습니다.");
                sendRequest(session, State.INFORMATION, "비밀번호가 잘못되었습니다.");
                return;
            }

            room.addClient(member);
            member.setRoomId(room.getRoomId());
            member.setState(MemberState.WAITING);

            ResponseJoinRoomDto response = ResponseJoinRoomDto.builder()
                    .roomId(room.getRoomId())
                    .title(room.getTitle())
                    .password(room.getPassword())
                    .readyCount(room.getReadyCount())
                    .discussionTime(room.getDiscussionTime()/60)
                    .maxRounds(room.getMaxRounds())
                    .maxMemberCount(room.getMaxMemberCount())
                    .memberReads(room.getClients().stream()
                            .map(m -> new UserReadyDto(m.getId(), m.isReady()))
                            .collect(Collectors.toList()))
                    .members(room.getClients().stream()
                            .map(m -> new UserDto(m.getId(), m.isHost()))
                            .collect(Collectors.toList()))
                    .build();

            sendRequest(session, State.ROOM_JOIN, response);
        }catch (RoomFullException e){
            log.info("인원수가 다 차서 방에 못들어갑니다.");
            sendRequest(session, State.INFORMATION, "인원수가 다 차서 방에 못들어갑니다.");
        }
    }

    public void freindList(WebSocketSession session, Map<String, Object> data) {
        Object obj = data.get("friendIds");
        List<Integer> friendsId = new ArrayList<>();

        // JSON 배열을 안전하게 int 리스트로 변환
        if (obj instanceof List<?>) {
            for (Object o : (List<?>) obj) {
                if (o instanceof Number) {
                    friendsId.add(((Number) o).intValue());
                }
            }
        }

        List<Freind> friends = new ArrayList<>();
        for (int id : friendsId) {
            Member m = ChatWebSocketHandler.allClients.get(id);
            Freind f = new Freind();
            f.setId(id);
            f.setState(m != null ? m.getState() : MemberState.OFFLINE);

            friends.add(f);
        }

        sendRequest(session, State.FRIEND_LIST, friends);
    }

    public void freindFollow(WebSocketSession session, Map<String, Object> data) {
        try{
            FollowFreindDto dto = mapper.convertValue(data, FollowFreindDto.class);
            Member target = ChatWebSocketHandler.allClients.get(dto.getTargetId());
            if(target == null){
                sendRequest(session, State.BAD, "상대가 접속해있지 않습니다.");
                return;
            }
            else if(target.getState() != MemberState.WAITING){
                sendRequest(session, State.BAD, "해당 방에 접속이 불가능 합니다.");
                return;
            }

            Room room =  ChatWebSocketHandler.roomMap.get(target.getRoomId());
            if (room != null) {

                if(!room.getPassword().equals(dto.getPassword()==null?"":dto.getPassword())){
                    log.info("방 비밀번호가 잘못되었습니다.");
                    sendRequest(session, State.INFORMATION, "방 비밀번호가 잘못되었습니다.");
                    return;
                }

                room.addClient(member);
                member.setState(MemberState.WAITING);
                member.setRoomId(room.getRoomId());
                //조인 룸처럼 수정
                ResponseJoinRoomDto response = ResponseJoinRoomDto.builder()
                        .roomId(room.getRoomId())
                        .title(room.getTitle())
                        .password(room.getPassword())
                        .readyCount(room.getReadyCount())
                        .discussionTime(room.getDiscussionTime()/60)
                        .maxMemberCount(room.getMaxMemberCount())
                        .maxRounds(room.getMaxRounds())
                        .memberReads(room.getClients().stream()
                                .map(m -> new UserReadyDto(m.getId(), m.isReady()))
                                .collect(Collectors.toList()))
                        .members(room.getClients().stream()
                                .map(m -> new UserDto(m.getId(), m.isHost()))
                                .collect(Collectors.toList()))
                        .build();

                sendRequest(session, State.ROOM_JOIN, response);
            }
            else{
                log.error("들어갈 방이 없습니다");
                sendRequest(session, State.INFORMATION, "들어갈 방이 없습니다.");
            }
        }catch (RoomFullException e){
            log.info("인원수가 다 차서 방에 못들어갑니다.");
            sendRequest(session, State.INFORMATION, "인원수가 다 차서 방에 못들어갑니다.");
        }
    }

    public void gameLoading(WebSocketSession session, Map<String, Object> data) {
        var dto = mapper.convertValue(data, LoadingDto.class);
        if (member.getRoomId() == null) {
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
        } else {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            room.gameLoading(dto.getUserId());
        }
    }

    public void vote(WebSocketSession session, Map<String, Object> data) {
        var vote = mapper.convertValue(data, VoteDto.class);
        if(member.getRoomId()==null){
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
        }
        else
        {
            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
            room.vote(vote.getUserId());
        }
    }

    public void roomPasswordCheck(Map<String, Object> data, WebSocketSession session) {
        var friend = mapper.convertValue(data, PasswordCheckRoomDto.class);
        Member friendMember = ChatWebSocketHandler.allClients.get(friend.getTargetId());
        if(friendMember.getRoomId()==null){
            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
        }
        else
        {
            Room room = ChatWebSocketHandler.roomMap.get(friendMember.getRoomId());
            ResponsePasswordCheckRoomDto response = ResponsePasswordCheckRoomDto.builder()
                    .isPassword(room.getPassword().equals("")?false:true)
                    .build();
            sendRequest(session,State.ROOM_PASSWORD,response);
        }
    }

//    public void imageReceive(WebSocketSession session, Map<String, Object> data) {
//        var dto =mapper.convertValue(data, ImageDto.class);
//        System.out.println(dto.toString());
//        if(member.getRoomId()==null){
//            sendRequest(session, State.BAD, "접속한 방이 없습니다.");
//        }
//        else
//        {
//            Room room = ChatWebSocketHandler.roomMap.get(member.getRoomId());
//            room.saveImg(member.getId(),dto.getImageData());
//        }
//    }

    public void badRequest(WebSocketSession session) {
        sendRequest(session, State.BAD, "잘못된 요청입니다.");
    }

    public <T> void sendRequest(WebSocketSession session, State state, T data) {
        try {
            if (session == null || !session.isOpen()) {
                log.warn("⚠️ 세션이 닫혔거나 null임 (전송 생략)");
                return;
            }

            //synchronized (session) {  // 🔒 이 session 객체에 대해 lock 걸기

                log.info(LocalDateTime.now() + " : " + state + " : " + data.toString());
                ResponseServerMessage<T> packet = new ResponseServerMessage<>(state, data);
                String json = mapper.writeValueAsString(packet);
                session.sendMessage(new TextMessage(json)); // ✅ 동기화된 환경에서 전송
            //}
        } catch (IOException e) {
            System.out.println("❌ 메시지 전송 실패 (" + (member != null ? member.getId() : "unknown") + ")");
            e.printStackTrace();
        } catch (Exception e) {
            System.out.println("잘못된 에러 (" + (member != null ? member.getId() : "unknown") + "): " + e.getMessage());
            //e.printStackTrace();
        }
    }

    public <T> void sendBroadRequest(State state, T data) {
        try {
            ResponseServerMessage<T> packet = new ResponseServerMessage<>(state, data);
            String json = mapper.writeValueAsString(packet);
            for (Member m : ChatWebSocketHandler.allClients.values()) {
                if (m.getId()!= member.getId()) {
                    m.getSession().sendMessage(new TextMessage(json));
                }
            }
        } catch (IOException e) {
            System.out.println("❌ 전체 메시지 전송 실패");
        }
    }



}
