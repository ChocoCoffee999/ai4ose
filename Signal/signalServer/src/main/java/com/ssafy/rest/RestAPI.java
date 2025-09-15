package com.ssafy.rest;

import com.ssafy.config.TotalConfig;
import com.ssafy.dto.gaming.ResponseKeywordAndImageDto;
import com.ssafy.dto.was.UserResponseDto;
import com.ssafy.dto.was.freindDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.List;


public class RestAPI {

    private static RestTemplate restTemplate = new RestTemplate();


    public static List<ResponseKeywordAndImageDto> requestTestGameStart(String roomId , int round)
    {

        String fullUrl = TotalConfig.WASURL + "/api/v1/signal/test/game/ai?roomId=" + roomId + "&roundCount=" + round;
        return wrapRaw(
                fullUrl,
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<List<ResponseKeywordAndImageDto>>() {}
        );
    }

    public static List<ResponseKeywordAndImageDto> requestGameStart(String roomId , int round)
    {

        String fullUrl = TotalConfig.WASURL + "/api/v1/signal/game/ai?roomId=" + roomId + "&roundCount=" + round;
        return wrapRaw(
                fullUrl,
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<List<ResponseKeywordAndImageDto>>() {}
        );
    }

    public static void requestLoading(String roomId , int curRound)
    {
        String fullUrl = TotalConfig.WASURL + "/api/v1/signal/game/loading?roomId="+roomId+"&round="+curRound;
        wrapRaw(
                fullUrl,
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<Void>() {}
        );
    }

    public static void requestGameEnd(String roomId) {
        String fullUrl = TotalConfig.WASURL + "/api/v1/signal/game/end?roomId=" + roomId;
        wrapRaw(
                fullUrl,
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<Void>() {}
        );
    }

    public static <T> T wrapRaw(String fullUrl, HttpMethod method, HttpEntity<?> entity,
                                ParameterizedTypeReference<T> responseType) {
        ResponseEntity<T> response =
                restTemplate.exchange(fullUrl, method, entity, responseType);
        return response.getBody();
    }
}
