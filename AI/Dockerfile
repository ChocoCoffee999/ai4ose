FROM python:3.10

WORKDIR /app

ENV PYTHONUNBUFFERED=1 DEVICE=cpu

RUN apt-get update && apt-get install -y libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --upgrade pip
RUN --mount=type=cache,target=/root/.cache/pip pip install torch==2.7.1 torchvision==0.22.1 torchaudio==2.7.1

COPY ./requirements.txt /app/requirements.txt
COPY ./yolov5/requirements.txt /app/yolov5/requirements.txt
COPY ./requirements /app/requirements

RUN --mount=type=cache,target=/root/.cache/pip pip install -r /app/requirements.txt
RUN --mount=type=cache,target=/root/.cache/pip pip install openmim
RUN --mount=type=cache,target=/root/.cache/pip mim install mmengine==0.10.7
RUN --mount=type=cache,target=/root/.cache/pip mim install mmcv==2.1.0 -f https://download.openmmlab.com/mmcv/dist/cpu/torch2.7.1/index.html
RUN --mount=type=cache,target=/root/.cache/pip mim install mmdet==3.2.0
RUN --mount=type=cache,target=/root/.cache/pip pip install -r /app/yolov5/requirements.txt

RUN --mount=type=cache,target=/root/.cache/pip pip install numpy==1.23.5 opencv-python==4.7.0.72 scikit-learn "fastapi[all]"

COPY . /app