# ec2_app.py
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Form, File, UploadFile, Request, HTTPException, Depends
from fastapi.responses import JSONResponse
from typing import List, Dict, Optional
import os, re, torch, json, time, secrets, hmac, hashlib, asyncio, shutil, traceback, itertools, uuid
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import logging

# ---- 로컬 폴백 분석 (기존 코드 재사용) ----
from analyzer import analyze_pose_similarity
from mmpose.apis import init_model

app = FastAPI()

DEVICE = os.getenv("DEVICE", "cpu")
logger = logging.getLogger("uvicorn.error")
# ====== 로컬 폴백용 세팅 ======
def secure_filename(x: str) -> str:
    x = re.sub(r'[^A-Za-z0-9_.-]', '_', str(x))
    return x.strip('._') or "x"

def clean_session_dir(parent_dir, session_name):
    target = os.path.join(parent_dir, session_name)
    if os.path.isdir(target):
        shutil.rmtree(target, ignore_errors=True)

def init_worker():
    torch.set_num_threads(1)
    global MODEL
    cfg  = 'configs/wholebody_2d_keypoint/topdown_heatmap/coco-wholebody/td-hm_hrnet-w48_dark-8xb32-210e_coco-wholebody-384x288.py'
    # ckpt = 'https://download.openmmlab.com/mmpose/top_down/hrnet/hrnet_w48_coco_wholebody_384x288_dark-f5726563_20200918.pth'
    ckpt = 'checkpoints/hrnet_w48_coco_wholebody_384x288_dark-f5726563_20200918.pth'
    MODEL = init_model(cfg, ckpt, device=DEVICE)   # EC2 로컬 폴백은 일단 CPU

def sync_analyze(session_dir, session_name, poseType):
    try:
        clean_session_dir('outs', session_name)
        clean_session_dir('preprocessing', session_name)
        return analyze_pose_similarity(DEVICE, session_dir, session_name, poseType, MODEL, logger)
    except Exception:
        traceback.print_exc()
        raise
    finally:
        clean_session_dir('outs', session_name)
        clean_session_dir('preprocessing', session_name)

executor = ProcessPoolExecutor(max_workers=2, initializer=init_worker)

# ====== 워커(데스크톱 GPU) 관리 (Reverse WebSocket) ======
PSK = os.getenv("PSK", "change_me_to_long_random_psk____________________")
NONCE_TTL = 120

class Worker:
    def __init__(self, agent_id: str, ws: WebSocket):
        self.agent_id = agent_id
        self.ws = ws
        self.send_lock = asyncio.Lock()
        self.last_pong = time.time()

AGENTS: Dict[str, Worker] = {}                 # agentId -> Worker
JOB_WAITERS: Dict[str, asyncio.Future] = {}    # jobId -> Future(result)
_rr = itertools.count()

def _pick_worker() -> Optional[Worker]:
    if not AGENTS: return None
    ids = list(AGENTS.keys())
    return AGENTS[ids[next(_rr) % len(ids)]]

@app.websocket("/ws/agent")
async def ws_agent(ws: WebSocket):
    await ws.accept()
    agent_id = ws.query_params.get("agentId") or f"agent-{secrets.token_hex(4)}"

    # 등록
    worker = Worker(agent_id, ws)
    AGENTS[agent_id] = worker
    try:
        # 결과/에러 수신 루프
        while True:
            msg = await ws.receive()
            if "text" in msg:
                data = json.loads(msg["text"])
                t = (data.get("type") or "").upper()
                if t == "RESULT":
                    job_id = data.get("jobId")
                    logger.info(f'job_id end: {job_id}')
                    fut = JOB_WAITERS.pop(job_id, None)
                    if fut and not fut.done():
                        fut.set_result(data.get("data"))
                elif t == "ERROR":
                    job_id = data.get("jobId")
                    fut = JOB_WAITERS.pop(job_id, None)
                    if fut and not fut.done():
                        fut.set_exception(RuntimeError(data.get("message","worker error")))
            # 바이너리는 들어올 일이 없게 설계(이미지는 EC2→워커 방향)
    except WebSocketDisconnect as e:
        # receive_text()/receive_json() 사용 시 여기로 떨어짐
        logger.error(f"WebSocket disconnected: code={e.code}")
    except Exception as e:
        logger.error(f"WS handler error: code= {type(e).__name__} - {e} ")
    finally:
        AGENTS.pop(agent_id, None)

