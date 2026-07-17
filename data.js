"use strict";
// Exercise pools, run distances, block templates, and shared helpers.

// ================= DATA =================
const POOLS = {
  barbell: [
    { name: "Thrusters", reps: [10,12,15], note: "moderate load, unbroken if possible" },
    { name: "Front squats", reps: [10,12,15], note: "control the descent" },
    { name: "Back squats", reps: [12,15,20], note: "breathing squats — stay tall" },
    { name: "Deadlifts", reps: [10,12,15], note: "touch and go, flat back" },
    { name: "Power cleans", reps: [8,10,12], note: "reset each rep if form slips" },
    { name: "Push press", reps: [10,12,15], note: "drive from the legs" },
    { name: "Bent-over rows", reps: [12,15], note: "strict, no heaving" },
    { name: "Overhead walking lunges", reps: [10,12,16], note: "reps = total steps" },
    { name: "Hang power cleans", reps: [10,12], note: "hips, not arms" },
  ],
  dumbbell: [
    { name: "Devil presses", reps: [8,10,12], note: "the Hyrox special — pace it" },
    { name: "DB thrusters", reps: [12,15], note: "two dumbbells, full lockout" },
    { name: "Alternating DB snatches", reps: [12,16,20], note: "switch hands each rep" },
    { name: "Goblet squats", reps: [15,20], note: "heavy DB, chest up" },
    { name: "DB walking lunges", reps: [16,20,24], note: "farmers hold, total steps" },
    { name: "DB push press", reps: [12,15], note: "legs drive, arms finish" },
    { name: "Renegade rows", reps: [10,12,16], note: "total reps, hips square" },
    { name: "DB box step-overs", reps: [12,16], note: "or bench/stairs — total reps" },
    { name: "Farmer's carry", reps: [40,60,80], unit: "m", note: "heavy — grip is the workout" },
  ],
  bodyweight: [
    { name: "Burpees", reps: [12,15,20], note: "chest to floor, steady rhythm" },
    { name: "Jump squats", reps: [15,20], note: "land soft" },
    { name: "Walking lunges", reps: [20,24,30], note: "total steps" },
    { name: "Push-ups", reps: [15,20,25], note: "break early, never to failure" },
    { name: "Pull-ups", reps: [8,10,12], note: "sub jumping pull-ups or rows" },
    { name: "Box jumps", reps: [12,15], note: "step down every rep" },
    { name: "Broad jumps", reps: [10,12], note: "stick each landing" },
    { name: "Air squats", reps: [25,30,40], note: "fast but full depth" },
    { name: "Sit-ups", reps: [20,25,30], note: "or v-ups if you're feeling brave" },
    { name: "Bear crawl", reps: [20,30], unit: "m", note: "hips low, small steps" },
    { name: "Burpee broad jumps", reps: [8,10,12], note: "brutal — pace from rep one" },
  ],
};
const RUNS = {
  short: [{ d:"200m", min:1.2 }, { d:"400m", min:2.2 }],
  mid:   [{ d:"600m", min:3.2 }, { d:"800m", min:4.2 }],
  long:  [{ d:"1km", min:5.2 }, { d:"1.2km", min:6.2 }, { d:"1 mile", min:8.5 }],
};
const EX_MIN = 1.1;
const pick  = a => a[Math.floor(Math.random()*a.length)];
const pickN = (a,n) => { const c=[...a],o=[]; while(o.length<n&&c.length) o.push(c.splice(Math.floor(Math.random()*c.length),1)[0]); return o; };
const fmtEx = ex => { const r=pick(ex.reps); return { name:ex.name, text:`${r}${ex.unit||""} ${ex.name}`, note:ex.note }; };
const todayStr = () => new Date().toISOString().slice(0,10);
const fmtDate = d => new Date(d+"T00:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"});
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const TEMPLATES = [
  function runLiftRounds(pool){
    const run = pick([...RUNS.short,...RUNS.mid]);
    const exs = pickN(pool,2).map(fmtEx);
    const per = run.min + exs.length*EX_MIN + 0.5;
    const rounds = Math.max(4, Math.min(8, Math.round(pick([25,30,35])/per)));
    return { title:`${rounds} Rounds For Time`, lines:[`Run ${run.d}`,...exs.map(e=>e.text)],
      minutes:Math.round(rounds*per),
      intent:"Steady engine pace — the run should feel controlled, the reps unbroken until round "+Math.ceil(rounds/2)+".",
      rounds, exercises:exs.map(e=>e.name) };
  },
  function hyroxSim(pool){
    const st = pickN(pool,4).map(fmtEx);
    const run = pick(RUNS.long);
    return { title:`Hyrox Simulation — 8 × ${run.d}`,
      lines:st.flatMap((s,i)=>[`Run ${run.d}`,`Station ${i+1}: ${s.text} × 2 sets`]),
      minutes:Math.round(8*run.min+8*2.2),
      intent:"Race rehearsal. Run at your compromised-legs race pace, not your fresh 5k pace.",
      rounds:2, exercises:st.map(s=>s.name) };
  },
  function chipper(pool){
    const exs = pickN(pool,5).map(ex=>({ name:ex.name, text:`${pick(ex.reps)*2}${ex.unit||""} ${ex.name}` }));
    const run = pick(RUNS.short);
    return { title:"Chipper — For Time",
      lines:exs.flatMap(e=>[e.text,`Run ${run.d}`]).slice(0,-1),
      minutes:Math.round(exs.length*3.2+(exs.length-1)*run.min),
      intent:"One big pile of work. Chip away — small consistent sets beat hero sets and long rests.",
      rounds:1, exercises:exs.map(e=>e.name) };
  },
  function pyramid(pool){
    const ex = fmtEx(pick(pool));
    return { title:"Run Pyramid + Ballast",
      lines:["Run 400m → "+ex.text,"Run 800m → "+ex.text,"Run 1km → "+ex.text,"Run 800m → "+ex.text,"Run 400m → "+ex.text],
      minutes:Math.round(2.2+4.2+5.2+4.2+2.2+5*EX_MIN+2),
      intent:"Negative split the back half — the second 800m should be faster than the first.",
      rounds:5, exercises:[ex.name] };
  },
  function emom(pool){
    const exs = pickN(pool,3).map(ex=>({ name:ex.name, text:`${Math.max(6,Math.round(pick(ex.reps)*0.7))}${ex.unit||""} ${ex.name}` }));
    const totalMin = pick([24,30,36]); const cycles = totalMin/4;
    return { title:`EMOM × ${totalMin} min`,
      lines:["Min 1: Run 200m hard",`Min 2: ${exs[0].text}`,`Min 3: ${exs[1].text}`,`Min 4: ${exs[2].text}`,`Repeat for ${cycles} cycles`],
      minutes:totalMin,
      intent:"You buy rest with speed. If you can't finish a minute's work in ~40s, trim reps — don't skip the run.",
      rounds:cycles, exercises:exs.map(e=>e.name) };
  },
  function sandwich(pool){
    const exs = pickN(pool,3).map(fmtEx);
    return { title:"The Sandwich",
      lines:["Run 12 min @ tempo (comfortably hard)",`Then 4 rounds: ${exs.map(e=>e.text).join(" + ")}`,"Run 12 min @ tempo — match your first pace"],
      minutes:Math.round(12+4*exs.length*EX_MIN+12+2),
      intent:"The second tempo run is the whole point: holding pace on trashed legs is Hyrox in a nutshell.",
      rounds:4, exercises:exs.map(e=>e.name) };
  },
  function ladder(pool){
    const [a,b] = pickN(pool,2);
    return { title:"Descending Ladder + Runs",
      lines:["21-18-15-12-9-6-3 reps of:",a.name,b.name,"Run 400m after each round"],
      minutes:Math.round(7*2.6+7*2.2),
      intent:"Front half is a trap — the 21s and 18s should feel too easy. Sprint the final 400m.",
      rounds:7, exercises:[a.name,b.name] };
  },
];
const FINISHERS = [
  { lines:["4 × 200m sprint, walk back recovery"], min:8 },
  { lines:["100 burpees for time (partition freely)"], min:10 },
  { lines:["3 min max plank accumulation + 2 min wall sit"], min:6 },
  { lines:["800m all-out effort — empty the tank"], min:5 },
  { lines:["Tabata air squats: 8 × 20s on / 10s off"], min:4 },
];
const WARMUP = { lines:["800m easy jog","2 rounds: 10 leg swings/side, 10 air squats, 10 arm circles, 5 inchworms","4 × 50m strides building to workout pace"], min:10 };
const COOLDOWN = { lines:["5–10 min easy jog or walk","Hip flexor + hamstring + calf stretch, 1 min each side"], min:8 };
