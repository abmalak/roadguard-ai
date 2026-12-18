import { detector } from "./detection.js";
import { processImage, getFilterDescription, loadImageToCanvas } from "./image-processing.js";
import { getInspections, saveInspection, deleteInspection, clearInspections } from "./storage.js";
import { createPdfReport } from "./reports.js";

const $ = id => document.getElementById(id);
const labels = {D00:"Longitudinal crack",D10:"Transverse crack",D20:"Alligator crack",D40:"Pothole"};
let currentFile=null, currentImage=null, currentCanvas=null, currentRecord=null, labSource=null, categoryChart=null, activityChart=null;
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800);}
function setMessage(id,msg){$(id).textContent=msg;}
function navigate(){
  const page=(location.hash||"#home").slice(1);
  const valid=["home","inspector","lab","dashboard","reports"].includes(page)?page:"home";
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${valid}`));
  document.querySelectorAll(".nav-link").forEach(a=>a.classList.toggle("active",a.dataset.page===valid));
  const titles={home:"Road inspection overview",inspector:"AI Road Inspector",lab:"Image Processing Lab",dashboard:"Inspection dashboard",reports:"Inspection reports"};
  const crumbs={home:"WORKSPACE / OVERVIEW",inspector:"COMPUTER VISION / INSPECTOR",lab:"IMAGE ANALYSIS / PROCESSING LAB",dashboard:"ANALYTICS / DASHBOARD",reports:"DOCUMENTATION / REPORTS"};
  $("pageTitle").textContent=titles[valid];$("breadcrumb").textContent=crumbs[valid];
  $("sidebar").classList.remove("open");
  if(valid==="dashboard")renderDashboard();
  if(valid==="reports")renderReportOptions();
}
window.addEventListener("hashchange",navigate);navigate();
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

function setupDropzone(){
  const input=$("imageInput"), zone=$("dropzone");
  input.addEventListener("change",e=>e.target.files[0]&&selectImage(e.target.files[0]));
  ["dragenter","dragover"].forEach(evt=>zone.addEventListener(evt,e=>{e.preventDefault();zone.classList.add("dragover");}));
  ["dragleave","drop"].forEach(evt=>zone.addEventListener(evt,e=>{e.preventDefault();zone.classList.remove("dragover");}));
  zone.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)selectImage(f);});
  $("removeImage").addEventListener("click",clearSelectedImage);
}
async function selectImage(file){
  if(!file.type.startsWith("image/")){toast("Please choose a valid image file.");return;}
  currentFile=file;currentRecord=null;currentImage=new Image();
  const url=URL.createObjectURL(file);
  currentImage.onload=()=>{
    URL.revokeObjectURL(url);
    const canvas=$("resultCanvas"), max=1600, scale=Math.min(1,max/Math.max(currentImage.naturalWidth,currentImage.naturalHeight));
    canvas.width=Math.round(currentImage.naturalWidth*scale);canvas.height=Math.round(currentImage.naturalHeight*scale);
    canvas.getContext("2d").drawImage(currentImage,0,0,canvas.width,canvas.height);
    currentCanvas=canvas;
    $("imageStage").querySelector(".empty-visual").classList.add("hidden");canvas.classList.remove("hidden");
    $("fileName").textContent=file.name;$("fileSize").textContent=`${(file.size/1024).toFixed(1)} KB`;
    $("fileRow").classList.remove("hidden");$("detectBtn").disabled=false;$("sendToLab").disabled=false;$("quickReport").disabled=true;
    $("resultState").textContent="IMAGE LOADED";$("resultState").className="tag tag-teal";
    $("detectionCount").textContent="—";$("categoryCount").textContent="—";$("inspectionStatus").textContent="Ready";
    $("detectionsBody").innerHTML='<tr><td colspan="3" class="table-empty">Ready to run model inference.</td></tr>';
    setMessage("inspectorMessage","Image loaded. Run detection to analyze it.");
  };
  currentImage.onerror=()=>{URL.revokeObjectURL(url);toast("Could not load this image.");};
  currentImage.src=url;
}
function clearSelectedImage(){
  currentFile=null;currentImage=null;currentCanvas=null;currentRecord=null;
  $("imageInput").value="";$("fileRow").classList.add("hidden");$("detectBtn").disabled=true;
  $("resultCanvas").classList.add("hidden");$("imageStage").querySelector(".empty-visual").classList.remove("hidden");
  $("resultState").textContent="AWAITING IMAGE";$("resultState").className="tag tag-neutral";
  $("detectionCount").textContent="—";$("categoryCount").textContent="—";$("inspectionStatus").textContent="Pending";
  $("detectionsBody").innerHTML='<tr><td colspan="3" class="table-empty">No detections to display.</td></tr>';
  $("quickReport").disabled=true;$("sendToLab").disabled=true;
  setMessage("inspectorMessage","Select an image to enable inspection.");
}
setupDropzone();

$("detectBtn").addEventListener("click",async()=>{
  if(!currentImage)return;
  if(!detector.isConfigured){
    $("resultState").textContent="MODEL NOT CONFIGURED";$("resultState").className="tag tag-warning";
    setMessage("inspectorMessage","No prediction was generated. Add best.onnx and configure its exact input/output details first.");
    $("inspectionStatus").textContent="Not run";
    toast("Model integration is pending. No sample predictions were generated.");
    return;
  }
  $("detectBtn").disabled=true;$("detectBtn").textContent="Running inference…";
  try{
    const detections=await detector.detect(currentImage);
    renderDetections(detections);
    currentRecord=buildRecord(detections,true);saveInspection(currentRecord);
    $("quickReport").disabled=false;$("sendToLab").disabled=false;
    setMessage("inspectorMessage","Inference completed and the inspection was saved locally.");
    toast("Inspection completed.");
  }catch(err){setMessage("inspectorMessage",err.message);$("resultState").textContent="INFERENCE ERROR";$("resultState").className="tag tag-warning";toast(err.message);}
  finally{$("detectBtn").disabled=false;$("detectBtn").innerHTML='Run damage detection <span>→</span>';}
});
function renderDetections(detections){
  const ctx=currentCanvas.getContext("2d");ctx.drawImage(currentImage,0,0,currentCanvas.width,currentCanvas.height);
  detections.forEach(d=>{
    const [x,y,w,h]=d.box;ctx.strokeStyle="#16a99a";ctx.lineWidth=Math.max(2,currentCanvas.width/450);ctx.strokeRect(x,y,w,h);
    ctx.fillStyle="#16a99a";const label=`${d.className} ${(d.confidence*100).toFixed(1)}%`;ctx.font=`bold ${Math.max(12,currentCanvas.width/65)}px Inter`;const tw=ctx.measureText(label).width;
    ctx.fillRect(x,Math.max(0,y-22),tw+10,22);ctx.fillStyle="#fff";ctx.fillText(label,x+5,Math.max(16,y-6));
  });
  $("detectionCount").textContent=detections.length;$("categoryCount").textContent=new Set(detections.map(d=>d.classCode)).size;$("inspectionStatus").textContent="Completed";
  $("resultState").textContent="INFERENCE COMPLETE";$("resultState").className="tag tag-teal";
  $("detectionsBody").innerHTML=detections.length?detections.map(d=>`<tr><td>${escapeHtml(d.className)}</td><td>${(d.confidence*100).toFixed(1)}%</td><td>${d.box.map(v=>Math.round(v)).join(", ")}</td></tr>`).join(""):'<tr><td colspan="3" class="table-empty">No damage detected above the configured confidence threshold.</td></tr>';
}
function buildRecord(detections,modelUsed){
  const high=detections.some(d=>d.classCode==="D40");
  const dataCanvas=document.createElement("canvas");dataCanvas.width=currentCanvas.width;dataCanvas.height=currentCanvas.height;
  dataCanvas.getContext("2d").drawImage(currentCanvas,0,0);
  return {id:`RG-${Date.now().toString(36).toUpperCase()}`,timestamp:new Date().toISOString(),fileName:currentFile.name,imageData:dataCanvas.toDataURL("image/jpeg",.78),detections,modelUsed,priority:detections.length?(high?"High":"Medium"):"Low"};
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("quickReport").addEventListener("click",()=>{if(!currentRecord)return;try{createPdfReport(currentRecord,$("inspectorName")?.value||"");}catch(e){toast(e.message);}});
$("sendToLab").addEventListener("click",()=>{if(!currentFile)return;loadLabFromFile(currentFile);location.hash="#lab";});

async function loadLabFromFile(file){
  try{const source=document.createElement("canvas");await loadImageToCanvas(file,source);labSource=source;$("labEmpty").classList.add("hidden");applyLabFilter("original");}
  catch(e){toast(e.message);}
}
$("labUploadBtn").addEventListener("click",()=>$("labInput").click());
$("labInput").addEventListener("change",e=>e.target.files[0]&&loadLabFromFile(e.target.files[0]));
function applyLabFilter(mode){
  if(!labSource)return;
  processImage(labSource,$("labCanvas"),mode);
  document.querySelectorAll(".filter-tab").forEach(b=>b.classList.toggle("active",b.dataset.filter===mode));
  const [title,desc]=getFilterDescription(mode);$("filterDescription").innerHTML=`<strong>${title}</strong><span>${desc}</span>`;
}
$("filterTabs").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(b)applyLabFilter(b.dataset.filter);});

function renderDashboard(){
  const records=getInspections(), all=records.flatMap(r=>r.detections||[]);
  $("statInspections").textContent=records.length;$("statDetections").textContent=all.length;
  $("statPotholes").textContent=all.filter(d=>d.classCode==="D40").length;
  $("statHigh").textContent=records.filter(r=>r.priority==="High").length;
  const counts=["D00","D10","D20","D40"].map(code=>all.filter(d=>d.classCode===code).length);
  const byDay=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));return {label:d.toLocaleDateString(undefined,{weekday:"short"}),count:records.filter(r=>new Date(r.timestamp).toDateString()===d.toDateString()).length};});
  $("categoryEmpty").style.display=all.length?"none":"grid";$("activityEmpty").style.display=records.length?"none":"grid";
  if(categoryChart)categoryChart.destroy();if(activityChart)activityChart.destroy();
  if(globalThis.Chart){
    categoryChart=new Chart($("categoryChart"),{type:"doughnut",data:{labels:["D00 Longitudinal","D10 Transverse","D20 Alligator","D40 Pothole"],datasets:[{data:counts,backgroundColor:["#16a99a","#5b8db8","#e8ad5b","#d66b70"],borderWidth:0,hoverOffset:5}]},options:{maintainAspectRatio:false,cutout:"68%",plugins:{legend:{position:"bottom",labels:{usePointStyle:true,boxWidth:7,padding:15,font:{size:9}}}}}});
    activityChart=new Chart($("activityChart"),{type:"bar",data:{labels:byDay.map(x=>x.label),datasets:[{label:"Inspections",data:byDay.map(x=>x.count),backgroundColor:"#16a99a",borderRadius:5,maxBarThickness:25}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{font:{size:9}}},y:{beginAtZero:true,ticks:{precision:0,font:{size:9}},grid:{color:"#edf1f4"}}}}});
  }
  $("historyBody").innerHTML=records.length?records.slice(0,12).map(r=>`<tr><td>${escapeHtml(r.fileName)}</td><td>${new Date(r.timestamp).toLocaleDateString()}</td><td>${(r.detections||[]).length}</td><td><span class="tag ${r.priority==="High"?"tag-warning":"tag-neutral"}">${r.priority||"—"}</span></td><td><button class="text-button" data-delete="${r.id}">Delete</button></td></tr>`).join(""):'<tr><td colspan="5" class="table-empty">No inspections saved yet. Complete an inspection to build your history.</td></tr>';
}
$("historyBody").addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;deleteInspection(b.dataset.delete);renderDashboard();toast("Inspection removed.");});
$("clearHistory").addEventListener("click",()=>{if(confirm("Delete all locally saved inspection records?")){clearInspections();renderDashboard();renderReportOptions();toast("Local history cleared.");}});

function renderReportOptions(){
  const records=getInspections(),select=$("reportSelect"),old=select.value;
  select.innerHTML=records.length?records.map(r=>`<option value="${r.id}">${escapeHtml(r.fileName)} · ${new Date(r.timestamp).toLocaleString()}</option>`).join(""):'<option value="">No saved inspections available</option>';
  if(records.some(r=>r.id===old))select.value=old;
  $("generateReport").disabled=!records.length;
  setMessage("reportMessage",records.length?"Choose a saved inspection and generate its PDF report.":"Complete an inspection and save it to create a report.");
}
$("generateReport").addEventListener("click",()=>{
  const record=getInspections().find(r=>r.id===$("reportSelect").value);if(!record)return;
  try{createPdfReport(record,$("inspectorName").value);setMessage("reportMessage","PDF generated successfully.");toast("PDF report downloaded.");}
  catch(e){setMessage("reportMessage",e.message);}
});
$("modelStatus").textContent=detector.isConfigured?"Configured":"Not configured";
$("configText").textContent=detector.isConfigured?"YOLO11n model included. Inference loads on first use.":"No ONNX model is configured. Add your trained model and update js/model-config.js when its specifications are available.";
$("inferenceBadge").textContent=detector.isConfigured?"MODEL CONFIGURED":"MODEL NOT CONFIGURED";
