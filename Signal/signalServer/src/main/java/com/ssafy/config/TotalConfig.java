package com.ssafy.config;

import com.ssafy.rest.RestAPI;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Paths;

@Slf4j
public class TotalConfig {
    public static String WASURL;
    public static String AIURL;

    public static final String UPLOAD_BASE_DIR;
    public static boolean isTest=false;

    static {
        String userHome = System.getProperty("user.home");
        log.info("userHome 패스 : "+userHome);
        UPLOAD_BASE_DIR = Paths.get(userHome, "signal", "uploads").toAbsolutePath().toString();
    }

    // Setter로 복사
    public static void setFrom(AppConfigProperties props) {
        WASURL = props.getWas();
        AIURL = props.getAi();
        log.info("WAS 패스 : "+WASURL);
        log.info("AIURL 패스 : "+AIURL);
    }
}

//http://localhost:8082/api/v1/signal/game