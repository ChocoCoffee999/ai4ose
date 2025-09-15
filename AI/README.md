## 설치 가이드

아래 순서대로 프로젝트 환경을 설정해 주세요.

### 0. 빌드 환경 생성 (예: Anaconda 환경)

```bash
conda create --name <환경명> python=3.10.18
conda activate <환경명>
```

### 1. MMPose 라이브러리 설치

```bash
pip install -r requirements.txt
pip install openmim

# OpenMMLab 관련 패키지 설치
mim install mmengine==0.10.7
mim install mmcv==2.1.0
mim install mmdet==3.2.0

# 현재 디렉토리를 개발 모드로 설치
pip install -e .
```

### 2. YOLOv5 라이브러리 설치 (설치 중 일부 경고나 에러는 무시 가능)

```bash
cd yolov5
pip install -r requirements.txt
cd ..
```

### 3. 핵심 라이브러리 충돌 제거 및 추가 설치

```bash
pip install numpy==1.23.5
pip install opencv-python==4.7.0.72
pip install scikit-learn
```

---

설치 중 문제가 발생할 경우, Python 버전 및 의존성 충돌 여부를 확인해 주세요.
