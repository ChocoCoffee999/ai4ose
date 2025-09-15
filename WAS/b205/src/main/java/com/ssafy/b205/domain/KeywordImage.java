package com.ssafy.b205.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.sql.Timestamp;

@Entity
@Getter
@Setter
@Table(name = "keyword_image")
public class KeywordImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int keywordImageId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "keyword_id")
    @JsonIgnore
    private Keyword keyword;

    private String imageUrl;

    private Timestamp createdAt;
}
