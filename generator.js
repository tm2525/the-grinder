"use strict";
// Workout generation: stacks blocks to fill the time budget, builds empty log sheets.

function generate(modality, targetMin){
  const mod = modality==="random" ? pick(["barbell","dumbbell","bodyweight"]) : modality;
  const pool = POOLS[mod];
  const budget = targetMin - WARMUP.min - COOLDOWN.min;
  const blocks = []; let used = 0;
  const shuffled = pickN(TEMPLATES, TEMPLATES.length);
  for (const t of shuffled){
    if (used >= budget-8) break;
    const b = t(pool);
    if (used + b.minutes > budget+10) continue;
    blocks.push(b); used += b.minutes + 4;
  }
  if (!blocks.length) blocks.push(shuffled[0](pool));
  let finisher = null;
  const remaining = budget - used;
  if (remaining >= 5){
    const opts = FINISHERS.filter(f=>f.min<=remaining+3);
    if (opts.length){ finisher = pick(opts); used += finisher.min; }
  }
  return { modality:mod, total:WARMUP.min+used+COOLDOWN.min, blocks, finisher };
}
const buildLog = w => w.blocks.map(b=>({ title:b.title, rounds:b.rounds,
  rows:b.exercises.map(name=>({ name, weights:Array(b.rounds).fill("") })) }));
