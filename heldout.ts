import { network, simulate, tickets } from './src/festival/engine';
import { preset } from './src/festival/world';
import { evaluate, options, rank } from './src/festival/search';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const p = preset('Campus festival');
const original=simulate(network(p.layout),p.config,p.seed);
const ranked=rank(options(p,original).map(o=>evaluate(p,o)),p.priority);
const b=ranked.find(o=>o.desc==='Keep current plan')!;
const r=ranked[0];
assert.equal(ranked.length,38); assert.equal(b.rows.length,6);
// Select precisely once on optimizer training trials (42,43,44 for both conditions).
// Pre-fixed fresh arithmetic seed range; no tuning/re-ranking from these data.
const samples=Array.from({length:30},(_,i)=>({seed:20270101+i, condition:i<15?'planned':'surge', people:i<15?p.config.people:Math.min(500,Math.ceil(p.config.people*1.25))}));
const rows=[];
for(const sample of samples){
  const config={...p.config, people:sample.people};
  const a=simulate(network(b.layout),config,sample.seed,false);
  const c=simulate(network(r.layout),config,sample.seed,false);
  const expected=tickets(config,sample.seed);
  assert.equal(expected.length,sample.people);
  const demographic=(v:any)=>v.agents.map(({id,t,wave,wide,gate,dest,pace,service})=>({id,t,wave,wide,gate,dest,pace,service}));
  assert.deepEqual(demographic(a),demographic(c));
  // Conservation: every arrived visitor is departed or unfinished at horizon.
  assert.equal(a.summary.unfinished+a.summary.departed,sample.people);
  assert.equal(c.summary.unfinished+c.summary.departed,sample.people);
  rows.push({condition:sample.condition,seed:sample.seed,people:sample.people,
    baseline_unfinished:a.summary.unfinished,optimized_unfinished:c.summary.unfinished,
    baseline_blocked:a.summary.blocked,optimized_blocked:c.summary.blocked,
    baseline_departed:a.summary.departed,optimized_departed:c.summary.departed,
    baseline_total_queue_seconds:a.summary.area,optimized_total_queue_seconds:c.summary.area,
    baseline_mean_started_wait_s:a.summary.mean,optimized_mean_started_wait_s:c.summary.mean,
    baseline_p90_started_wait_s:a.summary.p90,optimized_p90_started_wait_s:c.summary.p90,
    baseline_peak_queue:a.summary.peak,optimized_peak_queue:c.summary.peak,
    baseline_spillback_seconds:a.summary.overflow,optimized_spillback_seconds:c.summary.overflow,
    baseline_missing_routes:a.summary.missing,optimized_missing_routes:c.summary.missing});
}
const averages=(arr:any[],k:string)=>arr.reduce((s,v)=>s+(v[k]??0),0)/arr.length;
const summarize=(arr:any[])=>{
  const result:any={pairs:arr.length, improved_unfinished:arr.filter(v=>v.optimized_unfinished<v.baseline_unfinished).length,
    unchanged_unfinished:arr.filter(v=>v.optimized_unfinished===v.baseline_unfinished).length,
    worsened_unfinished:arr.filter(v=>v.optimized_unfinished>v.baseline_unfinished).length,
    increased_total_queue_seconds:arr.filter(v=>v.optimized_total_queue_seconds>v.baseline_total_queue_seconds).length,
    increased_mean_started_wait:arr.filter(v=>v.optimized_mean_started_wait_s>v.baseline_mean_started_wait_s).length};
  for (const k of Object.keys(arr[0]).filter(k=>k.startsWith('baseline_')||k.startsWith('optimized_'))) result[k]=averages(arr,k);
  return result;
};
const payload={method:'30 fixed previously unseen seeds; 15 planned (240 visitors) and 15 surge (300 visitors), paired baseline and best finish-priority plan, identical tickets and all demand settings otherwise. No optimizer reranking on holdout.',trainingSeed:p.seed,trainingCandidates:ranked.length,trainingTrialsPerCandidate:6,trainingResult:{baseline:{desc:b.desc,left:b.left,area:b.area,worst:b.worst,missing:b.missing,cost:b.cost},selected:{desc:r.desc,left:r.left,area:r.area,worst:r.worst,missing:r.missing,cost:r.cost}},config:p.config,priority:p.priority,summary:{all:summarize(rows),planned:summarize(rows.slice(0,15)),surge:summarize(rows.slice(15))},rows};
const keys=Object.keys(rows[0]); fs.writeFileSync('heldout.csv',[keys.join(','),...rows.map(v=>keys.map(k=>String((v as any)[k]??'')).join(','))].join('\n')+'\n');
fs.writeFileSync('heldout.json',JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify({...payload,rows:undefined},null,2));
