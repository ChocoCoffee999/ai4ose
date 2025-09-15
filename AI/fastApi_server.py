from fastapi import FastAPI
import asyncio, json, os, hmac, hashlib, secrets, time
from pathlib import Path
import websockets  # pip install websockets
import logging

app = FastAPI()

EC2_WS_URL = os.getenv("EC2_WS_URL", "ws://localhost:8080/ws/agent")
AGENT_ID   = os.getenv("AGENT_ID", "desk-001")
GPU_SLOTS  = int(os.getenv("GPU_SLOTS", "1"))
DEVICE = os.getenv("DEVICE", "cpu")

# 동시에 몇 개까지 추론 돌릴지 제어
sem = asyncio.Semaphore(GPU_SLOTS)
# WS 송신 충돌 방지용 락 (RESULT/에러/즉시 PONG 등)
send_lock = asyncio.Lock()

logger = logging.getLogger("uvicorn.error")
# ---- 너가 이미 가진 유틸/분석 코드 재사용 ----
from analyzer import analyze_pose_similarity
from mmpose.apis import init_model
import re, shutil, traceback

logging.basicConfig(level=logging.DEBUG)
logging.getLogger("websockets.protocol").setLevel(logging.DEBUG)
logging.getLogger("websockets.client").setLevel(logging.DEBUG)

MODEL = None
def _safe_name(s: str) -> str:
    return re.sub(r'[^a-zA-Z0-9._-]', '_', s)[:64] or "session"

def sniff_ext(data: bytes) -> str:
    if data.startswith(b'\x89PNG\r\n\x1a\n'): return 'png'
    if data[:3] == b'\xff\xd8\xff': return 'jpg'
    raise ValueError("unsupported image format (expect jpg/png)")

def clean_session_dir(parent_dir, session_name):
    target = os.path.join(parent_dir, session_name)
    if os.path.isdir(target):
        shutil.rmtree(target, ignore_errors=True)

def sync_analyze(session_dir, session_name, poseType):
    try:
        clean_session_dir('outs', session_name)
        clean_session_dir('preprocessing', session_name)
        res = analyze_pose_similarity(DEVICE, session_dir, session_name, poseType, MODEL, logger)
        logger.info(res)
        return res
    except Exception:
        traceback.print_exc()
        raise
    finally:
        clean_session_dir('outs', session_name)
        clean_session_dir('preprocessing', session_name)

def init_model_once():
    global MODEL
    if MODEL is None:
        cfg = 'configs/wholebody_2d_keypoint/topdown_heatmap/coco-wholebody/td-hm_hrnet-w48_dark-8xb32-210e_coco-wholebody-384x288.py'
        # ckpt = 'https://download.openmmlab.com/mmpose/top_down/hrnet/hrnet_w48_coco_wholebody_384x288_dark-f5726563_20200918.pth'
        ckpt = 'checkpoints/hrnet_w48_coco_wholebody_384x288_dark-f5726563_20200918.pth'
        MODEL = init_model(cfg, ckpt, device=DEVICE)  # 단일 GPU

# ---- 간단 HMAC 챌린지 응답 (향후 헬로 핸드셰이크에 쓸 용도) ----
def hmac_sig(key: str, msg: str) -> str:
    return hmac.new(key.encode(), msg.encode(), hashlib.sha256).hexdigest()

async def process_and_reply(ws, jobId, session_dir, session_name, poseType, round_name, roomId):
    """추론은 백그라운드 태스크로 실행 → 수신 루프를 막지 않음"""
    try:
        async with sem:
            init_model_once()
            loop = asyncio.get_running_loop()
            results = await loop.run_in_executor(None, sync_analyze, str(session_dir), session_name, poseType)
        async with send_lock:
            await ws.send(json.dumps({
                "type": "RESULT",
                "jobId": jobId,
                "roomId": roomId,
                "round": round_name,
                "data": results
            }))
    except Exception as e:
        # 실패 시에도 에러를 WS로 알려줌
        async with send_lock:
            await ws.send(json.dumps({
                "type": "ERROR",
                "jobId": jobId,
                "message": f"analyze failed: {e}"
            }))

