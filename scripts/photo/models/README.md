# Models of the Photo Studio

Run on the person's own device (scripts/photo/worker.ts); photos never leave it. Copied to public/vendor/photo by scripts/photo/build.mjs.

| File | What | From | Licence |
|---|---|---|---|
| `modnet.onnx` | MODNet, portrait matting (half precision, `model_fp16.onnx`; the 8-bit one is half the size but slower here and cuts holes) | https://huggingface.co/Xenova/modnet, original https://github.com/ZHKKKe/MODNet | Apache 2.0 |
| `face.onnx` | Ultra-Light-Fast face detector (`version-RFB-320.onnx`): where a face is, not whose | https://github.com/Linzaer/Ultra-Light-Fast-Generic-Face-Detector-1MB | MIT |

They run with onnxruntime-web (MIT). HEIC photos are opened by libheif-js (LGPL 3.0), kept as a file of its own, unchanged.
