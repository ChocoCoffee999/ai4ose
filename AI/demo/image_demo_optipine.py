# Copyright (c) OpenMMLab. All rights reserved.
from mmpose.apis import inference_topdown
from mmpose.structures import merge_data_samples

def main_ret_keypoints(img_path, model):

    # inference a single image
    result = inference_topdown(model, img_path)
    return result[0] if len(result) == 1 else merge_data_samples(result)