package com.ssafy.rest;

import com.ssafy.dto.img.ImageDto;
import com.ssafy.hanlder.ChatWebSocketHandler;
import com.ssafy.room.Room;
import com.ssafy.util.IMGUtil;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Slf4j
@RequiredArgsConstructor
public class ImageController {
    private final WebClient aiWebClient; // WebClient Bean 주입 (아래 주석 참고)

    @Value("${ai.analyze-path:/ai/analyze-session}")
    private String analyzePath;

    //private IMGUtil imgUtil = new IMGUtil();

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(
            @RequestPart("meta") ImageDto dto,
            @RequestPart("imageData") MultipartFile imageFile) {

        if (dto == null) return ResponseEntity.badRequest().body("meta is null");
        if (dto.getRoomId() == null) return ResponseEntity.badRequest().body("roomId is null");
        if (imageFile == null || imageFile.isEmpty()) return ResponseEntity.badRequest().body("image empty");

        log.info("처리 진행");
        Room room = ChatWebSocketHandler.roomMap.get(dto.getRoomId());
        if (room == null) return ResponseEntity.badRequest().body("room is null");
        room.saveImg(dto.getUserId(),imageFile);
        return ResponseEntity.ok("✅ 업로드 완료");
    }

    @PostMapping("/test")
    public ResponseEntity<?> test(@RequestParam("session") String session,@RequestParam("pose_type") String pose_type) {
        MultiValueMap<String, Object> formData = new LinkedMultiValueMap<>();
        formData.add("session",  session);
        formData.add("pose_type", pose_type);

        Map<String, Object> resp = aiWebClient.post()
                .uri(analyzePath) // 예: /ai/analyze-session
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .accept(MediaType.APPLICATION_JSON)
                .body(BodyInserters.fromMultipartData(formData))
                .retrieve()
                .bodyToMono(new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {})
                .onErrorResume(e -> {
                    log.error("FastAPI 호출 실패", e);
                    // 응답 기본 형태 유지(예: ranking 비어있게)
                    return Mono.just(Map.of("ranking", List.of()));
                })
                .block();

        if (resp == null) return ResponseEntity.status(502).body("upstream empty");
        return ResponseEntity.ok(resp);
    }
}
