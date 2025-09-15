package com.ssafy.b205.controller;

import com.ssafy.b205.domain.Keyword;
import com.ssafy.b205.dto.KeywordRequestDto;
import com.ssafy.b205.service.KeywordService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/keyword")
@Tag(name="Keyword Controller ", description = "Keyword CRUD API 엔드포인트")
public class KeywordController {

    private final KeywordService keywordService;

    @GetMapping
    @Operation(summary = "모든 키워드 조회")
    public ResponseEntity<List<Keyword>> getAllKeywords(){
        List<Keyword> keywords = keywordService.getAllKeywords();
        return ResponseEntity.ok(keywords);
    }

    @GetMapping("/random")
    @Operation(summary = "모든 키워드 중 일정 갯수만큼 조회")
    public ResponseEntity<List<Keyword>> getKeywordsByCount(@RequestParam Integer keywordCount){
        List<Keyword> keywords = keywordService.getKeywordsByCount(keywordCount);
        return ResponseEntity.ok(keywords);
    }

    @PostMapping
    @Operation(summary = "키워드 추가")
    public ResponseEntity<Keyword> createKeyword(@RequestBody KeywordRequestDto dto){
        try {
            keywordService.createKeyword(dto);
            return  ResponseEntity.ok().build();
        }catch (Exception e){
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{keywordId}")
    @Operation(summary = "특정 키워드 수정")
    public ResponseEntity<Keyword> updateKeyword(@PathVariable int keywordId, @RequestBody KeywordRequestDto dto){
        try{
            keywordService.updateKeyword(keywordId, dto);
            return ResponseEntity.ok().build();
        }catch (Exception e){
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{keywordId}")
    @Operation(summary = "특정 키워드 삭제")
    public ResponseEntity<Keyword> deleteKeyword(@PathVariable int keywordId){
        try{
            keywordService.deleteKeyword(keywordId);
            return ResponseEntity.ok().build();
        }catch (Exception e){
            return ResponseEntity.badRequest().build();
        }
    }
}
