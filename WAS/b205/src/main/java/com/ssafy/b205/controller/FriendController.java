package com.ssafy.b205.controller;

import com.ssafy.b205.domain.Friend;
import com.ssafy.b205.domain.FriendRequest;
import com.ssafy.b205.dto.FriendRecievedResponseDto;
import com.ssafy.b205.dto.FriendResponseDto;
import com.ssafy.b205.dto.FriendRequestDto;
import com.ssafy.b205.service.FriendService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/friend")
@Tag(name="Friend Controller ", description = "Friend CRUD API 엔드포인트")
public class FriendController {

    private final FriendService friendService;

    @GetMapping
    @Operation(summary = "모든 친구 목록 조회")
    public ResponseEntity<List<Friend>> getAllFriends() {
        return ResponseEntity.ok().body(friendService.getAllFriends());
    }

    @PostMapping("/request")
    @Operation(summary = "친구 요청")
    public ResponseEntity<?> requestFriend(@RequestBody FriendRequestDto friendRequestDto) {
        try{
            friendService.requestFriend(friendRequestDto.getRequesterId(), friendRequestDto.getReceiverId());
            return ResponseEntity.ok().build();
        }catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }

    }

    @GetMapping("/accept/{requestId}")
    @Operation(summary = "친구 요청 수락")
    public ResponseEntity<?> acceptFriend(@PathVariable Integer requestId) {
        friendService.accept(requestId); // 서비스로 위임 (트랜잭션)
        return ResponseEntity.ok().build();
    }

    @GetMapping("/decline/{requestId}")
    @Operation(summary = "친구 요청 거절")
    public ResponseEntity<?> declineFriend(@PathVariable Integer requestId) {
        friendService.deleteRequestById(requestId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/request/{userId}")
    @Operation(summary = "특정 유저가 받은 모든 친구 신청 조회")
    public ResponseEntity<?> getFriendRequestsById(@PathVariable Integer userId) {
        List<FriendRecievedResponseDto> list = friendService.getFriendRequestsById(userId);
        return  ResponseEntity.ok().body(list);
    }

    @GetMapping("/receive/{userId}")
    @Operation(summary = "특정 유저가 보낸 모든 친구 신청 조회")
    public ResponseEntity<?> getFriendRecievesById(@PathVariable Integer userId) {
        List<FriendRecievedResponseDto> list = friendService.getFriendRecievesById(userId);
        return  ResponseEntity.ok().body(list);
    }

    @GetMapping("/request/me")
    @Operation(summary = "로그인 유저가 받은 모든 친구 신청 조회")
    public ResponseEntity<?> getFriendRequestsByLoginUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String email = null;

        if (authentication.getPrincipal() instanceof UserDetails userDetails) {
            // 일반 로그인 사용자
            email = userDetails.getUsername(); // 보통 email
        } else if (authentication.getPrincipal() instanceof OAuth2User oAuth2User) {
            // 소셜 로그인 사용자
            email = (String) oAuth2User.getAttributes().get("email");
        }
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        List<FriendRecievedResponseDto> list = friendService.getFriendRequestsByEmail(email);


        return ResponseEntity.ok().body(list);
    }



    @GetMapping("/{userId}")
    @Operation(summary = "특정 유저 친구 조회")
    public ResponseEntity<?> getFriendsByUserId(@PathVariable Integer userId) {
        List<FriendResponseDto> list = friendService.getFriendByUserId(userId);
        return ResponseEntity.ok().body(list);
    }

    @GetMapping("/me")
    @Operation(summary = "로그인 유저의 친구 조회")
    public ResponseEntity<?> getFriendsByLoginUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String email = null;

        if (authentication.getPrincipal() instanceof UserDetails userDetails) {
            // 일반 로그인 사용자
            email = userDetails.getUsername(); // 보통 email
        } else if (authentication.getPrincipal() instanceof OAuth2User oAuth2User) {
            // 소셜 로그인 사용자
            email = (String) oAuth2User.getAttributes().get("email");
        }
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        List<FriendResponseDto> list = friendService.getFriendByUserEmail(email);


        return ResponseEntity.ok().body(list);
    }

    @DeleteMapping("/{friendId}")
    @Operation(summary = "친구 삭제")
    public ResponseEntity<?> deleteFriend(@PathVariable Integer friendId, @AuthenticationPrincipal UserDetails userDetails) {
        try{
            if (userDetails == null) {
                System.out.println("userDetails is null — 인증 정보 없음");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
            }
            friendService.deleteFriendById(userDetails, friendId);
            return ResponseEntity.ok().build();
        }catch (Exception e){
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
 }
