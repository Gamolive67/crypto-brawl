# Asset pipeline
    pip install pillow numpy opencv-python scipy
    python tools/assets/process_all.py            # needs Pic.zip in the project root (or --zip PATH)
    cd tools/assets/preview && npm install && npm run dev   # http://localhost:5173
Flags: --only NAME, --no-upscale, --tolerance N, --preview-only
Multi-page atlases are listed in assets/processed/atlases/manifest.json; animations.json frames carry their texture key.
