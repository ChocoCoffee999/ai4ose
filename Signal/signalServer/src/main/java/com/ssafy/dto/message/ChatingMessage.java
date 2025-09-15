package com.ssafy.dto.message;

import lombok.*;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ChatingMessage {
    private String nickName;
    private String message;
}
