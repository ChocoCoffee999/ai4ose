package com.ssafy.room;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.config.TotalConfig;
import com.ssafy.dto.gaming.ResponseIMGAIDto;
import com.ssafy.dto.gaming.ResponseKeywordAndImageDto;
import com.ssafy.dto.gaming.ResponseResultDto;
import com.ssafy.dto.img.ImageAIDto;
import com.ssafy.dto.img.ImagePathDto;
import com.ssafy.dto.img.PoseType;
import com.ssafy.dto.img.ResponseImageDto;
import com.ssafy.dto.room.ResponseGameReadyDto;
import com.ssafy.error.RoomFullException;
import com.ssafy.game.GamingState;
import com.ssafy.member.Member;
import com.ssafy.message.ResponseServerMessage;
import com.ssafy.message.enumState.State;
import com.ssafy.rest.RestAPI;
import com.ssafy.util.IMGUtil;
import com.ssafy.util.ImageProcessThread;
import com.ssafy.util.VoteResultThread;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.socket.TextMessage;

import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.LongAdder;
import java.util.stream.Collectors;

//제목 , 비번 , 토론시간 , 라운드 시간

@Getter
@Slf4j
@ToString
@Setter
// Room 클래스: 참가자 관리 및 브로드캐스트 기능
public class Room {
    private final String roomId;
    //방 정보
    private String title;
    private String password = ""; // 방 비밀 번호
    private int discussionTime; // 토론 시간
    private int maxRounds; // 라운드 시간
    private int maxMemberCount; // 참여 가능한 인원 수
    //
    // 쓰레드
    private final VoteResultThread voteResultThread;
    private final ImageProcessThread imageProcessThread;
    //
    //타이머 관련
    RoomTimer roomTimer;
    private final Set<Integer> checkSet = ConcurrentHashMap.newKeySet();
    //
    //이미지 관련
    private IMGUtil imgUtil = new IMGUtil();
    //
    //게임 관련
    private int readyCount=0;
    private boolean isProgress = false;
    private GamingState gamingState; //어떤 진행 상태인지 (이미지 모음 , 토론 , 투표 , 결과발표 , 종료)
    private List<ResponseKeywordAndImageDto> gameKeywordAndImg = new ArrayList<>();
    private int loadingCount=0;
    private int pictualTime=10; //(sec)
    private int curRound=1;
    //gameReady 관련
    private final Set<Integer> readySet = new HashSet<>(); // 동시성 컬렉션이 아니므로 락으로 보호// 진행중 여부
    //
    // gameStart 관련
    private boolean isNaviagtion=false;
    //
    //loading set 관련
    private final AtomicBoolean started = new AtomicBoolean(false);
    private final AtomicBoolean isExecuteLoading   = new AtomicBoolean(false);
    //
    //save Img 관련
    private final AtomicBoolean isExecuteSaveImage = new AtomicBoolean(false);
    private int expectedCount; // 라운드 시작 시 clients.size() 스냅샷
    private final Set<Integer> received = ConcurrentHashMap.newKeySet();
    private final ConcurrentMap<Integer, ImagePathDto> imageMap = new ConcurrentHashMap<>();
    private final AtomicInteger imageCount = new AtomicInteger(0);
    private final AtomicBoolean done = new AtomicBoolean(false);
    //
    // 투표 관련
    private final LongAdder totalVotes = new LongAdder();                  // 전체 유효표 수
    private final ConcurrentHashMap<Integer, LongAdder> tally = new ConcurrentHashMap<>();
    //
    private volatile boolean iscurAIRoundResult;
    public boolean isAiExpiration = true; // ai 전송에 대한 결과를 받는게 만료 되었을 경우
    public List<ResponseIMGAIDto> curAiRoundResult = new ArrayList<>();
    public List<ResponseIMGAIDto> getCurAiRoundResultSnapshot() {
        return new ArrayList<>(curAiRoundResult);
    }
    ConcurrentHashMap<Integer, Integer> resultVoteMap = new ConcurrentHashMap<>();
    //
    private final Set<Member> clients = ConcurrentHashMap.newKeySet();
    private final ObjectMapper mapper = new ObjectMapper();

    public Room(String roomId , String title , String password , int discussionTime , int maxRounds) {
        this.roomId = roomId;
        this.title = title;
        if(password !=null){
            this.password = password;
        }
        this.discussionTime = discussionTime*60;
        this.maxRounds = maxRounds;
        maxMemberCount = 7;
        this.roomTimer = new RoomTimer(this);
        this.voteResultThread = new VoteResultThread(this);
        this.imageProcessThread = new ImageProcessThread(this);
        isProgress=false;
    }

    public void setPassword(String value){
        System.out.println(value);
        if(value !=null){
            this.password = value;
        }
        else{
            this.password = "";
            System.out.println(value);
        }
    }

