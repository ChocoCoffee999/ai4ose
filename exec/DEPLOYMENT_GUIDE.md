# 배포 가이드 (GitLab → Build → Deploy)

본 문서는 **GitLab 소스 클론 이후 빌드 및 배포** 절차와 환경을 정리한 가이드입니다.

---

## 1) 개요

- 대상: **Frontend(React)**, **Backend(WAS/SIGNAL: Spring)**, **AI(uvicorn/FastAPI)**, **인프라(Nginx, DB, Cache, Storage, OpenVidu 등)**
- 방식: GitLab에서 소스 클론 → 환경 변수/프로퍼티 설정 → **Docker Compose 기반 배포**

---

## 2) 사전 준비물

- Git, Docker, Docker Compose
- JDK: **Amazon Corretto 21 (latest)**
- Node.js: **latest**
- IDE
  - **IntelliJ IDEA (latest)** — Spring 개발/디버그
  - **VS Code (latest)** / **Vite (latest)** — React 개발/디버그
- 접근 권한: GitLab 리포지토리, 컨테이너 레지스트리, 서버 SSH, 외부 서비스 자격증명

---

## 3) 소스 클론

```bash
git clone https://lab.ssafy.com/s13-webmobile1-sub1/S13P11B205.git
cd S13P11B205
```

---

## 4) 구성 요소 및 버전

### 4-1. 런타임/이미지 개요

| 구분 | 베이스/이미지 | 버전 | 포트(예시) | 주요 기능/비고 |
|---|---|---:|---:|---|
| **nginx-proxy** | `nginx:stable` | stable | 80, 443 | SSL/TLS 종료, 리버스 프록시 라우팅 |
| **react** | `nginx:stable` | stable | 80 | React 정적 파일 서빙 |
| **JVM** | Amazon Corretto | **21 (latest)** | - | Spring 런타임 |
| **was-app** | Spring (Corretto 21) | latest | 8081 | 비즈니스 API |
| **sig-app** | Spring (Corretto 21) | latest | 8082/WS | WebSocket/Signal |
| **ai-app** | `python:3.10` + uvicorn/FastAPI | 3.10 | 8080 | 모델 로드/추론 |
| **mysql** | `mysql:8.0` | 8.0 | 3306 | RDBMS |
| **OpenVidu** | `openvidu:3.3.0` | 3.3.0 | 4443, UDP 범위 | SFU/RTC |
| **Caddy (OpenVidu bootstrap)** | `openvidu/openvidu-caddy-local:3.3.0` | 3.3.0 | - | 초기 설정 |
| **OpenVidu Dashboard** | `openvidu/openvidu-dashboard:3.3.0` | 3.3.0 | - | 모니터링/관리 |

### 4-2. IDE 버전
- IntelliJ IDEA: **latest**
- VS Code: **latest**

---

## 5) 환경 변수(예시 템플릿)

> 운영/개발에 맞는 값으로 변경하세요. **비밀값은 레포에 커밋 금지**.

### 5-1. AI

```
DEVICE=cpu
```

#### GPU Agent
```
EC2_WS_URL=ws://i13b205.p.ssafy.io/ai/ws/agent
AGENT_ID=desk-001
```

### 5-2. MySQL

```
MYSQL_DATABASE=b205
MYSQL_ROOT_PASSWORD=ssafy
MYSQL_USER=ssafy
MYSQL_PASSWORD=ssafy
```

### 5-3. WAS/SIG ↔ AI 연동
아래
MAIL~JWT 변경 필수
```
AI_URL=https://i13b205.p.ssafy.io/ai/analyze-session
MAIL_USERNAME=
MAIL_PASSWORD=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
OPENAPI_KEY=
JWT_KEY = 
OPENVIDU_URL=wss://i13b205.p.ssafy.io/caddy
```

### 5-4. React

```
WAS_URL=/was
WAS_URL_SIG=https://i13b205.p.ssafy.io/was
SIG_URL=/sig
SIG_WS_URL=wss://i13b205.p.ssafy.io/sig/ws
VITE_LIVEKIT_TOKEN_ENDPOINT=/was/livekit/api/token
```

### 5-5. OpenVidu / LiveKit / 공통 네트워크

```
LAN_PRIVATE_IP=172.26.13.202
LAN_DOMAIN=i13b205.p.ssafy.io

USE_HTTPS=true

LAN_MODE=true

LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=secret

DASHBOARD_ADMIN_USERNAME=admin
DASHBOARD_ADMIN_PASSWORD=admin

REDIS_PASSWORD=redispassword

MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin

MONGO_ADMIN_USERNAME=mongoadmin
MONGO_ADMIN_PASSWORD=mongoadmin

CALL_PRIVATE_ACCESS=false
CALL_USER=
CALL_SECRET=
CALL_ADMIN_USER=admin
CALL_ADMIN_SECRET=admin
```

