package com.ssafy.b205.service;

import com.ssafy.b205.domain.User;
import com.ssafy.b205.domain.UserProfileImage;
import com.ssafy.b205.dto.DuplicateCheckResponseDto;
import com.ssafy.b205.dto.UserProfileImageResponseDto;
import com.ssafy.b205.dto.UserRequestDto;
import com.ssafy.b205.dto.UserResponseDto;
import com.ssafy.b205.repository.UserProfileImageRepository;
import com.ssafy.b205.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileImageRepository userProfileImageRepository;
    private final FileStorageService fileStorageService;
    private final PasswordEncoder passwordEncoder;

    public void create(UserRequestDto dto) {
        User user = User.builder()
                .password(passwordEncoder.encode(dto.getPassword()))
                .email(dto.getEmail())
                .nickname(dto.getNickname())
                .registDate(new Timestamp(System.currentTimeMillis()))
                .build();
        User saved = userRepository.save(user);
    }


    public List<UserResponseDto> getUsers() {
        List<User> users = userRepository.findAllWithAllRelations();
        List<UserResponseDto> userResponseDtos = new ArrayList<>();
        users.forEach(user -> {
            userResponseDtos.add(new UserResponseDto(
                    user.getUserId(),
                    user.getNickname(),
                    user.getEmail(),
                    user.getRegistDate(),
                    user.getProfileImage()
            ));
        });
        return userResponseDtos;
    }

    public UserResponseDto getUserById(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        return toDto(user);
    }

    public void delete(Integer userId) {
        if (!userRepository.existsById(userId)) {
            throw new EntityNotFoundException("User not found");
        }
        userRepository.deleteById(userId);
    }

    public Object update(Integer id, UserRequestDto dto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        User updatedUser = new User();
        if(dto.getPassword() == null){
            updatedUser = User.builder()
                    .userId(user.getUserId())
                    .password(user.getPassword())
                    .nickname(dto.getNickname())
                    .email(dto.getEmail())
                    .registDate(user.getRegistDate())
                    .build();
        }else{
            updatedUser = User.builder()
                    .userId(user.getUserId())
                    .password(dto.getPassword())
                    .nickname(dto.getNickname())
                    .email(dto.getEmail())
                    .registDate(user.getRegistDate())
                    .build();
        }


        updatedUser = userRepository.save(updatedUser);
        return  toDto(updatedUser);
    }

    private UserResponseDto toDto(User user) {
        return new UserResponseDto(
                user.getUserId(),
                user.getNickname(),
                user.getEmail(),
                user.getRegistDate(),
                user.getProfileImage()
        );
    }

    @Transactional
    public UserProfileImageResponseDto updateProfileImage(Integer userId, MultipartFile imageFile) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        String imageUrl = fileStorageService.upload(imageFile);

        UserProfileImage profileImage = userProfileImageRepository.findByUser(user)
                .orElse(new UserProfileImage());

        profileImage.setUser(user);
        profileImage.setProfileImageUrl(imageUrl);
        userProfileImageRepository.save(profileImage);

        return new UserProfileImageResponseDto(userId, imageUrl);
    }


    public DuplicateCheckResponseDto checkDuplicate(String email, String nickname) {
        if (email != null) {
            boolean exists = userRepository.existsByEmail(email);
            return new DuplicateCheckResponseDto("email", email, exists);
        } else if (nickname != null) {
            boolean exists = userRepository.existsByNickname(nickname);
            return new DuplicateCheckResponseDto("nickname", nickname, exists);
        } else {
            throw new IllegalArgumentException("email 또는 nickname 중 하나는 필수입니다.");
        }
    }

    @Transactional
    public void changePassword(String email, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        user.changePassword(passwordEncoder.encode(newPassword));
    }

    public UserResponseDto getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        return new UserResponseDto(
                user.getUserId(),
                user.getNickname(),
                user.getEmail(),
                user.getRegistDate(),
                user.getProfileImage()
        );
    }

    public UserResponseDto getUserByName(String name) {
        User user = userRepository.findByNickname(name)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        return new UserResponseDto(
                user.getUserId(),
                user.getNickname(),
                user.getEmail(),
                user.getRegistDate(),
                user.getProfileImage()
        );
    }
}
