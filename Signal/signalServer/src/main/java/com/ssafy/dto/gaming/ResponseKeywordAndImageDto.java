package com.ssafy.dto.gaming;

import com.ssafy.dto.img.PoseType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
@Builder
@Data
public class ResponseKeywordAndImageDto {
    private String keywordName;
    private PoseType poseType;
    private String ImagePath;
}