async def handle_process(ws, meta):
    # meta 예: {type:PROCESS, jobId, roomId, round, count, meta:{poseType,...,filenames}}
    jobId = meta.get("jobId")
    roomId    = meta.get("roomId")
    count     = int(meta.get("count", 1))
    meta_data = meta.get("meta") or {}
    poseType  = meta_data.get("poseType", "body")
    round_name = _safe_name(str(meta.get("round", "r0")))
    session_name = _safe_name(roomId)

    session_dir = Path("resources") / session_name / round_name
    session_dir.mkdir(parents=True, exist_ok=True)

    # 입력 폴더 비우기 옵션
    if bool(meta_data.get("clear_inputs", True)):
        for p in session_dir.glob("*"):
            if p.is_file(): p.unlink()
            else: shutil.rmtree(p, ignore_errors=True)

    filenames = meta_data.get("filenames") or []
    total_limit    = int(meta_data.get("total_limit", 20 * 1024 * 1024))
    per_file_limit = int(meta_data.get("per_file_limit", 4 * 1024 * 1024))
    acc = 0

    # 파일 N장 수신. 중간에 텍스트 PING이 끼면 즉시 PONG 후 계속.
    i = 0
    while i < count:
        msg = await ws.recv()
        if isinstance(msg, (bytes, bytearray)):
            data = msg
            size = len(data)
            acc += size
            if size > per_file_limit or acc > total_limit:
                async with send_lock:
                    await ws.send(json.dumps({"type":"ERROR","jobId": jobId, "message":"payload too large"}))
                return
            ext = sniff_ext(data)
            if i < len(filenames) and filenames[i]:
                base = _safe_name(filenames[i].rsplit('.',1)[0])
                fname = f"{base}.{ext}"
            else:
                fname = f"img_{i:04d}.{ext}"
            with open(session_dir / fname, "wb") as f:
                f.write(data)
            i += 1
        else:
            # 텍스트 프레임 처리
            try:
                data = json.loads(msg)
            except Exception:
                continue
            t = (data.get("type") or "").upper()
            # 그 외 텍스트는 무시(프로토콜상 올 게 없음)

    # 파일 수신 끝 → 추론은 백그라운드 태스크로 넘기고 즉시 반환(수신 루프 계속 돌게)
    asyncio.create_task(process_and_reply(ws, jobId, session_dir, session_name, poseType, round_name, roomId))

async def connect_once():
    # 예: wss://ec2/ws/agent?agentId=desk-001
    uri = f"{EC2_WS_URL}?agentId={AGENT_ID}"
    async with websockets.connect(uri, max_size=None, ping_interval=30, ping_timeout=90, close_timeout=10) as ws:
        logger.info("WS Connect Success")
        while True:
            msg = await ws.recv()
            if isinstance(msg, (bytes, bytearray)):
                # 설계상 서버→에이전트로는 PROCESS 이후의 파일만 바이너리로 옴
                # 여기로 떨어지면 프로토콜 위반 가능성 → 무시
                continue

            # 텍스트 프레임
            try:
                data = json.loads(msg)
            except Exception:
                continue
            t = (data.get("type") or "").upper()
            if t == "PROCESS":
                # 파일 수신 + 백그라운드 추론 태스크 스케줄
                await handle_process(ws, data)
            else:
                # 기타 타입은 무시
                pass

async def connect_loop():
    # 즉시 연결 시도, 실패하면 백오프(최대 5분)
    backoff = 1
    while True:
        try:
            await connect_once()
            backoff = 1  # 정상 종료면 초기화
        except Exception as e:
            logger.info(f"WS connect failed: {e}")
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 300)  # 최대 5분

@app.on_event("startup")
async def _startup():
    asyncio.create_task(connect_loop())

# (선택) 수동 트리거 API: http GET /connect-now → 즉시 재시도
kick = asyncio.Event()
@app.get("/connect-now")
async def connect_now():
    kick.set()
    return {"ok": True}