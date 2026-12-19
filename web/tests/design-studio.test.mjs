import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
async function load(path) {
  const text=await fs.readFile(new URL(path,import.meta.url),'utf8');
  const code=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
const {designPrompts,buildDesignPrompt,cornerPreset,groundZones}=await load('../lib/design.ts');
const {defaultState,normalizeState,validateProjectState}=await load('../lib/defaults.ts');
const {workspaceHref,parseWorkspaceRoute}=await load('../lib/view-route.ts');
test('24 distinct prompts include 12 visualization and 12 planning tasks',()=>{
  assert.equal(designPrompts.length,24); assert.equal(new Set(designPrompts.map(p=>p[0])).size,24);
  for(const [id] of designPrompts){const p=buildDesignPrompt(id,cornerPreset);assert.match(p,/45 × 24 ft/);assert.match(p,/not for construction/);assert.match(p,/transformer/);}
  assert.throws(()=>buildDesignPrompt('unknown',cornerPreset),/Unknown/);
});
test('gross zoning exactly fills preset without overlaps or out of bounds',()=>{
  const zones=groundZones(cornerPreset);
  assert.equal(zones.reduce((n,z)=>n+z.w*z.h,0),1080);
  for(const a of zones){assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=45&&a.y+a.h<=24);for(const b of zones){if(a!==b)assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);}}
  assert.equal(groundZones({...cornerPreset,widthFt:30}),null);
  assert.equal(groundZones({...cornerPreset,sideRoad:'West'}),null);
});
test('design migration preserves old records and independent financial data',()=>{
  const state=defaultState(); const old=JSON.parse(JSON.stringify(state));
  assert.equal(normalizeState(old).construction.design,undefined);
  const before=JSON.stringify(state.accounts);
  state.construction.design={...cornerPreset,decisions:'Ivory finish'};
  state.construction.documents.push({id:'d1',title:'Concept board',category:'PLAN',date:'2026-12-19',designPromptIds:['buildingcompletion','nightview'],attachments:[{pathname:'local://example',name:'render.png',contentType:'image/png',size:100}]});
  const restored=validateProjectState(normalizeState(JSON.parse(JSON.stringify(state))));
  assert.equal(restored.construction.design.decisions,'Ivory finish');
  assert.equal(restored.construction.documents[0].designPromptIds.length,2);
  assert.equal(JSON.stringify(restored.accounts),before);
  assert.deepEqual(restored.construction.floors,state.construction.floors);
  assert.throws(()=>validateProjectState({...restored,construction:{...restored.construction,design:{...cornerPreset,widthFt:0}}}),/Invalid plot dimensions/);
});
test('design navigation is whitelisted and evidence uses existing document storage',async()=>{
  assert.equal(workspaceHref('build','design'),'/?view=build&tab=design');
  assert.deepEqual(parseWorkspaceRoute('?view=build&tab=design'),{section:'build',feature:'design'});
  const ui=await fs.readFile(new URL('../components/views/DesignStudio.tsx',import.meta.url),'utf8');
  const backup=await fs.readFile(new URL('../lib/local-db.ts',import.meta.url),'utf8');
  assert.match(ui,/saveEvidence\(f,mode\)/);assert.match(ui,/patch\(\{documents:/);assert.match(backup,/construction\?\.documents/);
});