    /*
        게임 준비 (동기화 준비)
     */
    public void gameReady(Member member, boolean isReady) {
        boolean changed = false;
        int snapshot;
        log.info(member.getId()+" : "+isReady+" : "+isProgress);
        synchronized (this) {
            if (isProgress) return; // 진행중이면 무시 (락 안에서 판정)

            int id = member.getId();
            boolean wasReady = readySet.contains(id);

            if (isReady && !wasReady) {
                readySet.add(id);
                member.setReady(true);
                changed = true;
            } else if (!isReady && wasReady) {
                readySet.remove(id);
                member.setReady(false);
                changed = true;
            }

            if (!changed) return; // 상태 변화 없으면 굳이 방송 X
            readyCount = readySet.size();
            snapshot = readyCount; // 락 밖에서 쓸 스냅샷
        }

        // 무거운 작업/네트워크 I/O는 락 밖에서
        ResponseGameReadyDto response = ResponseGameReadyDto.builder()
                .roomId(roomId)
                .userId(member.getId())
                .userId(member.getId())
                .ready(isReady)
                .readyCount(snapshot)
                .build();
        broadcast(State.GAME_READY, response, -1, true);
    }

    /*
        게임 시작
     */
    public void gameStart(int memberId){

        try{
            List<ResponseKeywordAndImageDto> response;
            //이미지경로에 대한 폴더 생성
            imgUtil.imgaeFolderCreate(roomId,maxRounds);
            if(title.equals("시연방")){
                response =  RestAPI.requestTestGameStart(roomId,maxRounds);
            }
            else if(!TotalConfig.isTest){
                response =  RestAPI.requestGameStart(roomId,maxRounds);
            }
            else{
                response = new ArrayList<>();
                for(int i=0;i<maxRounds;i++){
                    response.add(ResponseKeywordAndImageDto.builder()
                            .keywordName("하이"+i)
                            .poseType(PoseType.FULL_BODY)
                            .ImagePath("바이"+i)
                            .build());
                }
            }

            isProgress=true;
            //초기화
            curRound=1;
            loadingCount=0;
            readyCount=0;
            gameKeywordAndImg = response;
            for(var m:clients){
                m.setReady(false);
            }
            readySet.clear();
            broadcast(State.GAME_NAVIGATION ,"안내창",-1,true );
            roomTimer.waitThenRun(5,()->{
                broadcast(State.GAME_START , "게임 시작" , -1 , true);
                gameLoadingSet();
            });
        }catch (Exception e){
            log.info("에러 입니다. "+e.getMessage());
            isProgress=false;
            throw new RuntimeException("에러");
        }
    }

    private void gameLoadingSet(){
        if(!TotalConfig.isTest)
            RestAPI.requestLoading(roomId,curRound);
        log.info("실행 게임 로딩 : "+gameKeywordAndImg.get(curRound-1).toString());
        broadcast(State.GAME_KEYWORD_IMGPATH , gameKeywordAndImg.get(curRound-1),-1,true);
        iscurAIRoundResult=false;
        curAiRoundResult.clear();
        started.set(false);
        gamingState = GamingState.LOADING;
        //타이머 실행
        kickOutSet(this::excuteLoading, "excuteLoading");

    }

    /*
        게임 로딩
        키워드가 공개 되고 시간이 필요할 타이밍이 되면 패킷을 받음 (전부 로딩 시간이 다름으로)
     */
    public void gameLoading(int userId) {
        boolean trigger = false;

        synchronized (this) {
            if (!checkSet.add(userId)) return;
            checkSet.add(userId);
            if (checkSet.size() >= clients.size() && started.compareAndSet(false, true)) {
                // 여기서는 트리거만 결정
                trigger = true;
            }
        }

        if (trigger) {
            kickOutCancle();     // I/O/브로드캐스트/스케줄 등은 락 밖
            excuteLoading();
        }
    }


    private void excuteLoading(){
        if(clients.isEmpty())
            return;

        if (!isExecuteLoading.compareAndSet(false, true)) return;
        try{
            log.info("excuteLoading 실행");
            clearKickOut();
            roomTimer.waitThenRun(1,this::IMGTimeCheck);
        }catch (Exception e){
            isExecuteLoading.set(false);
            throw e;
        }
    }

    private void IMGTimeCheck(){
        gamingState = GamingState.IMAGE_TIME;
        isExecuteLoading.set(false);

        roomTimer.CountdownMessage(pictualTime,()-> {
            gamingState = GamingState.IMAGE_SAVE;
            this.expectedCount = clients.size();
            kickOutSet(this::excuteSaveImage, "excuteSaveImage");
        } , State.KEYWORDTIME);
    }


