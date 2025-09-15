package com.ssafy.b205.service;

import com.ssafy.b205.domain.Keyword;
import com.ssafy.b205.dto.KeywordRequestDto;
import com.ssafy.b205.repository.KeywordImageRepository;
import com.ssafy.b205.repository.KeywordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class KeywordService {

    private final KeywordRepository keywordRepository;
    private final KeywordImageRepository keywordImageRepository;

    public List<Keyword> getAllKeywords() {
        return keywordRepository.findAll();
    }


    public List<Keyword> getKeywordsByCount(Integer keywordCount) {
        if (keywordCount == null) {
            return List.of();
        }
        List<Keyword> random_list = keywordRepository.findRandomKeywords(keywordCount);
        List<Keyword> rep_list = new ArrayList<>();
        for (Keyword keyword : random_list) {
            rep_list.add(Keyword.builder()
                    .keywordId(keyword.getKeywordId())
                    .keywordName(keyword.getKeywordName())
                    .keywordType(keyword.getKeywordType())
                    .keywordPrompt(keyword.getKeywordPrompt())
                    .keywordImage(keywordImageRepository.findByKeyword_KeywordId(keyword.getKeywordId()))
                    .build());
        }

        return rep_list;

    }

    public void createKeyword(KeywordRequestDto dto) {
        keywordRepository.save(Keyword.builder()
                        .keywordName(dto.getKeywordName())
                        .keywordPrompt(dto.getKeywordPrompt())
                .build());
    }

    public void updateKeyword(int keywordId, KeywordRequestDto dto) {
        Keyword keyword = keywordRepository.findById(keywordId).orElse(null);

        Keyword updatedKeyword = Keyword.builder()
                .keywordId(keyword.getKeywordId())
                .keywordName(dto.getKeywordName())
                .keywordPrompt(dto.getKeywordPrompt())
                .build();

        keywordRepository.save(updatedKeyword);

    }

    public void deleteKeyword(int keywordId) {
        keywordRepository.deleteById(keywordId);
    }
}
