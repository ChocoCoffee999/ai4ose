package com.ssafy.util;

import com.ssafy.config.TotalConfig;
import com.ssafy.dto.gaming.ResponseIMGAIDto;
import com.ssafy.dto.gaming.AnalyzeResponse;
import com.ssafy.dto.img.ImageAIDto;
import com.ssafy.dto.img.PoseType;
import com.ssafy.member.Member;
import com.ssafy.room.Room;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
public class ImageProcessThread {
    //여러 요청이 와도 덮어씌워지지 않고,
    //요청이 순서대로 큐에 쌓여 하나씩 처리됩니다.
    private ExecutorService executor = Executors.newSingleThreadExecutor();
    private Room room;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public ImageProcessThread(Room room){
        this.room =room;
    }

    public void start(ImageAIDto dto) {
        if (!running.compareAndSet(false, true)) {
            log.info("아직 처리 진행중입니다. 요청 무시");
            return;
        }

        try{
            executor.submit(() -> {
                try{
                    List<ResponseIMGAIDto> result;
                    if(!TotalConfig.isTest){
                        HttpHeaders headers = new HttpHeaders();
                        headers.setContentType(MediaType.APPLICATION_JSON);
                        RestTemplate restTemplate = new RestTemplate();
                        HttpEntity<ImageAIDto> requestEntity = new HttpEntity<>(dto, headers);
                        ResponseEntity<AnalyzeResponse> response = restTemplate.exchange(
                                TotalConfig.AIURL,
                                HttpMethod.POST,
                                requestEntity,
                                new ParameterizedTypeReference<AnalyzeResponse>() {}
                        );
                        // 결과 처리
                        AnalyzeResponse body = response.getBody();
                        result = new ArrayList<>();
                        if (body != null) {
                            for (ResponseIMGAIDto r : body.getRankings()) {
                                result.add(r);
                            }
                        }
                    }
                    else{
                        // 테스트 코드
                        result = RandomTest();
                    }

                    // 결과 정보 저장해놓기
                    if(!room.isAiExpiration){
                        room.curAiRoundResult = result;
                        room.setIscurAIRoundResult(true);
                    }

                }catch (Exception e){
                    log.error("이미지 처리 프로세스 : "+e.getMessage());
                }finally {
                    running.set(false);
                }
            });
        }catch (RejectedExecutionException e) {
            log.warn("ImageProcess 이미 종료된 Executor에 작업 제출 시도: {}", e);
            // 필요하면 사용자 응답은 OK로 주고, 그냥 이미지 처리는 스킵
        }
        catch (Exception e) {
            e.printStackTrace();
            log.error("error : ImageProcessThread");
        }
    }

    public void shutdown() {
        try{
            executor.shutdown();
            log.info("ImgResult shutdown");
        }catch (Exception e){
            log.error("shutdown 에러");
            e.printStackTrace();

        }
    }

    public List<ResponseIMGAIDto> RandomTest() {
        List<ResponseIMGAIDto> result = new ArrayList<>();
        Random random = new Random();

        for (Member client : room.getClients()) {
            ResponseIMGAIDto dto = new ResponseIMGAIDto();
            dto.setId(client.getId()); // Member의 id
            dto.setRank(random.nextFloat());
            result.add(dto);
        }


        return result;
    }
}