    // 이미지 모을 때 (모아서 보냄)
    public void saveImg(int memberId, MultipartFile img) {
        // 중복 업로드 방지: 최초 add 에서만 true
        if (received.add(memberId)) {
            ImagePathDto dto = imgUtil.imageSave(img, roomId, curRound, memberId);
            imageMap.put(memberId, dto);
            checkSet.add(memberId);

            int now = imageCount.incrementAndGet();

            // 정확히 기대 인원에 도달했을 때, 단 한 번만 실행
            if (now >= expectedCount && done.compareAndSet(false, true)) {
                log.info("클라이언트 수(스냅샷) : {}", expectedCount);
                kickOutCancle();
                excuteSaveImage();
            }
        } else {
            // 필요 시: 같은 memberId가 다시 보낸 경우 덮어쓰기만
            imageMap.compute(memberId, (k, v) -> imgUtil.imageSave(img, roomId, curRound, memberId));
        }
    }


    /*
        이미지가 모일 경우 실행할 함수
     */
    private void excuteSaveImage(){
        if(clients.isEmpty())
            return;
        if (!isExecuteSaveImage.compareAndSet(false, true)) return;

        try{
            log.info("excuteSaveImage 실행 !!!");
            //클리어 로직
            clearKickOut();
            //이미지 처리 쓰레드
            ImageAIDto imageAIDto = ImageAIDto.builder()
                    .roomId(roomId)
                    .poseType(gameKeywordAndImg.get(curRound-1).getPoseType()) // 라운드는 0부터
                    .round(curRound)
                    .build();
            imageProcessThread.start(imageAIDto);
            isAiExpiration = false;
            List<ResponseImageDto> dtoList = new ArrayList<>();
            for (Map.Entry<Integer, ImagePathDto> entry : imageMap.entrySet()) {
                int userId = entry.getKey();
                String imagePath = entry.getValue().getUploadUrlPath();
                dtoList.add(new ResponseImageDto(userId, imagePath));
            }
            broadcast(State.IMG , dtoList , -1 , true);
            //초기화
            imageMap.clear();
            done.set(false);
            received.clear();
            imageCount.set(0);
            //wait 2초
            roomTimer.waitThenRun(2,this::discussionTimeCheck);
        }catch (Exception e){
            isExecuteSaveImage.set(false);
            throw e;
        }

    }

    /*
        토론시간 타이머
     */
    private void discussionTimeCheck() {
        if(clients.isEmpty())
            return;
        isExecuteSaveImage.set(false);
        log.info("discussionTime : "+discussionTime +" : "+TotalConfig.isTest+" : "+discussionTime);
        gamingState = GamingState.DISCUSSION;
        roomTimer.CountdownMessage(TotalConfig.isTest ? discussionTime/60 :  discussionTime, ()-> {
            log.info("excuteVote 실행 !!!");
            gamingState = GamingState.VOTE;
            excuteVote();
        }, State.DISCUSSIONTIME);
    }


    //투표 시 (모아서 보냄)
    /*
       Vote 쓰레드에서 한꺼번에 처리
    */
    public void vote(int selectId) {
        // 무효/기권 처리
        if (selectId == 0) return;

        totalVotes.increment();
        tally.computeIfAbsent(selectId, k -> new LongAdder()).increment();
    }

    /*
        투표 카운트가 모일 경우 실행할 함수
     */
    private void excuteVote(){
        if(clients.isEmpty())
            return;

        //첫번째 멤버 꺼내기 (방장 우승 - 에러 기반 제어)
        Member first = clients.iterator().next();

        //clearKickOut();
        voteResultThread.start(first.getId());
    }

    public void NextRound() {
        //라운드 수가 남았다면 이동
        log.info("라운드 이동 시작");
        //imageDelete();
        if(curRound<maxRounds)
        {
            curRound++;
            loadingCount=0;
            roomTimer.waitThenRun(3,this::gameLoadingSet);
        }
        else{
            //최종 결과 발표 1 , 2 , 3 등
            List<Map.Entry<Integer, Integer>> resultList = getResultVotes();
            List<ResponseResultDto> result = new ArrayList<>();
            for(int i=0;i<resultList.size();i++){
                var entry = resultList.get(i);
                result.add(ResponseResultDto.builder()
                        .userId(entry.getKey())
                        .resultCount(entry.getValue())
                        .build());
            }

            log.info("결과값 확인 : "+result.toString());

            broadcast(State.RESULT , result , -1,true);
            roomTimer.waitThenRun(7,()-> {
                gamingState = GamingState.END;
                //게임 종료
                gameEnd();
            });
        }
    }

    //게임 종료
    private void gameEnd(){
        //이미지 삭제
        for(int i=1;i<=curRound;i++){
            System.out.println(i);
            imgUtil.removeDirectoryRound(i);
        }
        //값 초기화

        if(!TotalConfig.isTest)
            RestAPI.requestGameEnd(roomId);

        gameKeywordAndImg.clear();
        isProgress=false;
        resultVoteMap.clear();
    }

