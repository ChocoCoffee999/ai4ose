package com.ssafy.b205.repository;

import com.ssafy.b205.domain.Friend;
import com.ssafy.b205.domain.User;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FriendRepository extends JpaRepository<Friend, Integer> {
    List<Friend> findByUser(User user);

    @Modifying
    @Transactional
    @Query("DELETE FROM Friend f WHERE f.user.userId = :userId AND f.other.userId = :otherId")
    void deleteByUserIdAndOtherId(@Param("userId") Integer userId, @Param("otherId") Integer otherId);

}
