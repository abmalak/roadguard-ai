const descriptions = {
  original: ["Original image", "The unmodified input image, used as the reference for all processing operations."],
  grayscale: ["Grayscale", "Converts color pixels into intensity values using a weighted RGB luminance approximation."],
  blur: ["Gaussian blur", "Applies a small Gaussian-like smoothing kernel to reduce fine detail and image noise."],
  canny: ["Canny-style edges", "A simplified gradient-magnitude edge preview. It is not a full Canny implementation with non-maximum suppression and hysteresis."],
  threshold: ["Thresholding", "Converts grayscale pixels into black and white using a fixed intensity threshold."]
};

export function getFilterDescription(name) { return descriptions[name] || descriptions.original; }

export function processImage(sourceCanvas, outputCanvas, mode) {
  const w = sourceCanvas.width, h = sourceCanvas.height;
  outputCanvas.width = w; outputCanvas.height = h;
  const srcCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });
  const outCtx = outputCanvas.getContext("2d", { willReadFrequently: true });
  const input = srcCtx.getImageData(0, 0, w, h);
  if (mode === "original") { outCtx.putImageData(input, 0, 0); return; }
  let data = new Uint8ClampedArray(input.data);
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = Math.round(.299 * data[p] + .587 * data[p + 1] + .114 * data[p + 2]);
  }
  if (mode === "grayscale" || mode === "threshold") {
    for (let i = 0; i < w * h; i++) {
      const v = mode === "threshold" ? (gray[i] > 128 ? 255 : 0) : gray[i];
      const p = i * 4; data[p] = data[p + 1] = data[p + 2] = v; data[p + 3] = 255;
    }
  } else if (mode === "blur") {
    const kernel = [1,2,1,2,4,2,1,2,1], out = new Uint8ClampedArray(data.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sums = [0,0,0], k = 0;
      for (let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++,k++) {
        const xx=Math.min(w-1,Math.max(0,x+dx)), yy=Math.min(h-1,Math.max(0,y+dy)), q=(yy*w+xx)*4;
        for(let c=0;c<3;c++) sums[c]+=data[q+c]*kernel[k];
      }
      const p=(y*w+x)*4; for(let c=0;c<3;c++) out[p+c]=sums[c]/16; out[p+3]=255;
    }
    data = out;
  } else if (mode === "canny") {
    const out = new Uint8ClampedArray(data.length);
    for (let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {
      const i=y*w+x;
      const gx=-gray[i-w-1]+gray[i-w+1]-2*gray[i-1]+2*gray[i+1]-gray[i+w-1]+gray[i+w+1];
      const gy=-gray[i-w-1]-2*gray[i-w]-gray[i-w+1]+gray[i+w-1]+2*gray[i+w]+gray[i+w+1];
      const v=Math.min(255,Math.hypot(gx,gy));
      const p=i*4; out[p]=out[p+1]=out[p+2]=v>100?255:0; out[p+3]=255;
    }
    data = out;
  }
  const result = new ImageData(data, w, h);
  outCtx.putImageData(result, 0, 0);
}

export function loadImageToCanvas(file, canvas, maxDimension=1200) {
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      const scale=Math.min(1,maxDimension/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      URL.revokeObjectURL(url); resolve({img,width:canvas.width,height:canvas.height});
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("The selected image could not be opened."));};
    img.src=url;
  });
}
