import os
from pathlib import Path

os.environ["SONICAID_ALLOWED_ORIGINS"] = "https://khushx11-sonic-aid.vercel.app"
os.environ["SONICAID_ESC10_MODEL"] = str(Path(__file__).parent / "ml/artifacts/esc10.joblib")
os.environ.setdefault("OMP_NUM_THREADS", "1")

from backend.app.main import app

import hashlib
import numpy as np
from fastapi import HTTPException, Request, Response
from backend.app.services.inference_service import get_inference_service

artifacts = Path(__file__).parent / "ml/artifacts"
expected = "75c03c1a29d257d572930a8ca2faf9921556d7c2562fda6dc023ae61307ce7fc"
if hashlib.sha256((artifacts / "esc10.joblib").read_bytes()).hexdigest() != expected:
    raise RuntimeError("ESC-10 model integrity check failed")


def classify(data: bytes):
    if len(data) != 160000:
        raise HTTPException(422, "Expected five seconds of mono PCM16 at 16 kHz.")
    samples = np.frombuffer(data, dtype="<i2").astype(np.float32) / 32768
    if not samples.any():
        raise HTTPException(422, "Silent clip. Choose an audible sound.")
    label, confidence = get_inference_service().predict_window(samples)
    return {"label": str(label), "score": float(confidence), "model": "ESC-10"}


@app.get("/api/example")
def example(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return classify((artifacts / "bark.pcm").read_bytes())


@app.post("/api/classify")
async def clip(request: Request):
    if request.headers.get("content-type") != "application/octet-stream":
        raise HTTPException(415, "Expected PCM bytes.")
    data = bytearray()
    async for part in request.stream():
        if len(data) + len(part) > 160000:
            raise HTTPException(413, "Clip too long.")
        data.extend(part)
    return classify(bytes(data))
