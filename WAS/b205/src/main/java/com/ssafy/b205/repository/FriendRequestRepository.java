package com.ssafy.b205.repository;

import com.ssafy.b205.domain.FriendRequest;
import com.ssafy.b205.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest,Integer> {
    boolean existsByRequesterAndReceiver(User requester, User receiver);

    List<FriendRequest> findByReceiver(User receiver);

    List<FriendRequest> findByRequester(User requester);

    @Modifying
    @Query("""
        delete from FriendRequest fr
        where (fr.requester.userId = :a and fr.receiver.userId = :b)
           or (fr.requester.userId = :b and fr.receiver.userId = :a)
    """)
    void deleteAllBetween(@Param("a") Integer userIdA, @Param("b") Integer userIdB);
}

