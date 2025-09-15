# Ultralytics 🚀 AGPL-3.0 License - https://ultralytics.com/license
import argparse
import os
import sys
from pathlib import Path

import torch

FILE = Path(__file__).resolve()
ROOT = FILE.parents[0]  # YOLOv5 root directory
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))  # add ROOT to PATH
ROOT = Path(os.path.relpath(ROOT, Path.cwd()))  # relative

from ultralytics.utils.plotting import save_one_box

from models.common import DetectMultiBackend
from utils.dataloaders import LoadImages
from utils.general_optipine import (
    check_img_size,
    increment_path,
    non_max_suppression,
    scale_boxes,
)
from utils.torch_utils import select_device, smart_inference_mode

def run_yolo(source, device, project, name):
    imgsz=(640, 640)
    conf_thres=0.25
    iou_thres=0.45
    max_det=1000
    classes=[0]
    agnostic_nms=False
    augment=False
    vid_stride=1

    source = str(source)

    # Directories
    save_dir = increment_path(Path(project) / name, exist_ok=True,  mkdir=True)  # increment run

    # Load model
    weights="yolov5/yolov5s.pt"
    data="yolov5/data/coco128.yaml"
    half=False
    dnn=False
    device = select_device(device)
    model = DetectMultiBackend(weights, device=device, dnn=dnn, data=data, fp16=half)

    stride, names, pt = model.stride, model.names, model.pt
    imgsz = check_img_size(imgsz, s=stride)  # check image size

    # Dataloader
    bs = 1  # batch_size
    dataset = LoadImages(source, img_size=imgsz, stride=stride, auto=pt, vid_stride=vid_stride)

    # Run inference
    model.warmup(imgsz=(1 if pt or model.triton else bs, 3, *imgsz))  # warmup
    
    for path, im, im0s, _, _ in dataset:
        im = torch.from_numpy(im).to(model.device)
        im = im.half() if model.fp16 else im.float()  # uint8 to fp16/32
        im /= 255  # 0 - 255 to 0.0 - 1.0
        if len(im.shape) == 3:
            im = im[None]  # expand for batch dim

        # Inference
        pred = model(im, augment=augment)
        
        # NMS
        pred = non_max_suppression(pred, conf_thres, iou_thres, classes, agnostic_nms, max_det=max_det)

        # Process predictions
        for _, det in enumerate(pred):  # per image
            p, im0 = Path(path), im0s.copy()

            imc = im0.copy() # for save_crop
            if len(det):
                # Rescale boxes from img_size to im0 size
                det[:, :4] = scale_boxes(im.shape[2:], det[:, :4], im0.shape).round()

                if len(det) == 1:
                    # margin 확장
                    x1, y1, x2, y2, _, cls = det[0]
                    w, h = x2 - x1, y2 - y1
                    margin = 0.15
                    x1 = max(0, int(x1 - w * margin))
                    y1 = max(0, int(y1 - h * margin))
                    x2 = min(im0.shape[1], int(x2 + w * margin))
                    y2 = min(im0.shape[0], int(y2 + h * margin))
                    xyxy = torch.tensor([x1, y1, x2, y2], device=det.device, dtype=torch.float32)
                    c = int(cls)
                else:
                    # 여러 개면 가장 큰 박스만
                    areas = (det[:, 2] - det[:, 0]) * (det[:, 3] - det[:, 1])
                    max_idx = areas.argmax()
                    xyxy = det[max_idx, :4]
                    c = int(det[max_idx, 5])

                save_one_box(xyxy, imc, file=save_dir / "crops" / names[c] / f"{p.stem}.jpg", BGR=True)