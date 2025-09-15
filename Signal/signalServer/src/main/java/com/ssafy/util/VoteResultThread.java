package com.ssafy.util;

import com.ssafy.dto.gaming.ResponseAiResultDto;
import com.ssafy.dto.gaming.ResponseCalcuResultDto;
import com.ssafy.dto.gaming.ResponseHumanResultDto;
import com.ssafy.dto.gaming.ResponseRoundDto;
import com.ssafy.game.GamingState;
import com.ssafy.message.enumState.State;
import com.ssafy.room.Room;
import lombok.extern.slf4j.Slf4j;

import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.LongAdder;

@Slf4j
public class VoteResultThread {
    private ExecutorService executor = Executors.newSingleThreadExecutor();
    private float aiPercent = 0.5f; // 0 - 1
    private float humanPercent = 0.5f; // 0 - 1
    private Room room;
    private final int checkTime = 1000; //1초마다 체크 (ms);
    private int maxWaitSeconds = 0;
    private final AtomicBoolean running = new AtomicBoolean(false);
    private boolean isSendValue=false;

    public VoteResultThread(Room room){
        this.room =room;
    }


    public void start(int defaultId) {
        log.info("쓰레드 요청 VoteResult");
        if (!running.compareAndSet(false, true)) return;

        try {
            executor.submit(() -> {
                try {
                    int waited = 0;

                    while (true)
                    {
//                        boolean  isAiResult = room.isIscurAIRoundResult();
//                        boolean  ishumanVote = room.getClients().size()<=room.getTotalVotes().intValue();
//                        log.info("지금 결과 : "+isAiResult+" : "+ishumanVote +" : "+room.getTotalVotes().intValue());
//                        if(isAiResult && ishumanVote){
//                            processNoneHybrid(defaultId);
//                            return;
//                        }
                        Thread.sleep(checkTime); // 0.5초마다 확인
                        waited += checkTime;
                        log.info("시간 측정 : "+waited);
                        if (waited >= maxWaitSeconds * 1000) {
//                            if(isAiResult){
//                                log.info("⚠️ 시간 초과, AI 기준으로 처리");
//                                processOnlyAi(defaultId);
//                            }
//                            else{
//                                log.info("⚠️ 시간 초과, 인간 기준으로 처리");
//                                processOnlyHuman(defaultId);
//                            }
                            processNoneHybrid(defaultId);
                            return;
                        }
                    }
                } catch (InterruptedException e) {
                    throw new RuntimeException(e);
                }finally {
                    log.info("[쓰레드 종료]");
                    running.set(false);
                }
            });
        } catch (RejectedExecutionException e) {
            log.warn("VoteResult 이미 종료된 Executor에 작업 제출 시도", e);
        } catch (Exception e) {
            log.error("쓰레드 제출 에러", e);
        }
    }

    private void processNoneHybrid(int defaultId){
        log.info("noneHybrid 처리");
        room.isAiExpiration = true;
        Map<Integer, Integer> voteMap = getTallySnapshot();
        Map<Integer, Float> aiResultMap = new HashMap<>();
        room.getCurAiRoundResultSnapshot().forEach(r -> aiResultMap.put(r.getId(), r.getRank()));
        Map<Integer, Float> result = new HashMap<>();

        for (var entry : voteMap.entrySet()) {
            int id = entry.getKey();
            int votes = entry.getValue();
            float humanScore = (float) votes / room.getClients().size();
            result.put(id, humanScore);
        }

        for (var entry : aiResultMap.entrySet()) {
            int id = entry.getKey();
            float accuracy = entry.getValue();
            // 이미 존재하는 값에 더하거나, 없으면 새로 넣기
            result.merge(id, accuracy * aiPercent, Float::sum);
        }

        Map.Entry<Integer, Float> maxEntry = result.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .orElse(null);

        ResponseRoundDto response;
        if (maxEntry == null) {
            room.getResultVoteMap().compute(defaultId, (key, val) -> val == null ? 1 : val + 1);
            response = ResponseRoundDto.builder().userId(defaultId).curRound(room.getCurRound()).build();
        } else {
            room.getResultVoteMap().compute(maxEntry.getKey(), (key, val) -> val == null ? 1 : val + 1);
            response = ResponseRoundDto.builder().userId(maxEntry.getKey()).curRound(room.getCurRound()).build();
        }

        if(maxEntry == null){
            //투표수 결과
            responseHumanResult(voteMap , defaultId);
        }
        else {
            responseHumanResult(voteMap , maxEntry.getKey());
        }
        //ai 판단결과
        responseAiResult(aiResultMap);
        result(response);
    }



    private void processOnlyHuman(int defaultId) {
        log.info("Human만 처리");
        room.isAiExpiration = true;
        Map<Integer, Integer> voteMap = getTallySnapshot();
        Map.Entry<Integer, Integer> maxEntry = voteMap.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .orElse(null);

        ResponseRoundDto response;
        log.info("max Entry : "+(maxEntry ==null));
        if (maxEntry == null) {
            room.getResultVoteMap().compute(defaultId, (k, v) -> v == null ? 1 : v + 1);
            response = ResponseRoundDto.builder().userId(defaultId).curRound(room.getCurRound()).build();
        } else {
            room.getResultVoteMap().compute(maxEntry.getKey(), (k, v) -> v == null ? 1 : v + 1);
            response = ResponseRoundDto.builder().userId(maxEntry.getKey()).curRound(room.getCurRound()).build();
        }

        //responseHumanResult(voteMap);
        result(response);
    }

