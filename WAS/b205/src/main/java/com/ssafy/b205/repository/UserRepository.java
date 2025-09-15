package com.ssafy.b205.repository;

import com.ssafy.b205.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {

    @Query("SELECT u FROM User u " +
            "LEFT JOIN FETCH u.profileImage " +
            "LEFT JOIN FETCH u.others")
    List<User> findAllWithAllRelations();

    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByNickname(String nickname);

    Optional<User> findByNickname(String name);
}
