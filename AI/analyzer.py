import os, shutil
import torch
import subprocess
import glob
from demo.image_demo_optipine import main_ret_keypoints
from yolov5.detect_optipine import run_yolo
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
import traceback

def analyze_pose_similarity(device, input_dir, session_name, pose_type, model, logger):
    # --- 공통 설정 변수 ---
    preprocess_dir = './preprocessing'
    device_str = device
    pose_type = pose_type.upper()

    # --- YOLOv5 실행 ---
    try:
        run_yolo(input_dir, device_str, preprocess_dir, session_name)
    except Exception as e:
        traceback.print_exc()
        print(f'❌ YOLO failed on {input_dir}: {e}')
        return [], None, None

    # --- Crop된 이미지 목록 가져오기 ---
    crop_dir = os.path.join(preprocess_dir, session_name, 'crops', 'person')
    input_files = {
        os.path.splitext(f)[0].lower(): f
        for f in os.listdir(input_dir)
        if f.lower().endswith(('.png', '.jpg', '.jpeg'))
    }

    cropped_files = {
        os.path.splitext(f)[0].lower(): f
        for f in os.listdir(crop_dir)
        if f.lower().endswith(('.png', '.jpg', '.jpeg'))
    }

    # ✅ 누락된 파일 복사
    for name, original_file in input_files.items():
        if name not in cropped_files:
            src_path = os.path.join(input_dir, original_file)
            # 원본 확장자 유지해서 복사
            dst_path = os.path.join(crop_dir, original_file)
            shutil.copy(src_path, dst_path)
            print(f'⚠️ YOLO crop 없음 → 원본 복사: {original_file}')
            
    all_files = glob.glob(os.path.join(crop_dir, '*'))
    cropped_imgs = [f for f in all_files if f.lower().endswith(('.png', '.jpg'))]

    user_keypoints = {}
    user_name = {}
    ai_keypoints = None
    c = 0

    for crop_img in cropped_imgs:
        try:
            keypoint = main_ret_keypoints(crop_img, model)
            file_name = os.path.splitext(os.path.basename(crop_img))[0]
            if file_name == 'gen_image':
                ai_keypoints = keypoint
            else:
                user_keypoints[c] = keypoint
                user_name[c] = file_name
                c += 1
        except Exception as e:
            print(f'❌ RTMPose failed on {crop_img}: {e}')
            continue

    if ai_keypoints is None or len(user_keypoints) == 0:
        print("❌ AI 또는 사용자 키포인트를 추출하지 못했습니다.")
        return {"rankings": []}

    results = []
    ai_kpts = ai_keypoints.pred_instances.keypoints[0]
    ai_scores = ai_keypoints.pred_instances.keypoint_scores[0]

    # --- 공통 함수 정의 ---
    def is_valid_chain(kpts, scores, indices, threshold=0.3):
        if all(scores[i] >= threshold for i in indices):
            return np.array([kpts[i] for i in indices])
        return None

    def normalize_part(kpts):
        center = np.mean(kpts, axis=0)
        normed = kpts - center
        scale = np.linalg.norm(normed)
        return normed / scale if scale > 0 else normed

    def cosine_score(vec1, vec2):
        if np.linalg.norm(vec1) == 0 or np.linalg.norm(vec2) == 0:
            return 0
        return cosine_similarity(vec1.reshape(1, -1), vec2.reshape(1, -1))[0][0]

    hand_indices = {
        'left_wrist': 91,
        'right_wrist': 112,
        'left': {
            'thumb': [92, 93, 94, 95],
            'index': [96, 97, 98, 99],
            'middle': [100, 101, 102, 103],
            'ring': [104, 105, 106, 107],
            'pinky': [108, 109, 110, 111],
        },
        'right': {
            'thumb': [113, 114, 115, 116],
            'index': [117, 118, 119, 120],
            'middle': [121, 122, 123, 124],
            'ring': [125, 126, 127, 128],
            'pinky': [129, 130, 131, 132],
        }
    }

    def get_finger_vectors(kpts):
        return [kpts[i + 1] - kpts[i] for i in range(len(kpts) - 1)]

    def calculate_hand_score(kpts1, scores1, kpts2, scores2, finger_parts):
        sims = []
        for finger in finger_parts.values():  # thumb/index/middle/ring/pinky
            if all(scores1[i] >= 0.3 for i in finger) and all(scores2[i] >= 0.3 for i in finger):
                f1 = np.array([kpts1[i] for i in finger])
                f2 = np.array([kpts2[i] for i in finger])
                vec1 = np.array(get_finger_vectors(f1)).flatten()
                vec2 = np.array(get_finger_vectors(f2)).flatten()
                sims.append(cosine_score(vec1, vec2))
                logger.info(cosine_score(vec1, vec2))
            else:
                sims.append(-1.0)
                logger.info(-1.0)
        return np.mean(sims) if sims else 0

    # === hands ===
    if pose_type == 'HANDS':
        for user_idx, pose in user_keypoints.items():
            user_kpts = pose.pred_instances.keypoints[0]
            user_scores = pose.pred_instances.keypoint_scores[0]

            left_score = calculate_hand_score(user_kpts, user_scores, ai_kpts, ai_scores, hand_indices['left'])
            right_score = calculate_hand_score(user_kpts, user_scores, ai_kpts, ai_scores, hand_indices['right'])

            total_score = (left_score + right_score) / 2
            results.append((user_idx, total_score))

    # === full_body === (기존 body)
    elif pose_type == 'FULL_BODY':
        full_body_parts = {
            1: [5, 7, 9],        # 왼팔
            2: [6, 8, 10],        # 오른팔
            3: [5, 6, 11, 12],    # 몸통
            4: [11, 13, 15],      # 왼다리
            5: [12, 14, 16]       # 오른다리
        }

        def compute_body_similarity(k1, s1, k2, s2):
            part_sims = []
            for i, indices in full_body_parts.items():
                part1 = is_valid_chain(k1, s1, indices)
                part2 = is_valid_chain(k2, s2, indices)
                if part1 is not None and part2 is not None:
                    vec1 = normalize_part(part1).flatten()
                    vec2 = normalize_part(part2).flatten()
                    part_sims.append(cosine_score(vec1, vec2))
                    logger.info(cosine_score(vec1, vec2))
                else:
                    part_sims.append(-1.0)
                    logger.info(-1.0)
            return np.mean(part_sims) if part_sims else 0

        for user_idx, pose in user_keypoints.items():
            user_kpts = pose.pred_instances.keypoints[0]
            user_scores = pose.pred_instances.keypoint_scores[0]
            score = compute_body_similarity(user_kpts, user_scores, ai_kpts, ai_scores)
            results.append((user_idx, score))

    # === body === (팔 + 손)
    elif pose_type == 'BODY':
        arm_parts = {
            1: [5, 7, 9],  # 왼팔
            2: [6, 8, 10]   # 오른팔
        }

        def compute_arm_and_hand_score(k1, s1, k2, s2):
            scores = []

            # 팔 유사도
            for _, indices in arm_parts.items():
                part1 = is_valid_chain(k1, s1, indices)
                part2 = is_valid_chain(k2, s2, indices)
                if part1 is not None and part2 is not None:
                    vec1 = normalize_part(part1).flatten()
                    vec2 = normalize_part(part2).flatten()
                    scores.append(cosine_score(vec1, vec2))
                    logger.info(cosine_score(vec1, vec2))
                else:
                    scores.append(-1.0)
                    logger.info(-1.0)
                

            # 손 유사도
            left_hand = calculate_hand_score(k1, s1, k2, s2, hand_indices['left'])
            right_hand = calculate_hand_score(k1, s1, k2, s2, hand_indices['right'])
            scores.append(left_hand)
            scores.append(right_hand)

            return np.mean(scores) if scores else 0

        for user_idx, pose in user_keypoints.items():
            user_kpts = pose.pred_instances.keypoints[0]
            user_scores = pose.pred_instances.keypoint_scores[0]
            score = compute_arm_and_hand_score(user_kpts, user_scores, ai_kpts, ai_scores)
            results.append((user_idx, score))

    # === 결과 정렬 및 반환 ===
    sorted_results = sorted(results, key=lambda x: -x[1])
    rankings = [{"id": user_name[idx], "rank": float(np.clip((float(score) + 1.0) / 2.0, 0.0, 1.0))} for _, (idx, score) in enumerate(sorted_results)]
    return rankings

    
def is_valid_chain(kpts, scores, indices, threshold=0.3):
    if all(scores[i] >= threshold for i in indices):
        return np.array([kpts[i] for i in indices])
    return None

def vector_angle(v1, v2):
    v1_u = v1 / np.linalg.norm(v1) if np.linalg.norm(v1) > 0 else v1
    v2_u = v2 / np.linalg.norm(v2) if np.linalg.norm(v2) > 0 else v2
    dot_product = np.clip(np.dot(v1_u, v2_u), -1.0, 1.0)
    return np.degrees(np.arccos(dot_product))