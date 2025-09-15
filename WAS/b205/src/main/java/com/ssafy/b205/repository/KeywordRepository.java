package com.ssafy.b205.repository;

import com.ssafy.b205.domain.Keyword;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface KeywordRepository extends JpaRepository<Keyword, Integer> {

    @Query(value = "SELECT * FROM keyword ORDER BY RAND() LIMIT :count", nativeQuery = true)
    List<Keyword> findRandomKeywords(int count);
}
