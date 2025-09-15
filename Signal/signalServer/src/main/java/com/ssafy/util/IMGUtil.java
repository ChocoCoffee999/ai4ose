package com.ssafy.util;

import com.ssafy.config.TotalConfig;
import com.ssafy.dto.gaming.ResponseIMGAIDto;
import com.ssafy.dto.img.ImageAIDto;
import com.ssafy.dto.img.ImagePathDto;
import com.ssafy.dto.img.ResponseImageAIDto;
import com.ssafy.hanlder.StateHandler;
import com.ssafy.room.Room;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
public class IMGUtil {

    public Path directory;
    public String directoryPath;

    public void imgaeFolderCreate(String roomId , int round){
        try{
            // 저장 경로 설정 (디렉토리가 없으면 생성)
            Path directoryLocal = Paths.get(TotalConfig.UPLOAD_BASE_DIR, roomId);
            directory =Files.createDirectories(directoryLocal);
            //전역 변수에 파일 경로 저장
            directoryPath = directory.toAbsolutePath().toString();
            for (int i = 1; i <= round; i++) {
                Path roundDir = directoryLocal.resolve(String.valueOf(i));
                Files.createDirectories(roundDir); // 이미 있으면 무시, 없으면 생성
                log.info("📁 폴더 생성됨: " + roundDir);
            }
        }catch (IOException e){
            log.error("폴더가 생성이 안됩니다.");
        }
    }

    public ImagePathDto imageSave(MultipartFile img, String roomId , int round, int userId) {
        try {
            // 바이트 배열을 InputStream으로 변환
            InputStream in = new ByteArrayInputStream(img.getBytes());

            // 이미지 디코딩 (BufferedImage로 읽기)
            BufferedImage bufferedImage = ImageIO.read(in);
            if (bufferedImage == null) {
                throw new IOException("이미지 디코딩 실패: 지원하지 않는 형식일 수 있음");
            }
            // 저장할 파일명 설정 (userId.png)
            String fileName = round+"/"+userId + ".png";
            Path filePath = directory.resolve(fileName);
            // 이미지 저장
            ImageIO.write(bufferedImage, "png", filePath.toFile());
            log.info("✅ 이미지 저장 완료: {}", filePath);
            // 상대 경로 문자열 반환
            return ImagePathDto.builder()
                    .uploadAbsolutePath(filePath.toAbsolutePath().toString())
                    .uploadUrlPath("/uploads/"+roomId+"/"+round+"/"+userId+".png")
                    .build();
        } catch (IOException e) {
            log.error("❌ 이미지 저장 실패: {}", e.getMessage());
            e.printStackTrace();
            return null;
        }
    }

    // 라운드 폴더 삭제 메서드
    public void removeDirectoryRound(int round) {
        try {
            // 라운드 폴더 경로 결합
            Path roundPath = Paths.get(directoryPath, String.valueOf(round));
            log.info("삭제 대상 라운드 경로: {}", roundPath);

            if (Files.exists(roundPath)) {
                // 하위 파일 및 디렉토리까지 모두 삭제 (역순으로 삭제)
                Files.walk(roundPath)
                        .sorted(Comparator.reverseOrder())
                        .forEach(path -> {
                            try {
                                Files.deleteIfExists(path);
                                log.info("🗑️ 삭제됨: {}", path);
                            } catch (IOException e) {
                                log.error("❌ 삭제 실패: {}", path);
                            }
                        });
            } else {
                log.warn("⚠️ 해당 라운드 폴더가 존재하지 않음: {}", roundPath);
            }
        } catch (IOException e) {
            log.error("❌ 라운드 폴더 삭제 실패: {}", e.getMessage());
        }
    }

    // 디렉토리 삭제 메서드 (하위 파일 포함)
    public void removeDirectory() {
        try {
            if(directoryPath ==null)
                return;
            Path dirPath = Paths.get(directoryPath);
            if (Files.exists(dirPath)) {
                // 하위 파일 및 디렉토리까지 모두 삭제
                Files.walk(dirPath)
                        .sorted(Comparator.reverseOrder())
                        .forEach(path -> {
                            try {
                                Files.delete(path);
                                log.info("🗑️ 삭제됨: {}", path);
                            } catch (IOException e) {
                                log.error("❌ 삭제 실패: {}", path);
                                e.printStackTrace();
                            }
                        });
            }
        } catch (IOException e) {
            log.error("❌ 디렉토리 삭제 실패: {}", e.getMessage());
            e.printStackTrace();
        }
    }

}
