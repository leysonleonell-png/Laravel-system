<?php

return [
    'enabled' => env('ADMIN_FACE_ENABLED', true),
    'python' => env('FACE_PYTHON', storage_path('app/private/face-runtime/python.exe')),
    'detector' => storage_path('app/private/face-models/yunet.onnx'),
    'recognizer' => storage_path('app/private/face-models/sface.onnx'),
    'threshold' => 0.55,
];