# ====== 오프로드 유틸: 저장된 파일들을 워커로 WS 전송 ======
def _collect_images(session_dir: str) -> List[Path]:
    p = Path(session_dir)
    return sorted([x for x in p.glob("*") if x.suffix.lower() in [".jpg",".jpeg",".png"]])

async def offload_to_worker(session_dir: str, roomId: str, round_name: str, poseType: str, timeout_s: int = 180):
    worker = _pick_worker()
    if not worker: return None  # 워커 없음
    files = _collect_images(session_dir)
    if not files:
        raise FileNotFoundError(f"no images in {session_dir}")

    job_id = str(uuid.uuid4())
    logger.info(f'worker_id start: {worker.agent_id} | job_id: {job_id}')
    meta = {
        "type": "PROCESS",
        "jobId": job_id,
        "roomId": roomId,
        "round": round_name,
        "count": len(files),
        "meta": {
            "poseType": poseType,
            "clear_inputs": True,
            "filenames": [f.name for f in files]
        }
    }

    fut = asyncio.get_running_loop().create_future()
    JOB_WAITERS[job_id] = fut

    try:
        async with worker.send_lock:
            await worker.ws.send_text(json.dumps(meta))
            # 이미지 바이너리 연속 전송
            for f in files:
                data = await asyncio.to_thread(f.read_bytes)
                await worker.ws.send_bytes(data)
                await asyncio.sleep(0)
            # END 신호 쓰고 싶으면: await worker.ws.send_text(json.dumps({"type":"END","jobId":job_id}))
        # 결과 대기
        return await asyncio.wait_for(fut, timeout=timeout_s)
    except Exception as e:
        logger.info(f"WS connect failed: {e}")
        if not fut.done(): fut.cancel()
        try: await worker.ws.close()
        except: pass
        AGENTS.pop(worker.agent_id, None)
        return None

# ====== 입력 파서(Form/JSON 겸용) ======
async def parse_analyze_req(
    request: Request,
    roomId: str | None = Form(None),
    poseType: str | None = Form(None),
    round_: int | None = Form(None, alias="round"),
    files: List[UploadFile] | None = None
):
    # Form/multipart
    if roomId is not None and poseType is not None and round_ is not None:
        return {"roomId": roomId, "poseType": poseType, "round": round_, "files": files}

    # JSON
    try:
        data = await request.json()
    except Exception:
        raise HTTPException(status_code=422, detail="roomId/poseType/round required")

    room = data.get("roomId") or data.get("room_id") or data.get("session")
    pose = data.get("poseType") or data.get("pose_type")
    rnd  = data.get("round") or data.get("roundNo") or data.get("round_no")
    if room is None or pose is None or rnd is None:
        raise HTTPException(status_code=422, detail="roomId/poseType/round required")
    try:
        rnd = int(rnd)
    except:
        raise HTTPException(status_code=422, detail="round must be int")
    return {"roomId": room, "poseType": pose, "round": rnd, "files": None}

# ====== REST: 워커 있으면 WS로 오프로드, 없으면 로컬 폴백 ======
@app.post("/analyze-session")
async def analyze_session(req = Depends(parse_analyze_req)):
    session   = req["roomId"]
    poseType  = req["poseType"]
    round_str = secure_filename(str(req["round"]))

    session_dir = os.path.join('resources', secure_filename(session), round_str)
    os.makedirs(session_dir, exist_ok=True)

    # 디렉토리 검증
    if not os.path.isdir(session_dir):
        return JSONResponse(content={"rankings": [], "offloaded": False}, status_code=400)

    # 1) 워커 있으면 오프로드 시도
    try:
        off = await offload_to_worker(session_dir, session, round_str, poseType)
        logger.info(f"offload: {off}")
        if off is not None:
            return JSONResponse(content={"rankings": off, "offloaded": True})
    except Exception as e:
        logger.info("offload failed:", e)

    # 2) 로컬 폴백
    try:
        loop = asyncio.get_running_loop()
        res = await loop.run_in_executor(executor, sync_analyze, session_dir, session, poseType)
        logger.info(f"ec2 res: {res}")
        return JSONResponse(content={"rankings": res, "offloaded": False})
    except Exception as e:
        traceback.print_exc()
        return JSONResponse(content={"rankings": [], "offloaded": False}, status_code=500)
