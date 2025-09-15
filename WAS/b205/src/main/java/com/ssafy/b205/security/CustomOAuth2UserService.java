package com.ssafy.b205.security;

import com.ssafy.b205.domain.User;
import com.ssafy.b205.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CustomOAuth2UserService implements OAuth2UserService<OAuth2UserRequest, OAuth2User> {

    private final UserRepository userRepository;

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate = new DefaultOAuth2UserService();
        OAuth2User oAuth2User = delegate.loadUser(userRequest);

        GoogleUserDetails googleUserDetails = new GoogleUserDetails(oAuth2User.getAttributes());

        String email = googleUserDetails.getEmail();
        String name = googleUserDetails.getName();
        String provider = googleUserDetails.getProvider();
        String providerId = googleUserDetails.getProviderId();

        User oauthuser = userRepository.findByEmail(email).orElseGet(() -> {
            User user = User.builder()
                    .email(email)
                    .nickname(generateRandomNickname(provider))
                    .registDate(new Timestamp(System.currentTimeMillis()))
                    .build();
            return userRepository.save(user);
        });

        return new CustomOauth2User(oauthuser, oAuth2User.getAttributes());



    }

    private String generateRandomNickname(String provider) {
        int randomNum = (int) (Math.random() * 900000) + 100000;
        return provider + "-" + randomNum;
    }
}
