package com.ssafy.dto.img;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@Builder
@AllArgsConstructor
public class ImageAIDto {
    private String roomId;
    private PoseType poseType;
    private int round;
}
