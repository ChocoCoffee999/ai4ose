# 1단계: React 앱 빌드
FROM node:18-alpine as builder

WORKDIR /app

ARG VITE_WAS_URL
ARG VITE_SIG_URL
ARG VITE_SIG_WS_URL
ARG VITE_OPENVIDU_URL
ARG VITE_LIVEKIT_WS_URL
ARG VITE_LIVEKIT_TOKEN_ENDPOINT
ARG VITE_API_URL

ENV VITE_WAS_URL=$VITE_WAS_URL
ENV VITE_SIG_URL=$VITE_SIG_URL
ENV VITE_SIG_WS_URL=$VITE_SIG_WS_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_OPENVIDU_URL=$VITE_OPENVIDU_URL
ENV VITE_LIVEKIT_WS_URL=$VITE_LIVEKIT_WS_URL
ENV VITE_LIVEKIT_TOKEN_ENDPOINT=$VITE_LIVEKIT_TOKEN_ENDPOINT

# package.json과 lock 파일 복사 후 설치
COPY package*.json ./
RUN npm install

# 앱 전체 복사 후 빌드
COPY . .

RUN npm run build

# 2단계: 빌드된 정적 파일을 nginx에서 서비스
FROM nginx:stable-alpine

# Nginx 설정 복사 (없으면 default.conf 그대로 써도 됨)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 빌드 결과물을 nginx가 서빙할 html 경로로 복사
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]