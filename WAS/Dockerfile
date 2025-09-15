# Stage 1: Build stage
FROM amazoncorretto:21 as builder
WORKDIR /app

# Gradle wrapper 사용을 위한 복사
COPY b205/ .

# 실행 권한 부여 및 빌드
RUN chmod +x gradlew
RUN ./gradlew bootJar

# Stage 2: Run stage
FROM amazoncorretto:21
WORKDIR /app
COPY --from=builder /app/build/libs/*.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]