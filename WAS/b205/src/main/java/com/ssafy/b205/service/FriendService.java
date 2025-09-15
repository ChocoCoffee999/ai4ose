package com.ssafy.b205.service;

import com.ssafy.b205.domain.Friend;
import com.ssafy.b205.domain.FriendRequest;
import com.ssafy.b205.domain.User;
import com.ssafy.b205.dto.FriendRecievedResponseDto;
import com.ssafy.b205.dto.FriendResponseDto;
import com.ssafy.b205.repository.FriendRepository;
import com.ssafy.b205.repository.FriendRequestRepository;
import com.ssafy.b205.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class FriendService {

    private final FriendRepository friendRepository;
    private final FriendRequestRepository friendRequestRepository;
    private final UserRepository userRepository;

    public List<Friend> getAllFriends() {
        return friendRepository.findAll();
    }

    public void requestFriend(Integer requesterId, Integer receiverId) {
        if (Objects.equals(requesterId, receiverId)) {
            throw new IllegalArgumentException("자기 자신에게 친구 요청할 수 없습니다.");
        }

        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new IllegalArgumentException("요청자 없음"));
        User receiver = userRepository.findById(receiverId)
                .orElseThrow(() -> new IllegalArgumentException("수신자 없음"));

        // 중복 요청 체크
        boolean exists = friendRequestRepository.existsByRequesterAndReceiver(requester, receiver);
        if (exists) {
            throw new IllegalArgumentException("이미 친구 요청을 보냈습니다.");
        }

        FriendRequest request = FriendRequest.builder()
                .requester(requester)
                .receiver(receiver).build();



        friendRequestRepository.save(request);
    }

    public FriendRequest getFriendRequestById(Integer requestId) {
        FriendRequest friendRequest = friendRequestRepository.getById(requestId);
        return friendRequest;
    }

    public void deleteRequestById(Integer requestId) {
        friendRequestRepository.deleteById(requestId);
    }
        @Transactional
        public void accept(Integer requestId) {
            FriendRequest fr = friendRequestRepository.getById(requestId);
            Integer a = fr.getRequester().getUserId();
            Integer b = fr.getReceiver().getUserId();

            // 두 사람 사이의 모든 요청 제거 (A->B, B->A 모두)
            deleteAllRequestsBetween(a, b);

            // 친구 맺기 (양방향 Friend 레코드 생성)
            addFriend(fr.getRequester(), fr.getReceiver());
        }

    public void addFriend(User requester, User receiver) {
        Friend friend1 = Friend.builder()
                .user(requester)
                .other(receiver).build();
        friendRepository.save(friend1);

        Friend friend2 = Friend.builder()
                .user(receiver)
                .other(requester).build();
        friendRepository.save(friend2);
    }

    public List<FriendRecievedResponseDto> getFriendRequestsById(Integer userId) {
        User receiver = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("수신자 없음"));

        List<FriendRequest> requests = friendRequestRepository.findByReceiver(receiver);

        List<FriendRecievedResponseDto>  responseDtos = new ArrayList<>();

        for (FriendRequest friendRequest : requests) {
            responseDtos.add(new FriendRecievedResponseDto(
                    friendRequest.getRequestId(),
                    friendRequest.getRequester().getUserId()
                    , friendRequest.getRequester().getNickname()
                    , friendRequest.getRequester().getEmail()
                    , friendRequest.getRequester().getProfileImage()
                                ));
        }

        return responseDtos;

    }

    public List<FriendRecievedResponseDto> getFriendRecievesById(Integer userId) {
        User requester = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("수신자 없음"));

        List<FriendRequest> recieves = friendRequestRepository.findByRequester(requester);

        List<FriendRecievedResponseDto>  responseDtos = new ArrayList<>();

        for (FriendRequest friendRequest : recieves) {
            responseDtos.add(new FriendRecievedResponseDto(
                    friendRequest.getRequestId(),
                    friendRequest.getReceiver().getUserId()
                    , friendRequest.getReceiver().getNickname()
                    , friendRequest.getReceiver().getEmail()
                    , friendRequest.getReceiver().getProfileImage()
            ));
        }

        return responseDtos;
    }

    public List<FriendRecievedResponseDto> getFriendRequestsByEmail(String email) {
        User receiver = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("수신자 없음"));

        List<FriendRequest> requests = friendRequestRepository.findByReceiver(receiver);

        List<FriendRecievedResponseDto>  responseDtos = new ArrayList<>();

        for (FriendRequest friendRequest : requests) {
            responseDtos.add(new FriendRecievedResponseDto(
                    friendRequest.getRequestId(),
                    friendRequest.getRequester().getUserId()
                    , friendRequest.getRequester().getNickname()
                    , friendRequest.getRequester().getEmail()
                    , friendRequest.getRequester().getProfileImage()
            ));
        }

        return responseDtos;

    }

    public List<FriendResponseDto> getFriendByUserId(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("수신자 없음"));

        List<Friend> friends = friendRepository.findByUser(user);

        List<FriendResponseDto>  responseDtos = new ArrayList<>();

        for (Friend friend : friends) {
            responseDtos.add(new FriendResponseDto(friend.getOther().getUserId()
                    , friend.getOther().getNickname()
                    , friend.getOther().getEmail()
                    , friend.getOther().getProfileImage()));
        }
        return responseDtos;
    }


    public List<FriendResponseDto> getFriendByUserEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("수신자 없음"));

        List<Friend> friends = friendRepository.findByUser(user);

        List<FriendResponseDto>  responseDtos = new ArrayList<>();

        for (Friend friend : friends) {
            responseDtos.add(new FriendResponseDto(friend.getOther().getUserId()
                    , friend.getOther().getNickname()
                    , friend.getOther().getEmail()
                    , friend.getOther().getProfileImage()));
        }
        return responseDtos;
    }

    public void deleteFriendById(UserDetails userDetails, Integer friendId) {
        User user = userRepository.findByNickname(userDetails.getUsername())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        friendRepository.deleteByUserIdAndOtherId(user.getUserId(), friendId);
        friendRepository.deleteByUserIdAndOtherId(friendId, user.getUserId());
    }

    public void deleteAllRequestsBetween(Integer a, Integer b) {
        friendRequestRepository.deleteAllBetween(a, b);
    }

    @Transactional
    public void deleteRequestByUserId(User requester, User receiver) {
        User req = userRepository.findById(requester.getUserId())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        User rec = userRepository.findById(receiver.getUserId())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        deleteAllRequestsBetween(req.getUserId(), rec.getUserId());
    }
}