    public void addClient(Member member) {
        if(clients.size()>=maxMemberCount){
            log.info("더이상 참가 불가능 합니다.");
            throw new RoomFullException();
        }

        clients.add(member);
    }

    public void removeClient(Member member) {
        clients.remove(member);
    }

    public void maxUsersChange(int memberId , int maxUsers) {
        maxMemberCount = maxUsers;
        broadcast(State.ROOM_MAX_MEMBER_CHANGE , maxUsers , memberId ,false);
    }

    public<T> void broadcast(State state ,T dto,  int senderId , boolean isMy) {
        ObjectMapper mapper = new ObjectMapper();
        log.info("브로드 캐스트 전송 : "+dto.toString());
        for (Member member : clients) {
            try {
                if (member.getSession() == null || !member.getSession().isOpen()) {
                    log.warn("⚠️ 세션이 닫혔거나 null임 (전송 생략)");
                    continue;
                }
                // 나한테도 보낼거 아니면 보내는 사람은 제외
                if (!isMy && member.getId() == senderId) continue;
                ResponseServerMessage<T> response = new ResponseServerMessage<>(state, dto);
                String json = mapper.writeValueAsString(response);
                if (member.getSession() != null && member.getSession().isOpen()) {
                    member.getSession().sendMessage(new TextMessage(json));
                }
            } catch (IOException e) {
                System.out.println("브로드캐스트 실패 - " + member.getId() + ": " + e.getMessage());
            } catch (Exception e){
                log.info("브로드캐스트 전송 에러");
                //e.printStackTrace();
            }
        }
    }

    public List<Map.Entry<Integer, Integer>> getResultVotes() {
        return resultVoteMap.entrySet()
                .stream()
                .sorted((e1, e2) -> e2.getValue().compareTo(e1.getValue())) // value 내림차순
                .limit(3) // 최대 3개까지만
                .collect(Collectors.toList());
    }

    private void kickOutSet(Runnable runnable , String excuteName){
        roomTimer.kickWithTimeout(checkSet , runnable , excuteName);
    }

    private void kickOutCancle(){
        clearKickOut();
        roomTimer.cancelKick();
    }

    private void clearKickOut(){
        checkSet.clear();
    }
    
    /*
     룸 떠남
     */
    public void leaveRoom(Member member){
        broadcast(State.ROOM_LEAVE ,"방을 떠났습니다.",-1,true);
        removeClient(member);
    }
    
    /*
     룸 삭제
     */
    public void deleteRoom() {
        log.info("💣 [Room 삭제] roomId: {}", roomId);

        // 2. 타이머 취소
        roomTimer.shutdown(); // ✨ 필요 시 추가로 만들어야 함

        // 4. 이미지 처리 쓰레드 종료 요청 (필요하면 인터럽트)
        imageProcessThread.shutdown(); // 필요 시 interrupt 플래그 등 추가

        // 5. 투표 처리 쓰레드 종료 요청
        voteResultThread.shutdown(); // 필요 시 추가

        // 7. 게임 상태 초기화
        gameKeywordAndImg.clear();
        curAiRoundResult.clear();
        tally.clear();
        totalVotes.reset();
        resultVoteMap.clear();
        //디렉토리 삭제
        imgUtil.removeDirectory();
        checkSet.clear();

        isProgress = false;
        gamingState = GamingState.END;
    }

    /*
     주석 이유 : 해당하는 close는 소켓이 끊길 경우 실행되며, 게임 진행중에 카운트가 차지 않는 에러를 해결하려고 했다.
     하지만, 카운트다운 아웃이 되면 자동으로 해당 사람을 강퇴하며 진행하는 기능을 만들었고,
     만약 3명의 게임에 2명이 완료를 하고 한명이 안되었을때 그 한명이 이 close를 실행하면 다음 실행함수가 두개 실행되버린다.
     */
    // 종료 로직
    /*
    public void close(Member member){
//        if(gamingState == GamingState.DISCUSSION || gamingState ==GamingState.RESULT
//            || gamingState == GamingState.IMAGE_TIME){
//            return;
//        }
        if(isProgress){
            // 클라이언트의 사이즈가 1일 경우 leave를 통해 방을 폭파시킬 것 임으로 나가기 처리한다.
            if(clients.size()==1)
                return;

            if(gamingState==GamingState.IMAGE_SAVE){
                saveImg(member.getId(),null);
            }
            else if(gamingState==GamingState.VOTE){
                vote(member.getId(),0);
            }
            else if(gamingState==GamingState.LOADING){
                gameLoading(member.getId());
            }
        }
//        else{
//            if(member.isReady()){
//                member.setReady(false);
//                readyCount--;
//            }
//        }

        log.info("종료되었습니다.");
    }
     */

}
