import {createInitialGameState} from '../member02/index.js';
const key='hku.paper.day.07.v1';
export function read(){
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved?.progress?.unlockedChapters.includes(saved.progress.currentChapter) &&
      saved.stats && saved.library && saved.businessSchool && saved.ending && saved.outfit) return saved;
  } catch {}
  return createInitialGameState();
}
export function write(s){
  try {localStorage.setItem(key,JSON.stringify(s))} catch {}
}
export function reset(){
  try {localStorage.removeItem(key)} catch {}
  location.reload();
}
const union=(a,b=[])=>[...new Set([...a,...b])];
export function settle(state,result){
  const {chapter:n,outcome,statsDelta={},moduleData={},stampsAdd,inventoryAdd}=result;
  const s=structuredClone(state),p=s.progress;
  const upgrade=n===2 && p.campusStamps.includes('library_participant') && !p.completedChapters.includes(4);
  if(!['success','partial'].includes(outcome) || !p.unlockedChapters.includes(n) ||
    (p.completedChapters.includes(n) && !upgrade)) return state;
  for(const [k,v] of Object.entries(statsDelta)){
    if(Object.hasOwn(s.stats,k) && Number.isFinite(v)) s.stats[k]=Math.min(100,Math.max(0,s.stats[k]+v));
  }
  const field={2:'library',3:'businessSchool',4:'ending'}[n];
  if(field) s[field]=structuredClone(moduleData[field]);
  p.completedChapters=union(p.completedChapters,[n]);
  if(n<4) p.unlockedChapters=union(p.unlockedChapters,[n+1]);
  p.campusStamps=union(p.campusStamps,stampsAdd);
  if(p.campusStamps.includes('library_survivor')) p.campusStamps=p.campusStamps.filter(id=>id!=='library_participant');
  s.inventory=union(s.inventory,inventoryAdd);
  p.currentChapter=Math.min(n+1,4);
  return s;
}
