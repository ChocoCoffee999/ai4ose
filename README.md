# SSAFY 공통프로젝트

## Team 
| 이유진 | 이순재 | 윤주현 | 김승호 | 김건 | 유환태 
|:------:|:------:|:------:|:------:|:------:|:------:|
|  | | | |<img src="https://avatars.githubusercontent.com/u/49540323?s=400&u=c1b398b4ccf971713d00838d1c6a5d9ec8eeff66&v=4" alt="김건" width="150"> |<img src="https://avatars.githubusercontent.com/u/88420060?s=400&u=3a626c5af49b467a88c56320557ff7b016add38b&v=4" alt="유환태" width="150">  |
| PL, FE | FE | FE | BE | BE | BE |
|[github](https://github.com/XenyYou)| [github](https://github.com/sooncarry) |[github](https://github.com/YoonJuHyeon)| [github](https://github.com/KIMSSEUNG)|[github](https://github.com/ChocoCoffee999/ChocoCoffee999)|[github](https://github.com/huntedu) |
## 🧾 Git 커밋 컨벤션 가이드

이 프로젝트는 명확하고 일관된 커밋 메시지를 위해 아래와 같은 커밋 컨벤션을 따릅니다.  
**JIRA 이슈 트래킹 툴과 함께 사용하는 경우를 포함**하여 작성되었습니다.

---

### ✅ 커밋 메시지 구조

```
<type>(<scope>): [<JIRA-KEY>](선택) <subject>

<body> (선택)

<footer> (선택)
```

- `type`: 커밋의 종류를 나타냅니다.
- `scope`: 변경된 기능/모듈 범위 (선택 사항)
- `JIRA-KEY`: 관련 JIRA 이슈 키 (예: `PROJ-123`) - 대괄호로 감쌈 (선택)
- `subject`: 간결한 요약 (50자 이내, 마침표 ❌)
- `body`: 상세 변경 내역, 변경 이유 등 (선택)
- `footer`: 이슈 트래킹 정보 (`Closes`, `Refs` 등) (선택)

---

### 🔠 커밋 타입(type) 목록

| 타입        | 설명 |
|-------------|------|
| `feat`      | 새로운 기능 추가 |
| `fix`       | 버그 수정 |
| `docs`      | 문서 수정 (README, 주석 등) |
| `style`     | 코드 스타일 변경 (포맷팅, 세미콜론 등) |
| `refactor`  | 리팩토링 (기능 변경 없음) |
| `test`      | 테스트 코드 추가/수정 |
| `chore`     | 기타 변경 (빌드 설정, 패키지 등) |
| `perf`      | 성능 향상 |
| `ci`        | CI/CD 설정 변경 |
| `build`     | 빌드 시스템, 외부 종속성 관련 수정 |

---

### 💡 예시

#### 기본 예시

```
fix(api): [PROJ-456](선택) handle null user in getProfile

- getProfile 호출 시 null 예외 처리 추가 (선택)

Closes PROJ-456 (선택)
```

---

### 📌 작성 팁
- 제목은 필수!, **커밋 타입** 필수!
- 제목은 **명령형**으로 작성 (예: "Add", "Fix", "Refactor")
- 제목은 **50자 이내**, 마침표 ❌
- JIRA 연동 시, JIRA 명시는 선택이지만 작성 시 이슈 키를 제목 앞에 `[KEY]` 형태로 명시
- 이슈와 연결할 경우 `Closes PROJ-123`, `Refs PROJ-456` 등의 형식 사용

---


## 🚀 Git Flow 브랜치 전략

이 가이드는 Git과 Jira를 처음 사용하는 분들도 쉽게 **브랜치를 만들고 기능을 개발**할 수 있도록 순서대로 설명합니다.  
**Git Flow 전략**을 기반으로 프로젝트를 효율적으로 관리하고, Jira 이슈와 연동해 작업 이력을 추적합니다.

---

### ✅ 시작하기 전에 알아야 할 것

#### 📌 기본 브랜치 설명

| 브랜치명 | 용도 |
|----------|------|
| `main` | 운영(배포) 버전. 항상 **안정된 코드**만 존재 |
| `dev-fe` | FE 개발자들이 작업을 합치는 브랜치 |
| `dev-be` | BE 개발자들이 작업을 합치는 브랜치 |
| `feature/*` | 새로운 기능 개발용 (develop에서 분기) |
| `bugfix/*` | 버그 수정용 (develop에서 분기) |
| `release/*` | 배포 전 최종 점검 (develop에서 분기, 이후 main과 develop에 병합) |
| `hotfix/*` | 운영 중 긴급 이슈 수정용 (main에서 분기)

---

### 🛠 브랜치 작업 흐름 (Step by Step)

#### 1. 프로젝트 클론 & 최신 브랜치 받기

```bash
git clone https://github.com/your-org/your-repo.git
cd your-repo
git checkout main
git pull origin main
```

#### 2. `dev` 브랜치 생성 (최초 1회만)

처음 프로젝트에 들어왔다면, `main`에서 `dev` 브랜치를 만들어야 합니다:

```bash
git checkout -b dev
git push -u origin dev
```

> 다음부터는 `dev` 브랜치에서만 작업을 시작합니다!

---

### 🌱 기능 개발 브랜치 만들기

#### 🔧 예시 상황
- 로그인 API 기능을 개발하려고 한다.
- Jira에서 이슈 키는 `PROJ-123`이다.

#### 💡 어떻게 브랜치 만들까?

```bash
# 항상 dev에서 시작
git checkout dev
git pull origin dev  # 최신 dev 상태로

# feature 브랜치 생성
git checkout -b feature/PROJ-123-login-api
```

> 브랜치 이름 형식: `feature/이슈키-작업설명` (하이픈으로 구분)

---

### ⬆️ 작업 완료 후 PR 만들기

1. 로컬 커밋 완료 후, 브랜치를 원격에 푸시:

```bash
git push -u origin feature/PROJ-123-login-api
```

2. GitHub에서 Pull Request 생성:

- **Base**: `develop`
- **Compare**: `feature/PROJ-123-login-api`

#### ✅ PR 제목 예시

```
[PROJ-123] 로그인 API 구현
```

#### 📄 PR 본문 템플릿

```
## 📌 관련 이슈
- Jira: [PROJ-123](https://your-jira-instance.atlassian.net/browse/PROJ-123)

## 🛠 작업 내용
- 로그인 API 컨트롤러 작성
- 예외 처리 및 유효성 검사 추가

## ✅ 체크리스트
- [ ] 로컬 테스트 완료
- [ ] 코드 리뷰 완료
- [ ] Jira 상태 변경

## 📎 기타 참고사항
- FE와 응답 포맷 협의 필요
```

> `.github/PULL_REQUEST_TEMPLATE.md` 파일로 위 내용을 자동화할 수 있어요.

---

### 🔀 병합 전략 요약

| From → To | 병합 방식 | PR 필수 | 조건 |
|-----------|------------|---------|-------|
| `feature/*` → `develop` | Squash Merge | ✅ | 리뷰 1명 이상 승인 + Jira 상태 업데이트 |
| `bugfix/*` → `develop` | Squash Merge | ✅ | 리뷰 1명 이상 승인 |
| `release/*` → `main`    | Merge Commit | ✅ | QA 완료 |
| `release/*` → `develop` | Merge Commit | ✅ | `main` 병합 직후 |
| `hotfix/*` → `main`     | Merge Commit | ✅ | 운영 긴급 대응 완료 |
| `hotfix/*` → `develop`  | Merge Commit | ✅ | `main` 병합 직후 |

---

### 📋 PR 전 체크리스트

- [ ] 브랜치명에 Jira 이슈 키 포함 (`feature/PROJ-xxx-...`)
- [ ] 커밋 메시지에 이슈 키 포함 (`fix(PROJ-xxx): 내용`)
- [ ] PR 제목에 `[PROJ-xxx] 작업 내용` 포함
- [ ] PR 본문에 Jira 링크, 작업 내역 포함
- [ ] Jira 상태를 적절히 변경 (In Progress → In Review → Done)

---

### 🔗 참고 링크

- Jira: https://your-jira-instance.atlassian.net/
- Git 전략 참고: [우아한형제들 Git 전략 가이드](https://techblog.woowahan.com/2553/)



## 🔐 회원가입 및 로그인 기능 (작성자: 이순재)

### 📌 User Flow

```mermaid
flowchart TD
    A[비회원 사용자] --> B[로그인 페이지 접속]
    B --> C{이메일 & 비밀번호 입력}
    C -->|로그인 성공| D[메인 페이지 이동]
    C -->|로그인 실패| E[에러 메시지 출력]
    B --> F[회원가입 버튼 클릭]
    F --> G[회원가입 페이지 이동]
    G --> H{이메일/닉네임 중복 확인}
    H -->|중복 없음| I[비밀번호, 닉네임 입력]
    I --> J{유효성 검사}
    J -->|통과| K[회원가입 완료 → 로그인 페이지 리다이렉트]
    J -->|실패| L[실패 메시지 출력]
🛠 Task Flow
1. 로그인 페이지
이메일, 비밀번호 입력

기능:

로그인 요청 처리

로그인 실패 시 에러 메시지 표시

이메일 기준 비밀번호 찾기 링크 제공

회원가입 버튼 → 회원가입 페이지로 이동

2. 회원가입 페이지
입력 항목:

이메일

이메일 확인 (중복 체크)

비밀번호

비밀번호 확인

닉네임 (중복 체크)

기능:

이메일/닉네임 중복 여부 확인

비밀번호 일치 여부 확인

유효성 검사 실패 시: 안내 메시지 출력

회원가입 성공 시: 로그인 페이지로 리다이렉트

📎 예외 처리 및 유효성 검사
이메일 중복 시: "이미 사용 중인 이메일입니다."

닉네임 중복 시: "이미 사용 중인 닉네임입니다."

비밀번호 불일치 시: "비밀번호가 일치하지 않습니다."

필수 항목 누락 시: "모든 항목을 입력해주세요."
---

## License

This project combines code from multiple open-source projects:

- Parts derived from [YOLOv5](https://github.com/ultralytics/yolov5)  
  Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.  
  See the LICENSE file for the full text.

- Parts derived from [MMPose](https://github.com/open-mmlab/mmpose)  
  Licensed under the **Apache License 2.0**.  
  See the LICENSE and NOTICE files for details.

Unless otherwise noted, modifications in this repository are distributed
under the AGPL-3.0 license due to copyleft requirements.