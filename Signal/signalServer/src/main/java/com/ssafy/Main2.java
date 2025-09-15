package com.ssafy;


import com.ssafy.rest.RestAPI;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

//@SpringBootApplication  // 필수!
//public class Main2 {

//    public static void main(String[] args) {
//        SpringApplication.run(Main2.class, args); // Spring Boot 실행
//
//    }
//
//    @EventListener(ApplicationReadyEvent.class)
//    public void runAfterStartup() {
//        var response = RestAPI.requestGameStart("12345", 5);
//        for(var data:response){
//            System.out.println(data.toString());
//        }
//
//    }
//}