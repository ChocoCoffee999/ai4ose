package com.ssafy.dto.gaming;

import com.ssafy.dto.gaming.ResponseIMGAIDto;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@NoArgsConstructor
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class AnalyzeResponse {
    private java.util.List<ResponseIMGAIDto> rankings;
    private boolean offloaded;
}