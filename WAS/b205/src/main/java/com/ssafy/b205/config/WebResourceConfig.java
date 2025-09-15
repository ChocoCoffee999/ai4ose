package com.ssafy.b205.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebResourceConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String root = System.getProperty("user.home");

        Path uploads = Paths.get(root, "uploads").toAbsolutePath();
        Path gameUploads = Paths.get(root, "game", "uploads").toAbsolutePath();

        // /uploads/**  → {user.dir}/uploads/
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploads.toUri().toString() + "/");

        // /game/uploads/** → {user.dir}/game/uploads/
        registry.addResourceHandler("/game/uploads/**")
                .addResourceLocations(gameUploads.toUri().toString() + "/");
    }
}