### 5-6. Ingress/Egress 설정 파일 경로

```
INGRESS_CONFIG_FILE=/etc/ingress.yaml
EGRESS_CONFIG_FILE=/etc/egress.yaml
```

---

## 6) 배포 방법

본 프로젝트는 **GitLab Webhook → Jenkins → Docker Compose** 플로우로 빌드/배포됩니다. Jenkins의 Execute Shell 예시는 아래와 같습니다.

```bash
docker compose down --remove-orphans
docker compose --env-file .env up --build -d
```

---

## 7) 배포 시 특이사항

1. **GPU Agent 사용 시 (AI 디렉터리)**  
   - GPU 머신의 `.env` 값을 맞춘 뒤 다음으로 실행:
   ```bash
   uvicorn fastApi_server:app --host 0.0.0.0 --port 8080 --env-file .env
   ```

2. **OpenVidu RTC UDP 포트 & 동시 접속 인원**  
   - **UDP 포트 수**에 따라 동시 접속 가능 인원이 상이합니다. 경험치 기준으로 **100 ports ≈ ~12명** 수용.  
   - 공용 EC2 예시 환경에서는 과도한 포트(>1000) 개방 시 리소스 소모 큼. **`9000-9999/udp`** 범위를 권장.  
   - 운영 시 방화벽/보안그룹, 네트워크/CPU 리소스 고려 필수.

---

## 8) DB 접속 정보 & 주요 계정/프로퍼티 (값 공란)

### 8-1. MySQL

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| 접속 URL | `backend/src/main/resources/application-*.yml` | `spring.datasource.url` |  |
| 계정(ID) | 〃 | `spring.datasource.username` | `MYSQL_USER` |
| 비밀번호 | 〃 | `spring.datasource.password` | `MYSQL_USER` |
| DB명 | `.env` / `docker-compose.yml` | `MYSQL_DATABASE` |  |
| 루트 비밀번호 | 〃 | `MYSQL_ROOT_PASSWORD` |  |
| 앱 계정 | 〃 | `MYSQL_USER` |  |
| 앱 비밀번호 | 〃 | `MYSQL_PASSWORD` |  |

### 8-2. Redis

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| 비밀번호 | `.env` / `docker-compose.yml` | `REDIS_PASSWORD` |  |

### 8-3. MinIO

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| Access Key | `.env` / `docker-compose.yml` | `MINIO_ACCESS_KEY` |  |
| Secret Key | 〃 | `MINIO_SECRET_KEY` |  |

### 8-4. MongoDB

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| Admin Username | `.env` / `docker-compose.yml` | `MONGO_ADMIN_USERNAME` |  |
| Admin Password | 〃 | `MONGO_ADMIN_PASSWORD` |  |

### 8-5. LiveKit

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| API Key | `.env` / `docker-compose.yml` | `LIVEKIT_API_KEY` |  |
| API Secret | 〃 | `LIVEKIT_API_SECRET` |  |

### 8-6. OpenVidu / 대시보드 / 콜 서비스

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| 대시보드 관리자 ID | `.env` / `docker-compose.yml` | `DASHBOARD_ADMIN_USERNAME` |  |
| 대시보드 관리자 PW | 〃 | `DASHBOARD_ADMIN_PASSWORD` |  |
| 콜 서비스 사용자 ID | 〃 | `CALL_USER` |  |
| 콜 서비스 사용자 PW | 〃 | `CALL_SECRET` |  |
| 콜 서비스 관리자 ID | 〃 | `CALL_ADMIN_USER` |  |
| 콜 서비스 관리자 PW | 〃 | `CALL_ADMIN_SECRET` |  |

### 8-7. 네트워크/도메인

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| 프라이빗 IP | `.env` / `docker-compose.yml` | `LAN_PRIVATE_IP` |  |
| 도메인 | 〃 | `LAN_DOMAIN` |  |
| HTTPS 사용 | 〃 | `USE_HTTPS` |  |
| LAN 모드 | 〃 | `LAN_MODE` |  |

### 8-8. Ingress/Egress

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| Ingress 설정 파일 | `.env` / `docker-compose.yml` | `INGRESS_CONFIG_FILE` |  |
| Egress 설정 파일 | 〃 | `EGRESS_CONFIG_FILE` |  |

### 8-9. AI Agent

| 항목 | 파일/위치 | 키(프로퍼티/변수) | 값 |
|---|---|---|---|
| Agent WS URL | `.env` / `docker-compose.yml` | `EC2_WS_URL` |  |
| Agent ID | 〃 | `AGENT_ID` |  |

---

## 9) 외부 서비스 정보

### 9-1. Google OAuth2(구글 로그인) 설정 가이드

프로젝트 생성: Google Cloud Console → 새 프로젝트.

