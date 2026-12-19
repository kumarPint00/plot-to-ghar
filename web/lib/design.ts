import type { DesignBrief } from './types';

export const designPrompts = [
  ['constructionprogress','Construction progress','Use a dated real site photo. Preserve the observed construction stage; label unbuilt details as illustrative.'],
  ['buildingcompletion','Building completion','Visualize the completed building from the reference photo or approved plans. Preserve footprint, levels, openings and adjacent structures.'],
  ['exteriorfinish','Exterior finishes','Compare restrained stone, plaster and brick finishes on the same elevation with identical lighting.'],
  ['tileinstallation','Tile installation','Apply a reference tile sample to the same interior, preserving room geometry and furniture; show two finishes.'],
  ['paintpreview','Paint preview','Compare warm ivory, greige and muted neutral paint on the same facade.'],
  ['facadetransform','Facade transformation','Compare the existing facade and proposed elevation without changing the footprint or adding floors.'],
  ['landscapeplan','Landscape plan','Propose lightweight planters and seating only in available approved space; no assumed extra land.'],
  ['boundarydesign','Boundary and gates','Compare entrances and gates inside the boundary; do not assume vehicle clearance or public land.'],
  ['nightview','Night view','Render the identical proposed elevation at dusk with restrained exterior lighting.'],
  ['rooftopdesign','Rooftop design','Visualize the guest suite, shaded seating and lightweight terrace garden; keep utility and access areas clear.'],
  ['materialswap','Material comparison','Keep geometry unchanged while comparing sandstone, brick, plaster and wood accents.'],
  ['projectshowcase','Project showcase','Create consistent front, side and aerial views of the proposed house; label as concept, never completed evidence.'],
  ['floorplan','Floor plan','Create alternative gross zoning diagrams and area schedules. Identify missing wall thicknesses, circulation and setbacks.'],
  ['vastuplan','Vastu alternatives','Compare user-preferred Vastu zoning with daylight, ventilation, privacy and access tradeoffs; no promises of outcomes.'],
  ['parkinglayout','Parking layout','Show vehicles, gate and turning space conceptually; flag unverified swept paths and column clearance.'],
  ['shoplayout','Shop layout','Compare compact shop modules, storage, independent pedestrian access and WCs.'],
  ['interiordesign','Interior design','Create practical furniture layouts for bedrooms, living area and kitchen without inventing room dimensions.'],
  ['daylightanalysis','Daylight study','Illustrate possible daylight openings and identify inputs needed for a real solar/daylight simulation.'],
  ['ventilationplan','Ventilation study','Illustrate ventilation paths and identify enclosed rooms needing professional review.'],
  ['constructioncost','Cost planning','List quantities and rates that must be obtained from approved drawings and quotations; do not invent costs.'],
  ['plumbinglayout','Plumbing concept','Show conceptual wet-area coordination and service shafts; leave sizing and routing to qualified designers.'],
  ['electricallayout','Electrical concept','Show indicative outlets and lighting zones only; no wiring, loads or transformer clearances assumed.'],
  ['constructiontimeline','Construction timeline','Propose dependency-based planning stages with survey, statutory and engineering release gates; avoid fictitious dates.'],
  ['budgetoptimization','Budget optimization','Compare finish choices and phasing without reducing safety or code requirements; use actual quotes for prices.'],
] as const;
export type DesignPromptId = (typeof designPrompts)[number][0];
export const cornerPreset: DesignBrief = {
  lengthFt:45, widthFt:24, frontage:'North', sideRoad:'East',
  ground:'Three shops, tandem bay for two compact cars, two WCs, independent residential stairs.',
  first:'Three family bedrooms, three attached bathrooms, common bathroom, living area with private sleeping nook, open kitchen.',
  roof:'Small guest suite and attached bathroom, terrace garden, seating and utility zone.',
  constraints:'Existing road-side transformer near corner; location and electrical clearances unverified. Plinth height, road level, setbacks, road widths, vehicle swept path and approvals pending. No basement in base scope.',
  finish:'Warm ivory plaster, sandstone accent, charcoal shutters and window frames, restrained wood-tone accents.',
  decisions:'', reviewNotes:'',
};
export function buildDesignPrompt(id:DesignPromptId, brief:DesignBrief) {
  const item=designPrompts.find(p=>p[0]===id);
  if (!item) throw new Error('Unknown design prompt');
  return `${item[1]} — architectural planning concept\n${item[2]}\nPlot: ${brief.lengthFt} × ${brief.widthFt} ft (${(brief.lengthFt*brief.widthFt).toFixed(2)} sq ft gross); frontage: ${brief.frontage}; side road: ${brief.sideRoad}.\nGround: ${brief.ground}\nFirst: ${brief.first}\nRoof: ${brief.roof}\nFinish: ${brief.finish}\nConstraints: ${brief.constraints}\nDecisions: ${brief.decisions || 'Not yet recorded'}\nUse the uploaded reference drawings and photographs, if available. Do not invent site measurements, buildable area, engineering details or regulatory approval. Mark all output as conceptual and not for construction. Preserve the same building geometry in every comparison.`;
}
export function groundZones(brief:DesignBrief) {
  if(brief.lengthFt!==45 || brief.widthFt!==24 || brief.frontage!=='North' || brief.sideRoad!=='East' || brief.ground!==cornerPreset.ground) return null;
  return [{name:'Shop 1',x:0,y:0,w:12,h:10},{name:'Shop 2',x:12,y:0,w:12,h:10},{name:'Shop 3',x:24,y:0,w:12,h:10},{name:'WCs / service',x:36,y:0,w:9,h:10},{name:'Access',x:0,y:10,w:45,h:4},{name:'Stair',x:0,y:14,w:14,h:10},{name:'Tandem parking',x:14,y:14,w:31,h:10}];
}
