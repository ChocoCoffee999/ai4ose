package com.ssafy.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;


@Component
@Getter
public class AppConfigProperties {

    @Value("${was}")
    private String was;

    @Value("${ai}")
    private String ai;
}
