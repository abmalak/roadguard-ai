export function createPdfReport(record, inspectorName="") {
  if (!globalThis.jspdf?.jsPDF) throw new Error("jsPDF did not load. Check your internet connection.");
  const { jsPDF } = globalThis.jspdf;
  const pdf = new jsPDF({unit:"mm",format:"a4"});
  const pageW=210, margin=16;
  pdf.setFillColor(16,30,48); pdf.rect(0,0,pageW,37,"F");
  pdf.setTextColor(255,255,255); pdf.setFont("helvetica","bold"); pdf.setFontSize(17);
  pdf.text("ROADGUARD AI",margin,17);
  pdf.setFont("helvetica","normal"); pdf.setFontSize(9);
  pdf.text("ROAD DAMAGE INSPECTION REPORT",margin,25);
  pdf.setTextColor(35,52,68); pdf.setFontSize(12); pdf.setFont("helvetica","bold");
  pdf.text("Inspection details",margin,49);
  pdf.setFont("helvetica","normal"); pdf.setFontSize(9);
  const details=[
    ["Record ID",record.id],["Date",new Date(record.timestamp).toLocaleString()],
    ["Image",record.fileName],["Prepared by",inspectorName||"Not specified"],
    ["Detection source",record.modelUsed?"ONNX model":"No model prediction"]
  ];
  let y=58;
  details.forEach(([k,v])=>{pdf.setTextColor(115,130,144);pdf.text(k,margin,y);pdf.setTextColor(35,52,68);pdf.text(String(v||"—").slice(0,90),65,y);y+=7;});
  y+=5;
  if(record.imageData){
    try{
      const imgProps=pdf.getImageProperties(record.imageData);
      const maxW=178,maxH=72,scale=Math.min(maxW/imgProps.width,maxH/imgProps.height);
      const iw=imgProps.width*scale,ih=imgProps.height*scale;
      pdf.setFont("helvetica","bold");pdf.text("Inspection image",margin,y);y+=5;
      pdf.addImage(record.imageData,"JPEG",margin,y,iw,ih);y+=ih+9;
    }catch{}
  }
  if(y>235){pdf.addPage();y=20;}
  pdf.setFont("helvetica","bold");pdf.setFontSize(12);pdf.setTextColor(35,52,68);
  pdf.text("Detection summary",margin,y);y+=9;
  pdf.setFont("helvetica","bold");pdf.setFontSize(8);
  pdf.text("DAMAGE TYPE",margin,y);pdf.text("CONFIDENCE",95,y);pdf.text("BOUNDING BOX",135,y);y+=6;
  pdf.setFont("helvetica","normal");
  const detections=record.detections||[];
  if(!detections.length){pdf.setTextColor(120,132,144);pdf.text("No model detections were recorded for this inspection.",margin,y);y+=8;}
  detections.forEach(d=>{
    if(y>275){pdf.addPage();y=20;}
    pdf.setTextColor(45,60,73);pdf.text(String(d.className||d.label||"Unknown").slice(0,38),margin,y);
    pdf.text(`${Math.round((d.confidence||0)*100)}%`,95,y);
    pdf.text((d.box||[]).map(n=>Math.round(n)).join(", ")||"—",135,y);
    y+=7;
  });
  y+=8;
  if(y>270){pdf.addPage();y=20;}
  pdf.setFillColor(246,248,249);pdf.roundedRect(margin,y,178,24,2,2,"F");
  pdf.setTextColor(60,76,90);pdf.setFont("helvetica","bold");pdf.setFontSize(9);
  pdf.text(`Preliminary review priority: ${record.priority||"Not assessed"}`,margin+5,y+9);
  pdf.setFont("helvetica","normal");pdf.setFontSize(7);
  pdf.text("Rule-based screening only. Not a substitute for qualified engineering assessment.",margin+5,y+16);
  pdf.setFontSize(7);pdf.setTextColor(140,150,160);
  pdf.text("Generated locally by RoadGuard AI frontend prototype.",margin,289);
  pdf.save(`RoadGuard-Inspection-${record.id}.pdf`);
}
