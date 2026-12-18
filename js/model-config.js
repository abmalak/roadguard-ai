/*
 * ROADGUARD MODEL CONFIGURATION
 * Update only after receiving the trained best.onnx file and its exact
 * preprocessing, input tensor, output tensor, and decoding specifications.
 */
export const MODEL_CONFIG = {
  modelUrl: "./models/best.onnx",
  enabled: false,
  input: {
    name: null,          // e.g. "images" - confirm from your ONNX model
    width: null,         // e.g. 640 - confirm from your model
    height: null,        // e.g. 640 - confirm from your model
    layout: "NCHW",      // confirm NCHW or NHWC
    colorOrder: "RGB",   // confirm RGB or BGR
    normalization: "0_TO_1" // confirm exact training preprocessing
  },
  output: {
    names: [],           // inspect the model to fill this in
    format: null         // specify exact YOLO export/output format
  },
  confidenceThreshold: 0.25,
  iouThreshold: 0.45,
  classNames: {
    0: "D00 — Longitudinal crack",
    1: "D10 — Transverse crack",
    2: "D20 — Alligator crack",
    3: "D40 — Pothole"
  }
};
