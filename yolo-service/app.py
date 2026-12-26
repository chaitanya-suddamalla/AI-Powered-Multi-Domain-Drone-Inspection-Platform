import io
import logging
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("aeroinspect-yolo")

MODEL_PATH = Path(os.getenv("YOLO_MODEL_PATH", "/models/aeroinspect.pt"))
MAX_IMAGE_BYTES = 10 * 1024 * 1024
model = None
model_error = "YOLO weights are not configured."

if MODEL_PATH.is_file():
    try:
        model = YOLO(str(MODEL_PATH))
        model_error = ""
        logger.info("Loaded YOLO weights from %s", MODEL_PATH.name)
    except Exception as exc:
        model_error = "Configured YOLO weights could not be loaded; inspect the inference service logs."
        logger.exception("Failed to load YOLO weights")

app = FastAPI(title="AeroInspect YOLO inference", version="1.0.0")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "modelAvailable": model is not None,
        "model": "YOLO" if model is not None else None,
        "message": model_error or "YOLO model is ready.",
    }


@app.post("/predict")
async def predict(request: Request, domain: str = Query(min_length=1, max_length=100)):
    if model is None:
        raise HTTPException(status_code=503, detail=model_error)

    image_bytes = await request.body()
    if not image_bytes or len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be non-empty and no larger than 10 MB.")
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.") from None

    try:
        result = model.predict(source=image, verbose=False)[0]
    except Exception:
        logger.exception("YOLO inference failed for domain %s", domain)
        raise HTTPException(status_code=500, detail="YOLO inference failed.") from None

    detections = []
    for box in result.boxes:
        class_id = int(box.cls.item())
        detections.append(
            {
                "className": result.names[class_id],
                "confidence": float(box.conf.item()),
                "severity": "UNASSESSED",
                "boundingBox": {
                    "x1": float(box.xyxy[0][0].item()),
                    "y1": float(box.xyxy[0][1].item()),
                    "x2": float(box.xyxy[0][2].item()),
                    "y2": float(box.xyxy[0][3].item()),
                },
            }
        )

    return {
        "modelAvailable": True,
        "model": "YOLO",
        "domain": domain,
        "imageWidth": image.width,
        "imageHeight": image.height,
        "detections": detections,
    }
