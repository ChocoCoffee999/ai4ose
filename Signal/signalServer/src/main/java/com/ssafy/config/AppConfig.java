package com.ssafy.config;

import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AppConfig{

    private final AppConfigProperties props;

    public AppConfig(AppConfigProperties props) {
        this.props = props;
    }

    @PostConstruct
    public void init() {
        TotalConfig.setFrom(props);  // static 필드에 복사
    }

}
