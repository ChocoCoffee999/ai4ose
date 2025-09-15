package com.ssafy.b205.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;


@Service
public class OTPService {

    private final EmailService emailService;
    private final CacheManager cacheManager;

    @Autowired
    public OTPService(EmailService emailService, CacheManager cacheManager) {
        this.emailService = emailService;
        this.cacheManager = cacheManager;
    }

    // OTP 생성
    public String generateOtp(String email) {
        SecureRandom random = new SecureRandom();
        int otpValue = 100000 + random.nextInt(900000);
        String otp = String.valueOf(otpValue);
        // OTP를 캐시에 저장, 5분 후 만료되도록 설정
        Cache cache = cacheManager.getCache("otpCache");
        if (cache != null) {
            cache.put(email, otp);  // 이메일을 키로, OTP를 값으로 저장
        }

        return otp;
    }

    // OTP 이메일로 전송
    public void sendOtp(String email) throws Exception {
        String otp = generateOtp(email);
        emailService.sendOtpEmail(email, otp);
    }

    // OTP 검증
    public boolean validateOtp(String email, String otp) {
        Cache cache = cacheManager.getCache("otpCache");
        if (cache != null) {
            String storedOtp = cache.get(email, String.class);  // 캐시에서 OTP를 가져옴
            return storedOtp != null && storedOtp.equals(otp);
        }
        return false;
    }
}
