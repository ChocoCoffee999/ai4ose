package com.ssafy.b205.repository;

import com.ssafy.b205.domain.KeywordImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface KeywordImageRepository extends JpaRepository<KeywordImage, Integer> {
    List<KeywordImage> findByKeyword_KeywordId(Integer keywordId);
}
