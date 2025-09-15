package com.ssafy.room;

import com.ssafy.game.GamingState;
import com.ssafy.hanlder.ChatWebSocketHandler;
import com.ssafy.member.Member;
import com.ssafy.message.enumState.State;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
public class RoomTimer {

    private ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    private ScheduledExecutorService timeOut = Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> kickTask;
    private final Room room;
    private int kickOutTime = 30;
    private boolean isKickOutProcess=false;

    public RoomTimer(Room room){
        this.room = room;
    }

    /*
    시간 재는 타이머 (카운트 broadCast)
    */
    public void CountdownMessage(int seconds, Runnable onFinish , State timeState) {
        log.info("타임아웃 시작");
        final int[] timeLeft = { seconds };
        AtomicBoolean isSucess = new AtomicBoolean(false);
        ScheduledFuture<?> countdownTask = scheduler.scheduleAtFixedRate(() -> {
            if (timeLeft[0] <= 0) {
                if(onFinish != null && !isSucess.get()){
                    log.info(seconds+" 실행됨");
                    isSucess.set(true);
                    onFinish.run();
                }
                     // 다음 단계로
            } else {
                room.broadcast(timeState,timeLeft[0], -1, true);
                timeLeft[0]--;
                log.info("시간 : "+timeLeft[0]);
            }
        }, 0, 1, TimeUnit.SECONDS);

        // 종료 예약 (onFinish 실행 후 스케줄러 정리)
        scheduler.schedule(() -> countdownTask.cancel(false), seconds + 1, TimeUnit.SECONDS);
    }


    /*
      시간 재는 타이머
     */
    public void waitThenRun(int seconds, Runnable onFinish) {
        log.info("wait Time : " + seconds);

        scheduler.schedule(
                onFinish != null ? onFinish : () -> log.info("waitThenRun 종료됨 (onFinish 없음)"),
                seconds, TimeUnit.SECONDS
        );
    }

    public void waitThenRun(long delayMillis, Runnable onFinish) {
        log.info("wait Time (ms): " + delayMillis);
        scheduler.schedule(
                onFinish != null ? onFinish : () -> log.info("waitThenRun 종료됨 (onFinish 없음)"),
                delayMillis, TimeUnit.MILLISECONDS
        );
    }

    /*
     사용자 요청 fail (소켓 강퇴 시스템)
     */
    public void kickWithTimeout(Set<Integer> member , Runnable runnable ,String excuteName) {
        try{
            if(isKickOutProcess)
                return;

            isKickOutProcess=true;
            log.info("[강퇴 타이머 시작] 10초 후 강퇴 예정 {}",LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")));
            log.info("[excute 함수명]"+excuteName);
            kickTask = timeOut.schedule(() -> {
                log.info("⏱️ [실행 시각] {}", LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")));
                if(room.getGamingState() != GamingState.LOADING && room.getGamingState() !=GamingState.IMAGE_SAVE ){
                    log.info("스테이스 상 처리 안해도 된다.");
                    return;
                }

                log.info("있는 사람 : "+member.toString());
                for (Member m : room.getClients()) {
                    int memberId = m.getId();
                    if (!member.contains(memberId)) {
                        log.info("⏰ [강퇴] 투표하지 않은 유저 ID: {}", memberId);
                        // 이 유저만 제거
                        //room.close(m);
                        // 유저 방에서 추방
                        var handler =  ChatWebSocketHandler.sessionHandlerMap.get(m.getSession().getId());
                        handler.leaveRoom(m.getSession(),false);
                    }
                }
                //Action
                runnable.run();
                isKickOutProcess=false;
            }, kickOutTime, TimeUnit.SECONDS);
        }catch (Exception e){
            log.error(e.getMessage());
            e.printStackTrace();
        }

    }
    
    /*
     강퇴 취소
     */
    public void cancelKick() {
        if (kickTask != null && !kickTask.isDone()) {
            kickTask.cancel(false);
            log.info("강퇴 예약 취소 완료");
        } else {
            log.info("강퇴 예약이 없거나 이미 완료됨");
        }
        isKickOutProcess=false;
        kickTask = null;
    }

    public void shutdown() {
        log.info("🧹 [RoomTimer 종료] 타이머 스레드 정리 시작");

        // kickTask 종료
        cancelKick();

        // scheduler 종료
        if (!scheduler.isShutdown()) {
            scheduler.shutdown();
            log.info("🧹 scheduler shutdown 완료");
        }

        // timeOut 종료
        if (!timeOut.isShutdown()) {
            timeOut.shutdown();
            log.info("🧹 timeOut shutdown 완료");
        }
    }

}
