package com.ssafy.dto.room;

//제목 , 비번 , 토론시간 , 라운드 시간

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class CreateRoomDto {
    private String title;
    private String password;
    private int discussionTime;
    private int maxRounds;
}
