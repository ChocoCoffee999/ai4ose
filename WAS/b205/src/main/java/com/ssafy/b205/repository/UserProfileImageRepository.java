package com.ssafy.b205.repository;

import com.ssafy.b205.domain.User;
import com.ssafy.b205.domain.UserProfileImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;


@Repository
public interface UserProfileImageRepository extends JpaRepository<UserProfileImage, Integer> {
    Optional<UserProfileImage> findByUser(User user);
}
