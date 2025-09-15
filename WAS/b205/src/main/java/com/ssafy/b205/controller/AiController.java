package com.ssafy.b205.controller;

import com.ssafy.b205.service.AiImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/ai")
public class AiController {

    private final AiImageService aiImageService;

    @PostMapping("/test")
    public ResponseEntity<String> testGptNano() {
        String response = aiImageService.callGptNano();
        return ResponseEntity.ok(response);
    }

//    public ResponseEntity<String> genAiImage() {
//        String savedPath = aiImageService.generateAndSaveImage("A photo-realistic full-body photo of a single person, showing the emotion of happy\n" +
//                "posing in a way that represents basketball, studio lighting, neutral background.", genPath.toString());
//        return ResponseEntity.ok("이미지 저장 완료: " + savedPath);
//    }
//    @PostMapping("/image")
}