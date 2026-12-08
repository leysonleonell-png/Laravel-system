import json
import sys
import cv2
import numpy as np

try:
    image = cv2.imread(sys.argv[3])
    if image is None or max(image.shape[:2]) > 1280:
        raise ValueError("Invalid image")
    height, width = image.shape[:2]
    detector = cv2.FaceDetectorYN.create(sys.argv[1], "", (width, height), 0.9)
    _, faces = detector.detect(image)
    if faces is None or len(faces) != 1 or min(faces[0][2:4]) < 80:
        raise ValueError("One clear face required")
    recognizer = cv2.FaceRecognizerSF.create(sys.argv[2], "")
    aligned = recognizer.alignCrop(image, faces[0])
    if cv2.Laplacian(cv2.cvtColor(aligned, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var() < 25:
        raise ValueError("Blurry image")
    embedding = recognizer.feature(aligned).flatten()
    if not np.isfinite(embedding).all():
        raise ValueError("Invalid embedding")
    print(json.dumps({"embedding": embedding.tolist()}))
except Exception:
    print(json.dumps({"error": "Face could not be read"}))
    sys.exit(1)
