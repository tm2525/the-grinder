"use strict";
// App state, localStorage persistence, rendering, and user actions.

// ================= STATE + STORAGE =================
const MOD_META = {
  random:    { label:"Surprise me",     color:"#14181D" },
  barbell:   { label:"Run + Barbell",   color:"#D6001C" },
  dumbbell:  { label:"Run + Dumbbells", color:"#0053A0" },
  bodyweight:{ label:"Run + Bodyweight",color:"#00843D" },
};
const PLATE_COLORS = ["#D6001C","#0053A0","#FFB81C","#00843D","#14181D","#8A8F98"];
const KEY = "grinder-offline-v1";

const state = {
  tab:"generate", modality:"random", duration:60, unit:"lb",
  workout:null, log:null, sessionSaved:false, showSaved:false,
  saved:[], sessions:[], chartExercise:"",
};
function loadState(){
  try {
    const raw = localStorage.getItem(KEY);
    if (raw){
      const d = JSON.parse(raw);
      state.saved = d.saved||[]; state.sessions = d.sessions||[]; state.unit = d.unit||"lb";
    }
  } catch(e){ /* fresh start */ }
}
function persist(){
  try { localStorage.setItem(KEY, JSON.stringify({ saved:state.saved, sessions:state.sessions, unit:state.unit })); }
  catch(e){ console.error("Save failed", e); }
}

