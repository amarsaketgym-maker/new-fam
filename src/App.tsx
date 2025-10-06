
/* eslint-disable */
import React, { useEffect, useMemo, useState } from 'react'
type Appt = { id:string; title:string; people:string[]; category:string; provider?:string; location?:string; telehealth?:boolean; start:string; end:string; reminderMins?:number|null; notes?:string }
const DEFAULT_PEOPLE = ['Piyush','Prisha','Samara','Samar']; const DEFAULT_CATEGORIES=['Doctor','Dentist','School','Work','Travel','Other']

export default function App(){
  const [tab,setTab]=useState<'list'|'settings'|'pwa'|'tests'>('list')
  const [people,setPeople]=useState<string[]>(()=>JSON.parse(localStorage.getItem('fam.people')||'null')??DEFAULT_PEOPLE)
  const [cats,setCats]=useState<string[]>(()=>JSON.parse(localStorage.getItem('fam.categories')||'null')??DEFAULT_CATEGORIES)
  const [appts,setAppts]=useState<Appt[]>(()=>JSON.parse(localStorage.getItem('fam.appts')||'null')??[])
  const [q,setQ]=useState(''); const [fp,setFP]=useState<string|'all'>('all'); const [fc,setFC]=useState<string|'all'>('all'); const [showPast,setShowPast]=useState(false); const [sel,setSel]=useState<Record<string,boolean>>({}); const [out,setOut]=useState('')
  useEffect(()=>localStorage.setItem('fam.people',JSON.stringify(people)),[people]); useEffect(()=>localStorage.setItem('fam.categories',JSON.stringify(cats)),[cats]); useEffect(()=>localStorage.setItem('fam.appts',JSON.stringify(appts)),[appts])
  const filtered=useMemo(()=>{ const now=new Date(); return appts.filter(a=>showPast|| new Date(a.start)>=new Date(now.getTime()-12*60*60*1000)).filter(a=>fp==='all'||a.people.includes(fp)).filter(a=>fc==='all'||a.category===fc).filter(a=>[a.title,a.location,a.provider,a.notes].join(' ').toLowerCase().includes(q.toLowerCase())).sort((a,b)=>new Date(a.start).getTime()-new Date(b.start).getTime()) },[appts,q,fp,fc,showPast])
  function add(a:Appt){setAppts(p=>[...p,a])} function upd(id:string,p:Partial<Appt>){setAppts(ps=>ps.map(a=>a.id===id?{...a,...p}:a))} function del(id:string){setAppts(ps=>ps.filter(a=>a.id!==id)); setSel(s=>{const n={...s}; delete n[id]; return n})}
  function toggAll(v:boolean){ const n:Record<string,boolean>={}; filtered.forEach(a=>n[a.id]=v); setSel(n) }
  function expICS(only=false){ const items=(only?filtered.filter(a=>sel[a.id]):filtered); const ics=buildICS(items); const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download=`family-appointments-${new Date().toISOString().slice(0,10)}.ics`; a.click(); URL.revokeObjectURL(url) }
  async function impICS(f:File){ const text=await f.text(); const items=parseICS(text); if(items.length) setAppts(p=>[...p,...items]) }

  return (<div className="container">
    <header><h1>Family Appointment Manager</h1><div className="toolbar">
      <label className="btn">Import .ics<input hidden type="file" accept=".ics,text/calendar" onChange={async e=>{const f=e.currentTarget.files?.[0]; if(!f)return; await impICS(f); e.currentTarget.value=''}}/></label>
      <button className="btn" onClick={()=>expICS(false)}>Export all</button>
      <button className="btn" onClick={()=>expICS(true)} disabled={!Object.values(sel).some(Boolean)}>Export selected</button>
    </div></header>
    <div className="tabs">
      <button className={`tab-btn ${tab==='list'?'active':''}`} onClick={()=>setTab('list')}>List</button>
      <button className={`tab-btn ${tab==='settings'?'active':''}`} onClick={()=>setTab('settings')}>Settings</button>
      <button className={`tab-btn ${tab==='pwa'?'active':''}`} onClick={()=>setTab('pwa')}>PWA</button>
      <button className={`tab-btn ${tab==='tests'?'active':''}`} onClick={()=>setTab('tests')}>Diagnostics</button>
    </div>

    {tab==='list' && <>
      <div className="card"><div className="content grid md:grid-6">
        <div className="grid" style={{gridColumn:'span 2'}}><label>Search</label><input value={q} onChange={e=>setQ(e.target.value)} placeholder="doctor, dentist, vaccine, school…"/></div>
        <div><label>Person</label><select value={fp} onChange={e=>setFP(e.target.value)}><option value="all">All</option>{people.map(p=><option key={p} value={p}>{p}</option>)}</select></div>
        <div><label>Category</label><select value={fc} onChange={e=>setFC(e.target.value)}><option value="all">All</option>{cats.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
        <div style={{display:'flex',alignItems:'center',gap:8}}><input id="past" type="checkbox" checked={showPast} onChange={e=>setShowPast(e.target.checked)}/><label htmlFor="past">Show past</label></div>
        <div className="actions"><button className="btn" onClick={()=>toggAll(true)}>Select all</button><button className="btn" onClick={()=>toggAll(false)}>Clear</button></div>
      </div></div>

      <AddForm people={people} categories={cats} onAdd={add} onNewCategory={c=>setCats(p=>Array.from(new Set([...p,c])))} />

      <div className="list">
        {filtered.length===0 && <p className="muted">No appointments match your filters. Add one above.</p>}
        {filtered.map(a=><Row key={a.id} a={a} sel={!!sel[a.id]} onSel={v=>setSel(s=>({...s,[a.id]:v}))} onUpd={p=>upd(a.id,p)} onDel={()=>del(a.id)}/>)}
      </div>
    </>}

    {tab==='settings' && <div className="grid">
      <div className="card"><div className="content"><h3>People</h3><PeopleEditor people={people} onChange={setPeople}/></div></div>
      <div className="card"><div className="content"><h3>Categories</h3><CatEditor categories={cats} onChange={setCats}/></div></div>
    </div>}

    {tab==='pwa' && <div className="card"><div className="content"><h3>Installable App (PWA)</h3>
      <div className="actions">
        <button className="btn" onClick={dlManifest}>Download manifest.webmanifest</button>
        <button className="btn" onClick={dlSW}>Download sw.js</button>
        <button className="btn" onClick={()=>dlIcon(192)}>Download icon-192.png</button>
        <button className="btn" onClick={()=>dlIcon(512)}>Download icon-512.png</button>
      </div>
      <ol><li>Deploy this project.</li><li>Ensure files are at site root.</li><li>Open on Android → Add to Home screen.</li></ol>
      <pre className="muted">{snippet}</pre>
    </div></div>}

    {tab==='tests' && <div className="card"><div className="content"><h3>Diagnostics & Tests</h3>
      <div className="actions"><button className="btn" onClick={()=>tests(setOut)}>Run tests</button><button className="btn" onClick={()=>setOut('')}>Clear</button></div>
      <pre className="muted" style={{whiteSpace:'pre-wrap'}}>{out||'No tests run yet.'}</pre>
    </div></div>}
  </div>)
}

function AddForm({people,categories,onAdd,onNewCategory}:{people:string[];categories:string[];onAdd:(a:Appt)=>void;onNewCategory:(c:string)=>void}){
  const [d,setD]=useState<Appt>(()=>({id:crypto.randomUUID(),title:'Doctor visit',people:[people[0]??'Piyush'],category:categories[0]??'Doctor',provider:'',location:'',start:new Date(Date.now()+60*60*1000).toISOString().slice(0,16),end:new Date(Date.now()+90*60*1000).toISOString().slice(0,16),telehealth:false,reminderMins:90,notes:''}))
  const [nc,setNC]=useState('')
  function save(){ const p={...d,id:crypto.randomUUID(),start:nISO(d.start),end:nISO(d.end)}; onAdd(p); setD({...d,id:crypto.randomUUID()}) }
  return (<div className="card"><div className="content"><h3>Add appointment</h3>
    <div className="row">
      <div><label>Title</label><input value={d.title} onChange={e=>setD({...d,title:e.target.value})} placeholder="e.g., Pediatric checkup"/></div>
      <div><label>Category</label><div style={{display:'flex',gap:8}}>
        <select value={d.category} onChange={e=>setD({...d,category:e.target.value})}>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select>
        <input placeholder="New…" value={nc} onChange={e=>setNC(e.target.value)} style={{width:120}}/><button className="btn" onClick={()=>{if(nc.trim()){onNewCategory(nc.trim()); setD({...d,category:nc.trim()}); setNC('')}}}>Add</button>
      </div></div>
      <div><label>People</label><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{people.map(p=><label key={p} className="pill"><input type="checkbox" checked={d.people.includes(p)} onChange={e=>{const n=e.target.checked?Array.from(new Set([...d.people,p])):d.people.filter(x=>x!==p); setD({...d,people:n})}}/>{p}</label>)}</div></div>
      <div><label>Provider / Doctor</label><input value={d.provider||''} onChange={e=>setD({...d,provider:e.target.value})} placeholder="e.g., Dr. Kullnat"/></div>
      <div style={{gridColumn:'1/3'}}><label>Location</label><input value={d.location||''} onChange={e=>setD({...d,location:e.target.value})} placeholder="e.g., Allegro Pediatrics, Redmond"/></div>
      <div><label>Start</label><input type="datetime-local" value={toLocal(d.start)} onChange={e=>setD({...d,start:e.target.value})}/></div>
      <div><label>End</label><input type="datetime-local" value={toLocal(d.end)} onChange={e=>setD({...d,end:e.target.value})}/></div>
      <div style={{display:'flex',alignItems:'center',gap:8}}><input id="tele" type="checkbox" checked={!!d.telehealth} onChange={e=>setD({...d,telehealth:e.target.checked})}/><label htmlFor="tele">Telehealth</label></div>
      <div><label>Reminder (minutes before)</label><input type="number" min={0} step={5} value={d.reminderMins??''} onChange={e=>setD({...d,reminderMins:e.target.value===''?null:Number(e.target.value)})} placeholder="e.g., 90"/></div>
      <div style={{gridColumn:'1/3'}}><label>Notes</label><textarea value={d.notes||''} onChange={e=>setD({...d,notes:e.target.value})} placeholder="Bring insurance card, vaccine record…"/></div>
    </div>
    <div className="actions" style={{marginTop:12}}><button className="primary" onClick={save}>Add</button></div>
  </div></div>)
}

function Row({a,sel,onSel,onUpd,onDel}:{a:Appt;sel:boolean;onSel:(v:boolean)=>void;onUpd:(p:Partial<Appt>)=>void;onDel:()=>void}){
  const s=new Date(a.start), e=new Date(a.end)
  function copy(){ const t=`${a.title} — ${s.toLocaleString()} to ${e.toLocaleTimeString()}
People: ${a.people.join(', ')}
Place: ${a.location||''}
Provider: ${a.provider||''}
Notes: ${a.notes||''}`.trim(); navigator.clipboard.writeText(t) }
  return (<div className="card"><div className="content">
    <div className="actions" style={{justifyContent:'space-between'}}>
      <label className="pill"><input type="checkbox" checked={sel} onChange={e=>onSel(e.target.checked)}/> Select</label>
      <div className="actions"><button className="btn" onClick={copy}>Copy</button><button className="btn" onClick={onDel}>Delete</button></div>
    </div>
    <div style={{marginTop:8}}>
      <div style={{fontWeight:600}}>{a.title}</div>
      <div className="muted">{s.toLocaleString()} → {e.toLocaleTimeString()}</div>
      <div>People: <span className="muted">{a.people.join(', ')}</span></div>
      <div>Category: <span className="muted">{a.category}</span>{a.telehealth?<span className="pill" style={{marginLeft:8}}>Telehealth</span>:null}</div>
      <div>Provider: <span className="muted">{a.provider||'—'}</span></div>
      <div>Location: <span className="muted">{a.location||'—'}</span></div>
      <div>Reminder: <span className="muted">{a.reminderMins?`${a.reminderMins} min before`:'—'}</span></div>
      {a.notes&&<div className="muted line-clamp-2">{a.notes}</div>}
    </div>
  </div></div>)
}

function pad(n:number){return n.toString().padStart(2,'0')} function toUTC(d:Date){const y=d.getUTCFullYear(),m=pad(d.getUTCMonth()+1),da=pad(d.getUTCDate()),hh=pad(d.getUTCHours()),mm=pad(d.getUTCMinutes()),ss=pad(d.getUTCSeconds()); return `${y}${m}${da}T${hh}${mm}${ss}Z`}
function nISO(v:string){ if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return new Date(v).toISOString(); return new Date(v).toISOString() }
function esc(s:string){return s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function buildICS(items:Appt[]):string{const now=toUTC(new Date()); const out=["BEGIN:VCALENDAR","PRODID:-//Family Appointment Manager//EN","VERSION:2.0","CALSCALE:GREGORIAN"]; for(const a of items){const uid=a.id||crypto.randomUUID(); const dtS=toUTC(new Date(a.start)), dtE=toUTC(new Date(a.end)); const title=esc(a.title||'Appointment'); const descParts=[] as string[]; if(a.provider)descParts.push(`Provider: ${a.provider}`); if(a.people?.length)descParts.push(`People: ${a.people.join(', ')}`); if(a.notes)descParts.push(a.notes); const desc=esc(descParts.join('\\n')); const loc=esc(a.location||''); out.push("BEGIN:VEVENT",`UID:${uid}`,`DTSTAMP:${now}`,`DTSTART:${dtS}`,`DTEND:${dtE}`,`SUMMARY:${title}`, loc?`LOCATION:${loc}`:"", desc?`DESCRIPTION:${desc}`:"", "END:VEVENT"); } out.push("END:VCALENDAR"); return out.filter(Boolean).join("\r\n")}
function unesc(s:string){return s.replace(/\\n/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\')}
function parseICS(text:string):Appt[]{const events=text.split(/BEGIN:VEVENT/).slice(1).map(c=>'BEGIN:VEVENT'+c); const out:Appt[]=[]; for(const ev of events){const g=(re:RegExp)=>(ev.match(re)?.[1]||'').trim(); const DTSTART=g(/DTSTART(?:;[^:\n]+)?:([\dTZ]+)/); const DTEND=g(/DTEND(?:;[^:\n]+)?:([\dTZ]+)/); const SUMMARY=g(/SUMMARY:(.*)/); const LOCATION=g(/LOCATION:(.*)/); const DESCRIPTION=g(/DESCRIPTION:(.*)/); const start=pICS(DTSTART); const end=pICS(DTEND||DTSTART); const notes=unesc(DESCRIPTION); const provider=(notes.match(/Provider:\s*([^\\n]+)/)?.[1]||'').trim(); const ppl=(notes.match(/People:\s*([^\\n]+)/)?.[1]||'').trim(); const people=ppl?ppl.split(/,\s*/).filter(Boolean):[]; out.push({id:crypto.randomUUID(), title:(SUMMARY||'Appointment'), people, category:'Imported', provider, location:(LOCATION||''), start:start.toISOString(), end:end.toISOString(), telehealth:false, reminderMins:null, notes}); } return out }
function pICS(s:string){ if(!s) return new Date(); if(/Z$/.test(s)){const yyyy=+s.slice(0,4),mm=+s.slice(4,6)-1,dd=+s.slice(6,8),HH=+s.slice(9,11)||0,MM=+s.slice(11,13)||0,SS=+s.slice(13,15)||0; return new Date(Date.UTC(yyyy,mm,dd,HH,MM,SS))} if(/^\d{8}$/.test(s)){const yyyy=+s.slice(0,4),mm=+s.slice(4,6)-1,dd=+s.slice(6,8); return new Date(yyyy,mm,dd)} return new Date(s) }
function toLocal(v:string){ const d=new Date(v); const y=d.getFullYear(), m=(d.getMonth()+1).toString().padStart(2,'0'), day=d.getDate().toString().padStart(2,'0'), hh=d.getHours().toString().padStart(2,'0'), mm=d.getMinutes().toString().padStart(2,'0'); return `${y}-${m}-${day}T${hh}:${mm}` }
function dlManifest(){ const m={"name":"Family Appointment Manager","short_name":"FAM","start_url":"/","display":"standalone","background_color":"#0f172a","theme_color":"#0f172a","icons":[{"src":"/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"/icon-512.png","sizes":"512x512","type":"image/png"}]}; trig('manifest.webmanifest', new Blob([JSON.stringify(m,null,2)],{type:'application/manifest+json'})) }
function dlSW(){ const s=`const CACHE='fam-cache-v1';self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/manifest.webmanifest','/icon-192.png','/icon-512.png'])));self.skipWaiting();});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return resp;})));});`; trig('sw.js', new Blob([s],{type:'text/javascript'})) }
function dlIcon(size:number){ const c=document.createElement('canvas'); c.width=c.height=size; const ctx=c.getContext('2d')!; ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,size,size); ctx.fillStyle='#fff'; ctx.font=`${Math.floor(size*0.28)}px sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('FAM', size/2, size/2); c.toBlob(b=>{ if(b) trig(`icon-${size}.png`, b) }, 'image/png') }
function trig(name:string, blob:Blob){ const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url) }
const snippet = `if ('serviceWorker' in navigator) {\n  window.addEventListener('load', () => {\n    navigator.serviceWorker.register('/sw.js', { scope: '/' })\n  })\n}`
function tests(set:(s:string)=>void){ const logs:string[]=[]; let p=0,f=0; function asrt(n:string,c:boolean){ if(c){p++; logs.push('✓ '+n)} else {f++; logs.push('✗ '+n)} } const d=new Date(Date.UTC(2025,0,2,3,4,5)); asrt('toUTC formats', toUTC(d)==='20250102T030405Z'); const appt:Appt={id:'t1',title:'Wellness Check',people:['Samara'],category:'Doctor',provider:'Dr. Example',location:'Allegro Pediatrics, Redmond',start:new Date('2025-12-12T16:30:00-08:00').toISOString(),end:new Date('2025-12-12T16:50:00-08:00').toISOString(),telehealth:false,reminderMins:60,notes:'Bring records'}; const ics=buildICS([appt]); asrt('ICS has SUMMARY', /SUMMARY:Wellness Check/.test(ics)); const parsed=parseICS(ics); asrt('Round-trip 1 event', parsed.length===1); asrt('Parsed title ok', parsed[0].title==='Wellness Check'); logs.push('',`Passed: ${p}, Failed: ${f}`); set(logs.join('\n')) }
