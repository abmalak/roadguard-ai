# RoadGuard AI — Frontend Prototype

A responsive, frontend-only road damage inspection workspace. No Flask server or backend database is used.

## Run locally
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Start a local static server from this folder:
   - Python: `python -m http.server 8000`
   - Or use the VS Code Live Server extension.
4. Visit `http://localhost:8000`.

Do not open `index.html` directly with `file://`; ES modules and browser security restrictions require a local server.

## Implemented now
- Five navigable views: Overview, AI Inspector, Processing Lab, Analytics, Reports.
- Responsive navy/teal engineering dashboard interface.
- Road image upload, drag/drop, preview and local inspection history.
- Browser Canvas processing: grayscale, Gaussian blur, Sobel edge approximation, threshold.
- Dashboard activity chart using Chart.js.
- PDF export using jsPDF.
- LocalStorage history (browser-local; no server/database).
- Isolated model adapter in `js/detection.js`.

## Important: YOLO is intentionally not connected yet
The inspector does not fabricate predictions. Detection remains disabled until `best.onnx` and its exact input/output specifications are supplied. See `models/README.txt` and `js/detection.js`.

When ready, add ONNX Runtime Web and implement model-specific preprocessing, inference, output decoding, confidence filtering, non-maximum suppression and bounding-box rendering in the detection module. The UI and other pages can remain unchanged.

## External libraries
Chart.js and jsPDF are loaded from public CDNs, so an internet connection is needed for charts and PDF export. The core upload and Canvas processing features run locally in the browser.

