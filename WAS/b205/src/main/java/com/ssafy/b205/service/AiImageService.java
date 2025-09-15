package com.ssafy.b205.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.b205.domain.Keyword;
import com.ssafy.b205.domain.KeywordImage;
import com.ssafy.b205.repository.KeywordImageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.File;
import java.io.FileOutputStream;
import java.sql.Timestamp;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class    AiImageService {

    @Value("${spring.ai.openai.api-key}")
    private String apiKey;

    @Value("${spring.ai.openai.base-url}")
    private String baseUrl;

    private static final String GAME_ROOT = System.getProperty("user.home") + "/game/uploads/";
    private static final String KEYWORD_ROOT = System.getProperty("user.home") + "/game/uploads/dumps/";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    private final KeywordImageRepository keywordImageRepository;

    public String callGptNano() {
        String url = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions";

        // 1. 헤더 설정
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + apiKey); // ✅ 명시적으로 설정

        // 2. 정확한 메시지 구성
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "gpt-4.1-nano");
        requestBody.put("max_tokens", 4096);
        requestBody.put("temperature", 0.3);
        requestBody.put("messages", List.of(
                Map.of("role", "system", "content", "Answer in English"),
                Map.of("role", "user", "content", "Summarize the 2024 total production data.")
        ));

        try {
            // 3. JSON 문자열로 직렬화
            String json = objectMapper.writeValueAsString(requestBody);

            // 4. HttpEntity<String>로 요청 보내기
            HttpEntity<String> request = new HttpEntity<>(json, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);

            // 5. 응답 파싱
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.getBody().get("choices");
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            return (String) message.get("content");

        } catch (JsonProcessingException e) {
            return "JSON 직렬화 오류: " + e.getMessage();
        }
    }

    public String generateAndSaveImage(Keyword keyword, String prompt, String path) {
        String url = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/images/generations";

        // 1. 헤더 설정
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + apiKey);

        Map<String, Object> body = Map.of(
                "model", "dall-e-3",
                "prompt", prompt,
                "n", 1,
                "size", "1024x1024",
                "response_format", "b64_json"
        );
        try {
            String json = objectMapper.writeValueAsString(body);
            HttpEntity<String> request = new HttpEntity<>(json, headers);

            // 3. 요청
            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                throw new RuntimeException("OpenAI 이미지 생성 실패");
            }

            // 4. Base64 디코딩
            Object data = ((List<?>) response.getBody().get("data")).get(0);
            String base64 = (String) ((Map<?, ?>) data).get("b64_json");
            byte[] imageBytes = Base64.getDecoder().decode(base64);

            // 1) 게임 경로 저장  (/game/uploads/{roomId}/{round}/gen_image.png)
            File gameDir = new File(path);
            if (!gameDir.exists()) gameDir.mkdirs();
            File gameFile = new File(gameDir, "gen_image.png");
            try (FileOutputStream fos = new FileOutputStream(gameFile)) {
                fos.write(imageBytes);
            }

            // 2) 키워드 보관 경로 저장  (/uploads/keyword/yyyymmddHHMMss_{keywordId}.png)
            File keywordDir = new File(KEYWORD_ROOT);
            if (!keywordDir.exists()) keywordDir.mkdirs();
            String ts = new java.text.SimpleDateFormat("yyyyMMddHHmmss").format(new java.util.Date());
            String archiveName = ts + "_" + keyword.getKeywordId() + ".png";
            File archiveFile = new File(keywordDir, archiveName);
            try (FileOutputStream fos = new FileOutputStream(archiveFile)) {
                fos.write(imageBytes);
            }

            // 3) DB 저장 (imageUrl은 퍼블릭 경로)
            String publicUrl = "/game/uploads/dumps/" + archiveName;

            KeywordImage ki = new KeywordImage();

            ki.setKeyword(keyword);
            ki.setImageUrl(publicUrl);
            ki.setCreatedAt(new Timestamp(System.currentTimeMillis()));

            keywordImageRepository.save(ki);

            // 호출부에서 쓰는 건 게임 경로라서 그걸 리턴
            return gameFile.getAbsolutePath();

        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        } catch (Exception e) {
            throw new RuntimeException("이미지 저장 실패", e);
        }


    }
}