OAuth 동의 화면:

사용자 유형: Internal/External 선택(배포 범위에 따라).

앱 이름/지원 이메일/도메인(선택) 등록.

범위: profile, email (프로퍼티에 명시됨).

자격 증명 만들기 → OAuth 클라이언트 ID:

애플리케이션 유형: Web application

승인된 리디렉션 URI에 아래 추가:

https://i13b205.p.ssafy.io/was/login/oauth2/code/google

클라이언트 ID/비밀 발급 → 안전한 방법으로 배포 환경 변수에 주입:

GOOGLE_CLIENT_ID

GOOGLE_CLIENT_SECRET

서버 쪽 확인:

spring.security.oauth2.client.registration.google.* 설정과 일치하는지

프로덕션에서 반드시 https 리디렉션 사용(이미 https로 설정되어 OK).

### 9-2. 🛡️ 보안 팁

동의 화면의 Authorized domain 에 실제 사용하는 도메인(i13b205.p.ssafy.io)을 등록.

필요 없는 범위는 추가하지 않기.

클라이언트 비밀은 절대로 저장소에 커밋 금지(.env/Secret Manager 사용).

Gmail SMTP(메일 발송) 설정 가이드

보내는 주소: MAIL_USERNAME = Gmail 주소(예: noreply.yourapp@gmail.com 혹은 조직용 워크스페이스 계정).

인증 방식: 일반적으로 앱 비밀번호 사용 권장(계정에 2단계 인증 활성화 후 발급).

MAIL_PASSWORD = 앱 비밀번호(16자리).

프로퍼티는 이미 TLS(587)와 AUTH 활성화 완료.

스팸/전달성 개선(선택 권장)

서비스 도메인을 사용해 From 주소를 맞추려면 Google Workspace 또는 트랜잭션 메일 서비스(SES, SendGrid 등) 고려.

자체 도메인 사용 시 DNS에 SPF, DKIM, DMARC 레코드 설정.

### 9-3. 테스트 체크리스트

어플에서 비밀번호/토큰 주입 확인.

---

## 10) DB 덤프

INSERT INTO keyword (name, prompt, type) VALUES
('농구', '[행동] 농구 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('강남스타일', '[행동] 강남스타일 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('야구', '[행동] 야구 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('당구', '[행동] 당구 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('낚시', '[행동] 낚시 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('손하트', '[행동] 손하트 동작 [프레이밍] close-up of hands only, 손과 손동작만 프레임에 포함, 손목까지만 촬영, 팔·목·얼굴·상체 제외, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'HAND'),
('사격', '[행동] 사격 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('축구', '[행동] 축구 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('웨이터', '[행동] 웨이터 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY'),
('볼링', '[행동] 볼링 동작 [프레이밍] full body, 머리부터 발끝까지 프레임 내 포함, 신체 절단 금지 [카메라] 50mm, eye-level, 셔터 스피드 높음(모션 블러 최소) [조명] softbox 2점, 그림자 매우 약함, 균일한 노출 [배경] white seamless background, 채도/텍스처 없음 [제약] 소품/도구/동물/사람 이외 사물 금지, 단색 상하의(회색 또는 검정) [품질] 포토리얼리즘, 고해상도, 피부톤 자연, 왜곡 없음 keywordkeywordkeywordkeyword[목적] YOLO 및 MMPose 기반 인체 포즈 유사도 분석을 위해, 배경·의상·프레임 구도를 분석 친화적으로 구성', 'FULL_BODY');

INSERT INTO keyword_image (created_at, image_url, keyword_id) VALUES
(CURTIME(), '/game/uploads/dumps/basketball/농구이미지.png', 1),
(CURTIME(), '/game/uploads/dumps/GangnamStyle/ChatGPT Image 2025년 8월 12일 오후 03_15_15.png', 2),
(CURTIME(), '/game/uploads/dumps/baseball/ChatGPT Image 2025년 8월 12일 오후 03_11_44.png', 3),
(CURTIME(), '/game/uploads/dumps/billiards/당구이미지.png', 4),
(CURTIME(), '/game/uploads/dumps/fishhook/낚시이미지.png', 5),
(CURTIME(), '/game/uploads/dumps/handheart/ChatGPT Image 2025년 8월 12일 오후 03_33_22.png', 6),
(CURTIME(), '/game/uploads/dumps/shooting/ChatGPT Image 2025년 8월 12일 오후 03_22_30.png',7),
(CURTIME(), '/game/uploads/dumps/soccer/축구이미지.png', 8),
(CURTIME(), '/game/uploads/dumps/waiter/웨이터이미지.png', 9),
(CURTIME(), '/game/uploads/dumps/bowling/ChatGPT Image 2025년 8월 12일 오후 03_37_42.png', 10) ;