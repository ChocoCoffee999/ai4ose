package com.ssafy.b205.domain;

import com.ssafy.b205.enums.PoseType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Entity
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Getter
public class Keyword {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer keywordId;

    @Column(name = "name", length = 512, unique = true)
    private String keywordName;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", length = 50) // 테이블 컬럼에 저장될 필드
    private PoseType keywordType;

    @Column(name = "prompt", length = 2048)
    private String keywordPrompt;

    @OneToMany(mappedBy = "keyword", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<KeywordImage> keywordImage;


}
