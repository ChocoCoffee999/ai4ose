package com.ssafy.b205.dto.signal;

import com.ssafy.b205.enums.PoseType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class KeywordResponseDto {
    private String keywordName;
    private PoseType poseType;
    private String imagePath;
}
