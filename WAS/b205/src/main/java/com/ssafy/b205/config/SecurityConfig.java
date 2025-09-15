package com.ssafy.b205.config;

import com.ssafy.b205.security.CustomOAuth2UserService;
import com.ssafy.b205.security.CustomOauth2User;
import com.ssafy.b205.security.CustomUserDetailsService;
import com.ssafy.b205.security.UserPrincipal;
import com.ssafy.b205.security.jwt.JwtAuthenticationFilter;
import com.ssafy.b205.security.jwt.JwtTokenProvider;
import jakarta.servlet.http.Cookie;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.builders.AuthenticationManagerBuilder;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService  customUserDetailsService;
    private final CustomOAuth2UserService customOAuth2UserService;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtTokenProvider  jwtTokenProvider;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors()
                .and()
                .formLogin(AbstractHttpConfigurer::disable)

                .authorizeHttpRequests(authorizeRequest ->
                        authorizeRequest.anyRequest().permitAll())
                .oauth2Login((auth) -> auth.loginPage("/oauth-login/login")
                        .userInfoEndpoint(info -> info.userService(customOAuth2UserService))
                        .successHandler((request, response, authentication) -> {

                            CustomOauth2User customOauth2User = (CustomOauth2User) authentication.getPrincipal();

                            String email = customOauth2User.getUser().getEmail();
                            String accessToken = jwtTokenProvider.createToken(email);

                            Cookie cookie = new Cookie("access_token", accessToken);
                            cookie.setPath("/");
                            cookie.setHttpOnly(true);
                            cookie.setSecure(true);                // HTTPS만 사용 권장
                            cookie.setMaxAge(60 * 60);             // 토큰 만료(30분)와 맞추기
                            cookie.setAttribute("SameSite", "None"); // 크로스 도메인 프론트엔드라면 None
                            response.addCookie(cookie);

                            response.sendRedirect("https://i13b205.p.ssafy.io/");
                        })
                        .failureUrl("/oauth-login/login")
                        .userInfoEndpoint(userInfo -> userInfo
                                .userService(customOAuth2UserService)
                        )
                        .permitAll());

        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(
                "https://i13b205.p.ssafy.io",   // 프런트 배포 도메인
                "http://localhost:5173"         // 로컬 개발용 (필요 시)
        ));
        config.setAllowedOriginPatterns(List.of("*")); // 모든 origin 허용
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true); // 인증정보(쿠키 등) 포함 허용 – 필요시

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return source;
    }

    @Bean
    public AuthenticationManager authenticationManager(HttpSecurity http) throws Exception {
        return http.getSharedObject(AuthenticationManagerBuilder.class)
                .userDetailsService(customUserDetailsService)
                .passwordEncoder(passwordEncoder())
                .and()
                .build();
    }


    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

//    @Configuration
//    public static class WebConfig implements WebMvcConfigurer {
//        @Override
//        public void addCorsMappings(CorsRegistry registry) {
//            registry.addMapping("/**") // 모든 경로
//                    .allowedOrigins("http://192.168.31.15:5173") // React 주소
//                    .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
//                    .allowCredentials(true); // 쿠키 등 허용 시
//        }
//    }
}
