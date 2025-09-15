package com.ssafy.b205.controller.signal;

import com.ssafy.b205.domain.Keyword;
import com.ssafy.b205.domain.KeywordImage;
import com.ssafy.b205.dto.signal.KeywordResponseDto;
import com.ssafy.b205.enums.PoseType;
import com.ssafy.b205.service.AiImageService;
import com.ssafy.b205.service.KeywordService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/signal")
public class SignalConnectController {

    private final KeywordService keywordService;
    private final AiImageService aiImageService;

    // 룸의 키워드 저장
    public static final Map<String, List<Keyword>> rooms = new ConcurrentHashMap<>();

    // 라운드별 비동기 작업(Future) 추적: roomId -> (roundIndex -> Future)
    private static final Map<String, ConcurrentHashMap<Integer, Future<?>>> roomTasks = new ConcurrentHashMap<>();

    // 비동기 실행자
    private static final ExecutorService EXECUTOR = Executors.newCachedThreadPool();


    // 저장 루트: /game/uploads/{roomId}/{round}/gen_image.png
    private static Path resolveGenPath(String roomId, int round) {
        return Paths.get(System.getProperty("user.home"), "game", "uploads", roomId, String.valueOf(round));
    }

    private static void ensureParentDir(Path p) throws IOException {
        Files.createDirectories(p.getParent());
    }

    private static void copyDumpTo(Path dest, Path genPath) throws IOException {
        ensureParentDir(dest);
        Files.copy(genPath, dest, StandardCopyOption.REPLACE_EXISTING);
    }

    private static boolean isGenerated(Path p) {
        return Files.exists(p);
    }

    @GetMapping("/game")
    public ResponseEntity<List<KeywordResponseDto>> createKeywords(@RequestParam String roomId, @RequestParam Integer roundCount) {
        List<Keyword> value = keywordService.getKeywordsByCount(roundCount);
        rooms.put(roomId, value);
        List<KeywordResponseDto> response = new ArrayList<>();
        for (Keyword keyword : value) {
            response.add(new KeywordResponseDto(keyword.getKeywordName(), keyword.getKeywordType(), keyword.getKeywordImage().get(0).getImageUrl()));
        }
        return ResponseEntity.ok().body(response);
    }

    /*
        시연용 api 룸 이미지 키워드 전송
     */
    @GetMapping("/test/game/ai")
    public ResponseEntity<List<KeywordResponseDto>> createTestKeywordsAI(@RequestParam String roomId, @RequestParam Integer roundCount) throws IOException {
        List<KeywordResponseDto> response = new ArrayList<>();

        for (int i = 0; i < roundCount; i++) {
            int roundIndex = i + 1;
            String publicImageUrl = "/game/uploads/" + roomId + "/" + roundIndex + "/gen_image.png";
            String testImageUrl = "/game/uploads/" + "test" + "/" + roundIndex + "/test_image.png";
            if(roundIndex==1){
                //여기에 1번 덤프
                //이미지 세이브
                copyDumpTo(Path.of(System.getProperty("user.home") + Path.of(publicImageUrl)), Path.of(System.getProperty("user.home") + Path.of(testImageUrl)));
                response.add(new KeywordResponseDto("야구", PoseType.BODY, publicImageUrl));
            }
            else if(roundIndex==2){
                //여기에 2번 덤프
                //이미지 세이브
                copyDumpTo(Path.of(System.getProperty("user.home") + Path.of(publicImageUrl)), Path.of(System.getProperty("user.home") + Path.of(testImageUrl)));
                response.add(new KeywordResponseDto("개발자", PoseType.BODY, publicImageUrl));
            }
        }
        
        return ResponseEntity.ok(response);
    }

    /**
     * /game/ai
     * - 룸 저장 및 키워드 랜덤 저장
     * - 첫 키워드는 덤프 이미지 사용(동기)
     * - 두 번째 키워드부터 AI 이미지 비동기 생성 시작
     * - 저장 경로: /game/uploads/{roomId}/{round}/gen_image.png
     */
    @GetMapping("/game/ai")
    public ResponseEntity<List<KeywordResponseDto>> createKeywordsAI(@RequestParam String roomId, @RequestParam Integer roundCount) {
        List<Keyword> keywords = keywordService.getKeywordsByCount(roundCount);
        rooms.put(roomId, keywords);

        // 라운드 작업 맵 초기화
        roomTasks.putIfAbsent(roomId, new ConcurrentHashMap<>());
        ConcurrentHashMap<Integer, Future<?>> taskMap = roomTasks.get(roomId);

        List<KeywordResponseDto> response = new ArrayList<>();

        for (int i = 0; i < keywords.size(); i++) {
            Keyword kw = keywords.get(i);
            int roundIndex = i + 1;

            Path genPath = resolveGenPath(roomId, roundIndex);

            try {
                if (roundIndex == 1) {
                    copyDumpTo(Path.of(genPath + "/gen_image.png"), Path.of(System.getProperty("user.home") + Path.of(kw.getKeywordImage().get(0).getImageUrl())));
                } else {
                    Future<?> f = EXECUTOR.submit(() -> {
                        try {
                            ensureParentDir(genPath);

                            aiImageService.generateAndSaveImage(kw, kw.getKeywordPrompt(), genPath.toString());
                        } catch (Exception e) {
                            e.printStackTrace();
                        }
                    });
                    taskMap.put(roundIndex, f);
                }
            } catch (Exception e) {
                e.printStackTrace();
            }

            String publicImageUrl = "/game/uploads/" + roomId + "/" + roundIndex + "/gen_image.png";
            response.add(new KeywordResponseDto(kw.getKeywordName(), kw.getKeywordType(), publicImageUrl));
        }

        return ResponseEntity.ok(response);
    }

    @GetMapping("/game/loading")
    public ResponseEntity<?> loading(@RequestParam String roomId, @RequestParam Integer round) {
        int roundIndex = round - 1;
        Path genPath = Path.of(resolveGenPath(roomId, round) + "/gen_image.png");
        try {
            if (!isGenerated(genPath)) {
                // 이미지가 아직 생성되지 않았다면 덤프로 대체
                copyDumpTo(Path.of(genPath + "/gen_image.png"), Path.of(System.getProperty("user.home") + Path.of(rooms.get(roomId).get(roundIndex).getKeywordImage().get(0).getImageUrl())));

                // 해당 라운드 작업이 있으면 취소
                ConcurrentHashMap<Integer, Future<?>> taskMap = roomTasks.get(roomId);
                if (taskMap != null) {
                    Future<?> f = taskMap.remove(round);
                    if (f != null) {
                        f.cancel(true); // 인터럽트 시도
                    }
                }
            }
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("loading 처리 중 오류가 발생했습니다.");
        }
    }

    @GetMapping("/game/end")
    public ResponseEntity<?> endGame(@RequestParam String roomId) {
        try {
            rooms.remove(roomId);

            ConcurrentHashMap<Integer, Future<?>> taskMap = roomTasks.remove(roomId);
            if (taskMap != null) {
                // 남아 있는 모든 라운드 작업 취소
                for (Map.Entry<Integer, Future<?>> e : taskMap.entrySet()) {
                    Future<?> f = e.getValue();
                    if (f != null && !f.isDone()) {
                        f.cancel(true);
                    }
                }
                taskMap.clear();
            }

            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/keyword")
    public ResponseEntity<List<Keyword>> getKeyword(@RequestParam String roomId) {
        if (rooms.containsKey(roomId)) {
            return ResponseEntity.ok().body(rooms.get(roomId));
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}