// ================= RENDER =================
function partHTML(label, min, lines, opts={}){
  const { accent, intent, muted } = opts;
  return `<div class="part">
    <div class="part-head">
      <h3 class="part-title ${muted?"muted":""}" ${accent?`style="color:${accent}"`:""}>${esc(label)}</h3>
      <span class="part-min">~${min} min</span>
    </div>
    <ul>${lines.map(l=>`<li><span style="color:${accent||"#8A8F98"}">▸</span><span style="${muted?"color:#5A616B":"font-weight:500"}">${esc(l)}</span></li>`).join("")}</ul>
    ${intent?`<p class="coach"><strong>Coach's note:</strong> ${esc(intent)}</p>`:""}
  </div>`;
}

function render(){
  const app = document.getElementById("app");
  const acc = state.workout ? MOD_META[state.workout.modality].color : "#14181D";
  let html = `
    <header style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:1.25rem">
      <div>
        <div class="eyebrow">Strength endurance · Run · Hyrox · Bike</div>
        <h1>THE GRINDER</h1>
      </div>
      <button class="pill" style="font-size:12px;font-weight:700;border-color:var(--ink)" onclick="toggleUnit()" aria-label="Toggle units">${state.unit.toUpperCase()}</button>
    </header>
    <div class="tabs" role="tablist">
      <button class="tabbtn ${state.tab==="generate"?"active":""}" onclick="setTab('generate')">Workout</button>
      <button class="tabbtn ${state.tab==="progress"?"active":""}" onclick="setTab('progress')">Progress</button>
    </div>`;

  if (state.tab === "generate"){
    html += `<section class="card">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:1rem">
        ${Object.entries(MOD_META).map(([k,m])=>{
          const a = state.modality===k;
          return `<button class="pill ${a?"active":""}" style="${a?`background:${m.color};border-color:${m.color}`:""}" onclick="setModality('${k}')">${m.label}</button>`;
        }).join("")}
      </div>
      <div class="dur-row"><span>Target duration</span><span class="display" style="font-size:18px" id="durLabel">${state.duration} min</span></div>
      <input type="range" min="45" max="120" step="5" value="${state.duration}" oninput="setDuration(this.value)" aria-label="Target duration in minutes">
      <div class="slider-labels"><span>45</span><span>75</span><span>120</span></div>
      <button class="bigbtn" onclick="roll()">${state.workout?"RE-ROLL WORKOUT":"GENERATE WORKOUT"}</button>
    </section>`;

    if (state.workout){
      const w = state.workout;
      html += `<section class="card">
        <div class="banner" style="background:${acc}">
          <span class="display">${MOD_META[w.modality].label}</span>
          <span style="font-size:14px;font-weight:700">~${w.total} min</span>
        </div>
        ${partHTML("Warm-up", WARMUP.min, WARMUP.lines, {muted:true})}
        ${w.blocks.map((b,bi)=>{
          const sheet = state.log[bi];
          const logHTML = sheet.rows.length ? `<div class="logsheet">
            <h4>Log weights (${esc(state.unit)}) — ${b.rounds>1?b.rounds+" rounds":"1 pass"}</h4>
            ${sheet.rows.map((row,ri)=>`<div class="logrow">
              <p>${esc(row.name)}</p>
              <div class="weights">${row.weights.map((v,wi)=>
                `<input type="number" inputmode="decimal" min="0" placeholder="R${wi+1}" value="${esc(v)}"
                  aria-label="${esc(row.name)} round ${wi+1} weight"
                  oninput="setWeight(${bi},${ri},${wi},this)"
                  style="${parseFloat(v)>0?`border-color:${acc}`:""}">`).join("")}</div>
            </div>`).join("")}
          </div>` : "";
          return partHTML(b.title, b.minutes, b.lines, {accent:acc, intent:b.intent})
            + logHTML
            + (bi<w.blocks.length-1?`<p class="rest">— 4 min rest —</p>`:"");
        }).join("")}
        ${w.finisher?partHTML("Finisher", w.finisher.min, w.finisher.lines, {accent:"#14181D"}):""}
        ${partHTML("Cool-down", COOLDOWN.min, COOLDOWN.lines, {muted:true})}
        <button class="bigbtn" id="finishBtn" style="background:${state.sessionSaved?"#00843D":acc};font-size:15px" onclick="finishSession()" ${state.sessionSaved?"disabled":""}>
          ${state.sessionSaved?"SESSION SAVED ✓":"FINISH & SAVE SESSION"}</button>
        <p class="hint ${state.sessionSaved?"ok":""}" id="finishHint">${state.sessionSaved?"Logged — open the Progress tab to watch the trend build.":"Fill in weights as you go, then save the session."}</p>
        <button class="outlinebtn" onclick="saveWorkout()">Save workout to favorites</button>
      </section>`;
    }

    html += `<button class="linkbtn" onclick="toggleSaved()">${state.showSaved?"Hide":"Show"} favorite workouts (${state.saved.length})</button>`;
    if (state.showSaved){
      html += state.saved.map(w=>`<details>
        <summary><span><span class="dot" style="background:${MOD_META[w.modality].color}"></span>${MOD_META[w.modality].label} · ~${w.total} min</span><span style="font-size:12px;color:var(--faint)">${esc(w.savedAt)}</span></summary>
        <div style="margin-top:12px;font-size:14px">
          ${w.blocks.map(b=>`<div style="margin-bottom:8px"><p style="font-weight:700">${esc(b.title)}</p>${b.lines.map(l=>`<p style="color:#3A414B">${esc(l)}</p>`).join("")}</div>`).join("")}
          ${w.finisher?`<div style="margin-bottom:8px"><p style="font-weight:700">Finisher</p>${w.finisher.lines.map(l=>`<p style="color:#3A414B">${esc(l)}</p>`).join("")}</div>`:""}
          <button class="go" onclick="doSaved(${w.id})">Do this workout</button>
          <button class="del" onclick="deleteSaved(${w.id})">Delete</button>
        </div>
      </details>`).join("");
    }
  }

  if (state.tab === "progress"){
    const exercises = [...new Set(state.sessions.flatMap(s=>s.entries.map(e=>e.exercise)))].sort();
    if (!exercises.length){
      html += `<section class="card empty">
        <p class="display" style="font-size:18px;margin-bottom:8px">Nothing charted yet</p>
        <p style="font-size:14px;color:var(--sub)">Generate a workout, fill in the weights you use each round, and hit "Finish &amp; save session". Your progress per exercise shows up here.</p>
      </section>`;
    } else {
      if (!exercises.includes(state.chartExercise)) state.chartExercise = exercises[0];
      const ci = exercises.indexOf(state.chartExercise);
      const color = PLATE_COLORS[ci % PLATE_COLORS.length];
      const data = state.sessions
        .filter(s=>s.entries.some(e=>e.exercise===state.chartExercise))
        .map(s=>{
          const e = s.entries.find(x=>x.exercise===state.chartExercise);
          return { date:fmtDate(s.date), top:Math.max(...e.weights),
                   avg:Math.round(e.weights.reduce((a,b)=>a+b,0)/e.weights.length*10)/10 };
        });
      html += `<div class="chips">${exercises.map((n,i)=>{
        const a = n===state.chartExercise, c = PLATE_COLORS[i%PLATE_COLORS.length];
        return `<button class="pill ${a?"active":""}" style="${a?`background:${c};border-color:${c};color:${c==="#FFB81C"?"#14181D":"#fff"}`:""}" onclick="setChartExercise('${esc(n).replace(/'/g,"\\'")}')">${esc(n)}</button>`;
      }).join("")}</div>
      <section class="card">
        <h2 class="display" style="font-size:16px;margin-bottom:2px">${esc(state.chartExercise)}</h2>
        <p style="font-size:12px;color:var(--sub);margin-bottom:12px">Top weight and average across rounds, per session (${esc(state.unit)})</p>
        ${data.length>1 ? svgChart(data, state.unit, color)
          : `<p style="font-size:14px;color:var(--sub);text-align:center;padding:2rem 0">One session logged for ${esc(state.chartExercise)}. Log a second and the trend line appears — that's when it gets fun.</p>`}
      </section>
      <h3 class="eyebrow" style="margin-bottom:8px">Sessions</h3>
      ${state.sessions.slice().reverse().map(s=>`<details>
        <summary><span><span class="dot" style="background:${MOD_META[s.modality].color}"></span>${fmtDate(s.date)} · ${s.entries.length} exercise${s.entries.length>1?"s":""}</span></summary>
        <div style="margin-top:8px;font-size:14px">
          ${s.entries.map(e=>`<p style="color:#3A414B"><span style="font-weight:600;color:var(--ink)">${esc(e.exercise)}:</span> ${e.weights.join(" / ")} ${esc(state.unit)}</p>`).join("")}
          <button class="del" style="margin-top:8px" onclick="deleteSession(${s.id})">Delete session</button>
        </div>
      </details>`).join("")}`;
    }
  }

  html += `<section class="card" style="margin-top:1.5rem">
    <h3 class="eyebrow" style="margin-bottom:8px">Backup &amp; transfer</h3>
    <p style="font-size:13px;color:var(--sub);margin-bottom:12px">Export your favorites and sessions as a file, and import it on another device or browser to pick up where you left off.</p>
    <div style="display:flex;gap:8px">
      <button class="outlinebtn" style="flex:1" onclick="exportData()">Export data</button>
      <button class="outlinebtn" style="flex:1" onclick="document.getElementById('importFile').click()">Import data</button>
    </div>
    <input type="file" id="importFile" accept=".json,application/json" style="display:none" onchange="importData(this)">
    <p class="hint" id="backupHint" style="min-height:1em;margin-top:8px"></p>
  </section>
  <p class="footer">Fully offline — everything saves to this browser on this device. Scale loads so every run stays runnable.</p>`;
  app.innerHTML = html;
}

// ================= ACTIONS =================
function setTab(t){ state.tab=t; render(); }
function setModality(m){ state.modality=m; render(); }
function setDuration(v){ state.duration=+v; document.getElementById("durLabel").textContent = v+" min"; }
function toggleUnit(){ state.unit = state.unit==="lb"?"kg":"lb"; persist(); render(); }
function toggleSaved(){ state.showSaved=!state.showSaved; render(); }
function roll(){ state.workout=generate(state.modality,state.duration); state.log=buildLog(state.workout); state.sessionSaved=false; render(); }
function setWeight(bi,ri,wi,el){
  state.log[bi].rows[ri].weights[wi] = el.value;
  el.style.borderColor = parseFloat(el.value)>0 ? MOD_META[state.workout.modality].color : "";
  if (state.sessionSaved){
    state.sessionSaved=false;
    const btn=document.getElementById("finishBtn");
    if (btn){ btn.disabled=false; btn.textContent="FINISH & SAVE SESSION"; btn.style.background=MOD_META[state.workout.modality].color; }
  }
}
function finishSession(){
  const entries=[];
  state.log.forEach(b=>b.rows.forEach(r=>{
    const ws = r.weights.map(parseFloat).filter(w=>w>0);
    if (ws.length) entries.push({ exercise:r.name, weights:ws });
  }));
  if (!entries.length){
    const h=document.getElementById("finishHint");
    if (h) h.textContent="Fill in at least one weight above to save this session.";
    return;
  }
  state.sessions.push({ id:Date.now(), date:todayStr(), modality:state.workout.modality, entries });
  state.sessionSaved=true;
  if (!state.chartExercise) state.chartExercise=entries[0].exercise;
  persist(); render();
}
function saveWorkout(){
  state.saved = [{ ...state.workout, id:Date.now(), savedAt:todayStr() }, ...state.saved].slice(0,30);
  state.showSaved = true; persist(); render();
}
function doSaved(id){
  const w = state.saved.find(s=>s.id===id);
  if (!w) return;
  state.workout = w; state.log = buildLog(w); state.sessionSaved=false;
  render(); window.scrollTo({top:0});
}
function deleteSaved(id){ state.saved = state.saved.filter(s=>s.id!==id); persist(); render(); }
function deleteSession(id){ state.sessions = state.sessions.filter(s=>s.id!==id); persist(); render(); }
function setChartExercise(n){ state.chartExercise=n; render(); }

function backupMsg(text, ok){
  const h = document.getElementById("backupHint");
  if (h){ h.textContent = text; h.className = "hint" + (ok ? " ok" : ""); }
}
function exportData(){
  try {
    const payload = {
      app: "the-grinder", version: 1, exportedAt: new Date().toISOString(),
      unit: state.unit, saved: state.saved, sessions: state.sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grinder-backup-" + todayStr() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    backupMsg("Exported " + state.sessions.length + " session(s) and " + state.saved.length + " favorite(s).", true);
  } catch(e){
    backupMsg("Export failed — try a different browser.", false);
  }
}
function importData(input){
  const file = input.files && input.files[0];
  input.value = ""; // allow re-importing the same file later
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => backupMsg("Couldn't read that file.", false);
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (d.app !== "the-grinder" || !Array.isArray(d.sessions) || !Array.isArray(d.saved)){
        backupMsg("That doesn't look like a Grinder backup file.", false);
        return;
      }
      // merge + dedupe by id, keeping existing entries on conflict
      const haveS = new Set(state.sessions.map(s=>s.id));
      const haveW = new Set(state.saved.map(w=>w.id));
      const newSessions = d.sessions.filter(s => s && s.id != null && !haveS.has(s.id) && Array.isArray(s.entries));
      const newSaved    = d.saved.filter(w => w && w.id != null && !haveW.has(w.id) && Array.isArray(w.blocks));
      state.sessions = state.sessions.concat(newSessions)
        .sort((a,b) => (a.date||"").localeCompare(b.date||"") || a.id - b.id);
      state.saved = newSaved.concat(state.saved).slice(0, 30);
      if (d.unit === "lb" || d.unit === "kg") state.unit = d.unit;
      persist(); render();
      backupMsg("Imported " + newSessions.length + " new session(s) and " + newSaved.length + " new favorite(s)." +
        (newSessions.length + newSaved.length === 0 ? " Everything was already here." : ""), true);
    } catch(e){
      backupMsg("Import failed — the file couldn't be parsed.", false);
    }
  };
  reader.readAsText(file);
}

loadState();
render();
