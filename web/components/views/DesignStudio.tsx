'use client';

import { useEffect, useState } from 'react';
import { Clipboard, ImagePlus, Ruler, Image as ImageIcon, FileText, ShieldAlert } from 'lucide-react';
import { buildDesignPrompt, cornerPreset, designPrompts, groundZones, type DesignPromptId } from '@/lib/design';
import type { AttachmentRef, DesignBrief } from '@/lib/types';
import { saveEvidence, openEvidence } from '@/lib/evidence';
import { getLocalAttachment } from '@/lib/local-db';
import type { SuiteProps, UpdateSuite } from './ConstructionHub';

const labels = {ground:'Ground floor',first:'First floor',roof:'Roof / penthouse',constraints:'Site constraints and unresolved approvals',finish:'Finish palette',decisions:'Design decisions',reviewNotes:'Survey / architect / engineer review notes'} as const;
const allowedTypes = ['image/jpeg','image/png','image/webp','application/pdf'];

function EvidencePreview({refFile}: {refFile:AttachmentRef}) {
  const [url,setUrl]=useState('');
  const [error,setError]=useState(false);
  useEffect(()=>{
    let cancelled=false, blobUrl='';
    setUrl('');setError(false);
    if(!refFile.contentType.startsWith('image/')) return;
    if(!refFile.pathname.startsWith('local://')) {setUrl('/api/attachments?path='+encodeURIComponent(refFile.pathname)); return;}
    getLocalAttachment(refFile.pathname).then(row=>{
      if(cancelled)return;
      if(!row){setError(true);return;}
      blobUrl=URL.createObjectURL(row.blob);setUrl(blobUrl);
    }).catch(()=>{if(!cancelled)setError(true);});
    return ()=>{cancelled=true;if(blobUrl)URL.revokeObjectURL(blobUrl);};
  },[refFile.pathname,refFile.contentType]);
  return <button type="button" className="designPreview" onClick={()=>openEvidence(refFile).catch(()=>setError(true))}>
    {url&&!error?<img src={url} alt={refFile.name} onError={()=>setError(true)}/>:<span className="designPlaceholder"><FileText size={28}/>{error?'Preview unavailable':refFile.contentType==='application/pdf'?'Open PDF':'Loading preview…'}</span>}
    <span>{refFile.name}</span>
  </button>;
}

