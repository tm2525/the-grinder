"use strict";
// Dependency-free SVG line chart for the Progress tab.

// ================= SVG CHART (no libraries) =================
function svgChart(data, unit, color){
  const W=560, H=260, padL=44, padR=16, padT=16, padB=32;
  const vals = data.flatMap(d=>[d.top,d.avg]);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min===max){ min-=5; max+=5; }
  const span = max-min; min -= span*0.1; max += span*0.1;
  const x = i => padL + (data.length===1 ? (W-padL-padR)/2 : i*(W-padL-padR)/(data.length-1));
  const y = v => padT + (H-padT-padB) * (1 - (v-min)/(max-min));
  const path = key => data.map((d,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");
  // y gridlines: 4 ticks
  let grid="", labels="";
  for (let t=0;t<=4;t++){
    const v = min + (max-min)*t/4, yy = y(v);
    grid += `<line x1="${padL}" y1="${yy}" x2="${W-padR}" y2="${yy}" stroke="#E4E7EB" stroke-dasharray="3 3"/>`;
    labels += `<text x="${padL-8}" y="${yy+4}" text-anchor="end" font-size="11" fill="#5A616B">${Math.round(v)}</text>`;
  }
  let xlabels="";
  const step = Math.max(1, Math.ceil(data.length/7));
  data.forEach((d,i)=>{ if (i%step===0 || i===data.length-1)
    xlabels += `<text x="${x(i)}" y="${H-10}" text-anchor="middle" font-size="11" fill="#5A616B">${esc(d.date)}</text>`; });
  const dots = key => data.map((d,i)=>
    `<circle cx="${x(i)}" cy="${y(d[key])}" r="${key==="top"?5:3}" fill="${key==="top"?color:"#8A8F98"}" stroke="#fff" stroke-width="2"><title>${esc(d.date)}: ${d[key]} ${esc(unit)} (${key==="top"?"top round":"round avg"})</title></circle>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight progress chart" style="width:100%;height:auto">
    ${grid}${labels}${xlabels}
    <path d="${path("avg")}" fill="none" stroke="#8A8F98" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="${path("top")}" fill="none" stroke="${color}" stroke-width="3"/>
    ${dots("avg")}${dots("top")}
  </svg>
  <div style="display:flex;gap:16px;font-size:11px;font-weight:600;color:#5A616B;margin-top:4px">
    <span><span style="display:inline-block;width:18px;height:3px;background:${color};vertical-align:middle;margin-right:4px"></span>Top round</span>
    <span><span style="display:inline-block;width:18px;height:3px;background:#8A8F98;vertical-align:middle;margin-right:4px"></span>Round average</span>
  </div>`;
}
