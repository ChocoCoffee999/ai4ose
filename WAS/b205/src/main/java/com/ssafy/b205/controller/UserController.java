package com.ssafy.b205.controller;

import com.ssafy.b205.domain.User;
import com.ssafy.b205.dto.*;
import com.ssafy.b205.security.UserPrincipal;
import com.ssafy.b205.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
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
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/user")
@RequiredArgsConstructor
@Tag(name="User Controller ", description = "User CRUD API 엔드포인트")
public class UserController {
    private final UserService userService;

    @PostMapping
    @Operation(summary = "회원가입")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "성공"),
            @ApiResponse(responseCode = "404", description = "사용자 없음")
    })
    public ResponseEntity<?> regist(@RequestBody UserRequestDto dto){
        try {
            userService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).build();
        }catch (Exception e){
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }

    }

    @GetMapping
    @Operation(summary = "모든 유저 조회")
    public ResponseEntity<?> getUsers(){
        return ResponseEntity.ok().body(userService.getUsers());
    }

    @GetMapping("/{id}")
    @Operation(summary = "특정 유저 조회")
    public ResponseEntity<?> getUserById(@PathVariable Integer id){
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @GetMapping("/find")
    @Operation(summary = "특정 유저 조회")
    public ResponseEntity<?> getUserById(@RequestParam String nickname){
        try{
            UserResponseDto user= userService.getUserByName(nickname);
            return ResponseEntity.ok(user);
        }catch (Exception e){
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }

    }


    @GetMapping("/me")
    @Operation(summary = "로그인 유저 정보 조회")
    public ResponseEntity<?> getUserByLoginUser(@AuthenticationPrincipal UserPrincipal userPrincipal){

        try{
            return ResponseEntity.ok(userService.getUserByEmail(userPrincipal.getEmail()));
        }catch (Exception e){
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "특정 유저 삭제")
    public ResponseEntity<Map<String, Object>> deleteUserById(@PathVariable Integer id){
        Map<String, Object> response = new HashMap<>();
        try {
            userService.delete(id);
            response.put("success", true);
            response.put("message", "user deleted successfully");
            return ResponseEntity.ok(response);
        }catch (Exception e){
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

    }

    @PutMapping("/{id}")
    @Operation(summary = "특정 유저 수정")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody UserRequestDto dto){
        return ResponseEntity.ok(userService.update(id, dto));
    }

    @PutMapping("/profile-image")
    @Operation(summary = "유저 프로필 이미지 설정")
    public ResponseEntity<UserProfileImageResponseDto> uploadProfileImage(
            @RequestParam("userId") Integer userId,
            @RequestParam("image") MultipartFile imageFile) {

        UserProfileImageResponseDto response = userService.updateProfileImage(userId, imageFile);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/check")
    @Operation(summary = "이메일 or 닉네임 중복 체크")
    public ResponseEntity<DuplicateCheckResponseDto> checkDuplicate(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String nickname) {

        DuplicateCheckResponseDto response = userService.checkDuplicate(email, nickname);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/change-password")
    @Operation(summary = "비밀번호 재설정")
    public ResponseEntity<?> changePassword(@RequestBody ChangePasswordDto dto) {
        userService.changePassword(dto.getEmail(), dto.getNewPassword());
        return ResponseEntity.ok().build();
    }

}