export function DesignStudio({state,mode,patch}:SuiteProps & {patch:UpdateSuite}) {
  const saved=state.construction.design;
  const [draft,setDraft]=useState<DesignBrief>(saved||{...cornerPreset});
  const [section,setSection]=useState<'brief'|'prompts'|'gallery'>('brief');
  const [selected,setSelected]=useState<DesignPromptId>('buildingcompletion');
  const [links,setLinks]=useState<DesignPromptId[]>(['buildingcompletion']);
  const [title,setTitle]=useState('');
  const [notes,setNotes]=useState('');
  const [files,setFiles]=useState<File[]>([]);
  const [uploadKey,setUploadKey]=useState(0);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [filter,setFilter]=useState('all');
  const [promptSet,setPromptSet]=useState<'visual'|'planning'>('visual');
  const docs=state.construction.documents.filter(d=>d.designPromptIds?.length);
  const covered=new Set(docs.flatMap(d=>d.designPromptIds||[]));
  const active=saved||draft;
  const zones=groundZones(active);
  const prompt=buildDesignPrompt(selected,active);
  const dirty=JSON.stringify(draft)!==JSON.stringify(saved);
  function update<K extends keyof DesignBrief>(key:K,value:DesignBrief[K]) {setDraft(old=>({...old,[key]:value}));}
  async function saveBrief(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setNotice('');setError('');
    try {
      if(![draft.lengthFt,draft.widthFt].every(v=>Number.isFinite(v)&&v>0&&v<=1000))throw new Error('Enter valid plot dimensions (1–1,000 ft).');
      await patch({design:draft});setNotice('Design brief saved. Floor budgets and ledger unchanged.');
    } catch(e){setError(e instanceof Error?e.message:'Unable to save brief.');}finally{setBusy(false);}
  }
  async function copyPrompt() {
    setError('');setNotice('');
    try{await navigator.clipboard.writeText(prompt);setNotice('Prompt copied. Paste it into your preferred AI image or planning tool.');}
    catch{setNotice('Clipboard unavailable. Select and copy the prompt text below.');}
  }
  async function upload(e:React.FormEvent) {
    e.preventDefault();setError('');setNotice('');
    if(!title.trim()||!links.length||!files.length||files.length>12){setError('Add a title, at least one prompt, and 1–12 files.');return;}
    if(files.some(f=>!allowedTypes.includes(f.type)||f.size<=0||f.size>8*1024*1024)){setError('Use JPG, PNG, WebP or PDF files up to 8 MB each.');return;}
    setBusy(true);
    try {
      const attachments:AttachmentRef[]=[];
      for(const f of files)attachments.push(await saveEvidence(f,mode));
      await patch({documents:[...state.construction.documents,{id:crypto.randomUUID(),title:title.trim(),category:'PLAN',date:new Date().toISOString().slice(0,10),notes:notes.trim(),designPromptIds:links,attachments}]});
      setTitle('');setNotes('');setFiles([]);setUploadKey(k=>k+1);setNotice('Concept added to gallery and project documents.');
    }catch(e){setError(e instanceof Error?e.message:'Unable to save concept.');}finally{setBusy(false);}
  }
  function changeSection(value:typeof section){setSection(value);setNotice('');setError('');}
  return <div className="stack designStudio">
    <section className="panel">
      <div className="sectionHead"><div><h2>Design Studio</h2><p>Develop a consistent house concept, save references and track visual decisions before construction.</p></div><Ruler size={24}/></div>
      <div className="designStats"><div><small>Gross plot</small><b>{active.lengthFt} × {active.widthFt} ft</b><span>{(active.lengthFt*active.widthFt).toLocaleString('en-IN')} sq ft</span></div><div><small>Visual prompts</small><b>{designPrompts.slice(0,12).filter(p=>covered.has(p[0])).length}/12</b><span>With uploaded references</span></div><div><small>Concepts</small><b>{docs.length}</b><span>Saved in documents</span></div></div>
      <div className="estimateModes" role="tablist" aria-label="Design workspace">
        {(['brief','prompts','gallery'] as const).map(t=><button key={t} type="button" role="tab" aria-selected={section===t} className={section===t?'selected':''} onClick={()=>changeSection(t)}>{t==='brief'?'Design brief':t==='prompts'?'AI prompts':'Concept gallery'}</button>)}
      </div>
      <p className="warning"><ShieldAlert size={17}/> Concept only. No approved setbacks, structural design, transformer clearance or construction release is inferred.</p>
    </section>
    {notice&&<p role="status" className="panel">{notice}</p>}{error&&<p role="alert" className="error">{error}</p>}
    {section==='brief'&&<>
      <form className="panel form" onSubmit={saveBrief}>
        <div className="sectionHead"><div><h2>Plot and requirements</h2><p>{saved?'Saved design brief':'45 × 24 corner-plot example. Review and save before using as your project brief.'}</p></div><button type="button" className="secondary small" disabled={busy} onClick={()=>setDraft({...cornerPreset})}>Load corner preset</button></div>
        <div className="grid2">
          <label>Frontage (ft)<input required type="number" min="1" max="1000" step="any" value={draft.lengthFt} onChange={e=>update('lengthFt',Number(e.target.value))}/></label>
          <label>Depth (ft)<input required type="number" min="1" max="1000" step="any" value={draft.widthFt} onChange={e=>update('widthFt',Number(e.target.value))}/></label>
          <label>Front road<select value={draft.frontage} onChange={e=>update('frontage',e.target.value)}>{['North','East','South','West','Unknown'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Side road<select value={draft.sideRoad} onChange={e=>update('sideRoad',e.target.value)}>{['East','West','North','South','None','Unknown'].map(v=><option key={v}>{v}</option>)}</select></label>
        </div>
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key=><label key={key}>{labels[key]}<textarea rows={key==='constraints'?4:2} maxLength={4000} value={draft[key]} onChange={e=>update(key,e.target.value)}/></label>)}
        <button type="submit" className="primary" disabled={busy||!dirty}>{busy?'Saving…':dirty?'Save design brief':'Design brief saved'}</button>
      </form>
      <section className="panel">
        <h2>Plot zoning concept</h2><p className="muted">Gross proportional plot outline. The preset shows the existing conceptual shop, parking and stair arrangement; dimensions are not clear internal room sizes.</p>
        {zones?<svg className="designPlan" viewBox="-1 -4 47 32" role="img" aria-label="45 by 24 foot gross ground concept: three shops, service area, access, stair and tandem parking">
          <rect x="0" y="-3" width="45" height="2.4" fill="#64748b"/><text x="22.5" y="-1.4" textAnchor="middle" fontSize="1.3" fill="white">NORTH ROAD</text>
          {zones.map((z,i)=><g key={z.name}><rect x={z.x} y={z.y} width={z.w} height={z.h} fill={i<3?'#ead1a1':i===6?'#c6dbca':i===5?'#ddd3ed':'#e3e8ef'} stroke="#526074" strokeWidth=".15"/><text x={z.x+z.w/2} y={z.y+z.h/2-.25} textAnchor="middle" fontSize={i===3?1:1.25} fill="#243244">{z.name}</text><text x={z.x+z.w/2} y={z.y+z.h/2+1.2} textAnchor="middle" fontSize="1" fill="#243244">{z.w} × {z.h} ft</text></g>)}
          <text x="22.5" y="26.2" fontSize="1.2" textAnchor="middle" fill="#334155">45 ft frontage × 24 ft depth · East road on right</text>
        </svg>:<div className="designOutline" style={{aspectRatio:active.lengthFt/active.widthFt}}><b>{active.lengthFt} × {active.widthFt} ft</b><small>Gross plot boundary only — custom zoning pending</small></div>}
      </section>
    </>}
    {section==='prompts'&&<section className="panel form">
      <h2>AI prompt library</h2><p className="muted">24 reusable, project-specific prompts. Copy into an AI tool, then import its output. No AI service or paid API is connected. {saved?'Using the saved brief.':'Using the example brief until you save your own.'}</p>
      <div className="estimateModes"><button type="button" className={promptSet==='visual'?'selected':''} onClick={()=>{setPromptSet('visual');setSelected('buildingcompletion');}}>12 visual prompts</button><button type="button" className={promptSet==='planning'?'selected':''} onClick={()=>{setPromptSet('planning');setSelected('floorplan');}}>12 planning prompts</button></div>
      <div className="designPromptGrid">{designPrompts.slice(promptSet==='visual'?0:12,promptSet==='visual'?12:24).map(p=><button type="button" key={p[0]} aria-pressed={selected===p[0]} className={selected===p[0]?'designPrompt selected':'designPrompt'} onClick={()=>setSelected(p[0])}><b>{p[1]}</b><small>{covered.has(p[0])?'Reference saved':'Not yet visualized'}</small></button>)}</div>
      <label>Ready-to-copy prompt<textarea readOnly value={prompt} rows={11}/></label><button type="button" className="primary" onClick={copyPrompt}><Clipboard size={16}/> Copy prompt</button>
      <button type="button" className="secondary" onClick={()=>{setLinks([selected]);changeSection('gallery');}}>Import a result for this prompt</button>
    </section>}
    {section==='gallery'&&<>
      <form className="panel form" onSubmit={upload}>
        <div className="sectionHead"><div><h2>Import a concept or drawing</h2><p>Keep AI concepts distinct from actual construction progress photos.</p></div><ImagePlus size={22}/></div>
        <label>Title<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Facade options / terrace concept board"/></label>
        <label>Concept files<input key={uploadKey} required type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
        <fieldset className="designTags"><legend>Related prompts (select all represented in the board)</legend>{designPrompts.map(p=><label key={p[0]}><input type="checkbox" checked={links.includes(p[0])} onChange={e=>setLinks(prev=>e.target.checked?[...prev,p[0]]:prev.filter(id=>id!==p[0]))}/>{p[1]}</label>)}</fieldset>
        <label>Design notes / source<textarea maxLength={4000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="AI-generated, photographed reference or architect drawing; unresolved items…"/></label>
        <button className="primary" disabled={busy} type="submit">{busy?'Saving concept…':'Save to concept gallery'}</button>
      </form>
      <section className="panel">
        <div className="sectionHead"><h2>Concept gallery</h2><select aria-label="Filter by prompt" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All concepts</option>{designPrompts.map(p=><option key={p[0]} value={p[0]}>{p[1]}</option>)}</select></div>
        {!docs.filter(d=>filter==='all'||d.designPromptIds?.includes(filter)).length?<div className="emptySection"><ImageIcon size={28}/><b>No matching concepts</b><p>Import generated visualization boards or professional drawings above.</p></div>:<div className="designGallery">{docs.filter(d=>filter==='all'||d.designPromptIds?.includes(filter)).map(d=><article className="suiteRecord" key={d.id}><b>{d.title}</b><small>{d.date} · Concept / reference</small><p>{d.notes}</p><div className="designTagList">{d.designPromptIds?.map(id=><span key={id}>{designPrompts.find(p=>p[0]===id)?.[1]||id}</span>)}</div><div className="designImages">{d.attachments.map(f=><EvidencePreview key={f.pathname} refFile={f}/>)}</div></article>)}</div>}
        <small className="muted">Manage or remove records in Documents. {mode==='standalone'?'Files remain on this device; include them in full backups.':'Files use the existing authenticated project storage.'}</small>
      </section>
    </>}
  </div>;
}
