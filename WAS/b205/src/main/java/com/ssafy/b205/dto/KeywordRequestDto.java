package com.ssafy.b205.dto;

import com.ssafy.b205.enums.PoseType;
import lombok.Data;

@Data
public class KeywordRequestDto {
    private String keywordName;
    private PoseType poseType;
    private String keywordPrompt;
}