    private void processHybrid(int defaultId) {
        log.info("Hybrid 처리");
        room.isAiExpiration = true;
        Map<Integer, Integer> voteMap = getTallySnapshot();
        Map<Integer, Float> aiResultMap = new HashMap<>();
        room.getCurAiRoundResultSnapshot().forEach(r -> aiResultMap.put(r.getId(), r.getRank()));
        Map<Integer, Float> result = new HashMap<>();
        log.info("투표 수 : "+voteMap.toString());
        log.info("ai 판단 : "+aiResultMap.toString());
        for (var entry : voteMap.entrySet()) {
            int id = entry.getKey();
            int votes = entry.getValue();
            float aiScore = aiResultMap.getOrDefault(id, 0f);
            float humanScore = (float) votes / room.getClients().size();
            float finalScore = aiScore * aiPercent + humanScore * humanPercent;
            result.put(id, finalScore);
        }

        Map.Entry<Integer, Float> maxEntry = result.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .orElse(null);

        ResponseRoundDto response;
        if (maxEntry == null) {
            room.getResultVoteMap().compute(defaultId, (key, val) -> val == null ? 1 : val + 1);
            response = ResponseRoundDto.builder().userId(defaultId).curRound(room.getCurRound()).build();
        } else {
            room.getResultVoteMap().compute(maxEntry.getKey(), (key, val) -> val == null ? 1 : val + 1);
            response = ResponseRoundDto.builder().userId(maxEntry.getKey()).curRound(room.getCurRound()).build();
        }

        //responseHumanResult(voteMap);
        responseAiResult(aiResultMap);
        responseCalcuResult(result);
        result(response);
    }

    private void processOnlyAi(int defaultId) {
        log.info("onlyAi 처리");
        room.isAiExpiration = true;
        Map<Integer, Float> aiResultMap = new HashMap<>();
        room.getCurAiRoundResultSnapshot().forEach(r -> aiResultMap.put(r.getId(), r.getRank()));
        log.info("ai 결과 : {"+aiResultMap.toString()+"}");

        int result =  aiResultMap.entrySet().stream()
                .max(Comparator.<Map.Entry<Integer, Float>>comparingDouble(Map.Entry::getValue)
                        .thenComparing(e -> -e.getKey()))
                .map(Map.Entry::getKey)
                .orElse(defaultId);
        room.getResultVoteMap().compute(result, (k, v) -> v == null ? 1 : v + 1);
        ResponseRoundDto response = ResponseRoundDto.builder().userId(result).curRound(room.getCurRound()).build();

        responseAiResult(aiResultMap);
        result(response);
    }

    private void result(ResponseRoundDto response) {
        room.broadcast(State.ROUND, response, -1, true);
        resetVotes();
        room.setGamingState(GamingState.RESULT);
        room.NextRound();
    }

    public void shutdown() {
        try{
            executor.shutdown();
            log.info("VoteResult shutdown");
        }catch (Exception e){
            log.error("shutdown 에러");
            e.printStackTrace();
        }
    }

    /*
        AI 기반 결과
    */
    public void responseAiResult(Map<Integer, Float> aiResultMap) {
        log.info("AI 결과");
        if( room.getCurAiRoundResultSnapshot() ==null || room.getCurAiRoundResultSnapshot().isEmpty())
            return;
        // 1등(accuracy가 가장 높은 유저 찾기)
        Optional<Map.Entry<Integer, Float>> winner = aiResultMap.entrySet()
                .stream()
                .max(Map.Entry.comparingByValue());

        if (winner.isPresent()) {
            Map.Entry<Integer, Float> entry = winner.get();
            ResponseAiResultDto dto = new ResponseAiResultDto();
            dto.setUserId(entry.getKey());
            dto.setAccuracy(entry.getValue());

            List<ResponseAiResultDto> aiResultDtoList = Collections.singletonList(dto);

            // 1등만 broadcast
            room.broadcast(State.GAME_AIRESULT, aiResultDtoList.get(0), -1, true);
        }
    }

    /*
        사람 기반 결과
     */
    public void responseHumanResult(Map<Integer, Integer> voteMap , int winnerId){
        log.info("인간 결과");
//        List<ResponseHumanResultDto> humanResultDtoList = new ArrayList<>();
//
//        voteMap.forEach((userId, count) -> {
//            ResponseHumanResultDto dto = new ResponseHumanResultDto();
//            dto.setUserId(userId);
//            dto.setCount(count);
//            humanResultDtoList.add(dto);
//        });

        Integer count = voteMap.get(winnerId);
        if (count == null) count = 0;

        ResponseHumanResultDto ddto =  new ResponseHumanResultDto(winnerId , count);
        room.broadcast(State.GAME_HUMANRESULT,ddto,-1,true);
    }
    
    /*
        계산 결과
     */
    public void responseCalcuResult(Map<Integer, Float> resultMap){
        log.info("하이브리드 결과");
        List<ResponseCalcuResultDto> calcuResultDtoList = new ArrayList<>();

        resultMap.forEach((userId, result) -> {
            ResponseCalcuResultDto dto = new ResponseCalcuResultDto();
            dto.setUserId(userId);
            dto.setResult(result);
            calcuResultDtoList.add(dto);
        });

        room.broadcast(State.GAME_CALCURESULT,calcuResultDtoList,-1,true);
    }

    public Map<Integer, Integer> getTallySnapshot() { // 후보별 득표 스냅샷
        Map<Integer, Integer> snap = new HashMap<>();
        room.getTally().forEach((k, v) -> snap.put(k, v.intValue()));
        return snap;
    }

    public void resetVotes() {                 // 라운드 종료 시 초기화
        room.getTally().clear();
        room.getTotalVotes().reset();
    }
}
