package com.ssafy.b205.controller;

import com.ssafy.b205.service.OTPService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/email")
@Tag(name="Email Controller ", description = "Email CRUD API 엔드포인트")
public class OTPController {

    private final OTPService otpService;

    @GetMapping("/request")
    @ResponseBody
    @Operation(summary = "OTP 코드 전송")
    public ResponseEntity<Map<String, Object>> mailSend(@RequestParam("email") String to)  {
        Map<String, Object> response = new HashMap<>();
        try{
            otpService.sendOtp(to);
            response.put("success", true);
            response.put("message","OTP sended successfully!");
            return ResponseEntity.ok(response);
        }catch (Exception e){
            response.put("success", false);
            response.put("message","OTP sended failure!");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @GetMapping("/verify")
    @ResponseBody
    @Operation(summary = "OTP 코드 인증")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestParam("email") String email, @RequestParam("otp") String otp) {
        boolean isValid = otpService.validateOtp(email, otp);
        Map<String, Object> response = new HashMap<>();

        if (isValid) {
            response.put("success", true);
            response.put("message","OTP verified successfully!");
            return ResponseEntity.ok(response);
        } else {
            response.put("success", false);
            response.put("message", "Invalid OTP!");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

}
