export const GLOBE_CATEGORIES = ['EQ','TC','FL','WF','VO','TS','MET'] as const;
export type GlobeCategory = typeof GLOBE_CATEGORIES[number];
export type GlobeLevel = 'unknown'|'green'|'yellow'|'red';
export type Position = { latitude:number; longitude:number; radius_km:number };
export type GlobeEvent = { id:string; category:GlobeCategory; level:'yellow'|'red'; title:string; date:string; url:string; latitude:number; longitude:number; magnitude?:number; polygons?:number[][][]; spatialKnown:boolean };
export type GlobeFeed = { events:GlobeEvent[]; coverage:Partial<Record<GlobeCategory,boolean>>; fetched_at:string|null };
export const globeIntervalMinutes = (level:GlobeLevel) => level==='red'?3:level==='yellow'?10:level==='unknown'?10:60;
export function distanceKm(a:Position|{latitude:number;longitude:number},b:{latitude:number;longitude:number}) {
 const r=Math.PI/180, dlat=(b.latitude-a.latitude)*r,dlon=(b.longitude-a.longitude)*r;
 const h=Math.sin(dlat/2)**2+Math.cos(a.latitude*r)*Math.cos(b.latitude*r)*Math.sin(dlon/2)**2;
 return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
function ringNear(ring:number[][],p:Position):boolean {
 let inside=false;const rad=Math.PI/180,scale=Math.cos(p.latitude*rad)*111.195;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>p.latitude)!==(b[1]>p.latitude)&&p.longitude<(b[0]-a[0])*(p.latitude-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  const ax=(a[0]-p.longitude)*scale,ay=(a[1]-p.latitude)*111.195,bx=(b[0]-p.longitude)*scale,by=(b[1]-p.latitude)*111.195;
  const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(ax+t*dx,ay+t*dy)<=p.radius_km)return true;
 }
 return inside;
}
export function eventNear(e:GlobeEvent,p:Position) {
 if(e.category==='EQ')return distanceKm(p,e)<=p.radius_km;
 return e.spatialKnown&&!!e.polygons?.some(r=>ringNear(r,p));
}
export function globeMonitor(feed:GlobeFeed|undefined,p:Position,now=Date.now()) {
 const fresh=!!feed?.fetched_at&&now-Date.parse(feed.fetched_at)<15*60_000;
 return GLOBE_CATEGORIES.map(category=>{
  const events=fresh?(feed?.events??[]).filter(e=>e.category===category&&eventNear(e,p)):[];
  const level:GlobeLevel=!fresh?'unknown':events.some(e=>e.level==='red')?'red':events.length?'yellow':!feed?.coverage[category]?'unknown':'green';
  return {category,level,events};
 });
}
export function overallLevel(monitor:ReturnType<typeof globeMonitor>):GlobeLevel {
 return monitor.some(x=>x.events.some(e=>e.level==='red'))?'red':monitor.some(x=>x.events.length)?'yellow':monitor.every(x=>x.level==='unknown')?'unknown':'green';
}
export function normalizeGlobeFeature(f:any,now=Date.now()):GlobeEvent|null {
 const p=f?.properties,c=f?.geometry?.coordinates;
 if(!['EQ','TC','FL','WF','VO'].includes(p?.eventtype)||f?.geometry?.type!=='Point'||!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90)return null;
 if(p.iscurrent!==true&&p.iscurrent!=='true')return null;
 if(!['orange','red'].includes(String(p.alertlevel).toLowerCase()))return null;
 const date=String(p.fromdate??'');const utc=/Z$|[+-]\d\d:\d\d$/.test(date)?date:date+'Z';
 if(!Number.isFinite(Date.parse(utc))||Date.parse(utc)>now+60000||p.eventtype==='EQ'&&now-Date.parse(utc)>86400000)return null;
 const id=String(p.eventid);if(!/^\d{1,15}$/.test(id))return null;
 return {id:p.eventtype+':'+id,category:p.eventtype,level:String(p.alertlevel).toLowerCase()==='red'?'red':'yellow',title:String(p.name??p.description??p.eventtype).replace(/<[^>]*>/g,'').slice(0,250),date:utc,url:`https://www.gdacs.org/report.aspx?eventtype=${p.eventtype}&eventid=${id}`,longitude:c[0],latitude:c[1],magnitude:p.eventtype==='EQ'&&Number.isFinite(p.severitydata?.severity)?p.severitydata.severity:undefined,spatialKnown:p.eventtype==='EQ'};
}
export const globeNames:Record<GlobeCategory,string>={EQ:'Terremoti',TC:'Uragani e cicloni',FL:'Alluvioni',WF:'Incendi',VO:'Vulcani',TS:'Tsunami',MET:'Meteo estremo'};
export const globeNamesEn:Record<GlobeCategory,string>={EQ:'Earthquakes',TC:'Hurricanes and cyclones',FL:'Floods',WF:'Wildfires',VO:'Volcanoes',TS:'Tsunami',MET:'Extreme weather'};
export function globeSpeech(e:GlobeEvent,p:Position,en=false) {
 const level=en?(e.level==='red'?'Danger':'Attention'):(e.level==='red'?'Pericolo':'Attenzione');
 const where=e.category==='EQ'?(en?`Epicentre about ${Math.round(distanceKm(p,e))} kilometres away.`:`Epicentro a circa ${Math.round(distanceKm(p,e))} chilometri.`):(en?'The area reported by the source intersects your selected radius.':'L’area segnalata dalla fonte interseca il raggio selezionato.');
 return en?`Globe Alert. ${level}. GDACS global impact level ${e.level==='red'?'red':'orange'}. ${globeNamesEn[e.category]}. ${e.title}. ${where} ${e.magnitude?`Magnitude ${e.magnitude}. `:''}Event time: ${e.date}. This is an informational alert, not a local official warning or a prediction. Read the official bulletin and follow local civil protection instructions.`:`Globe Alert. ${level}. Livello di impatto globale GDACS ${e.level==='red'?'rosso':'arancione'}. ${globeNames[e.category]}. ${e.title}. ${where} ${e.magnitude?`Magnitudo ${e.magnitude}. `:''}Ora evento: ${new Date(e.date).toLocaleString('it-IT',{timeZone:'Europe/Rome'})}, ora italiana. Avviso informativo, non un’allerta ufficiale locale né una previsione. Consulta il bollettino ufficiale e segui le indicazioni della Protezione Civile locale.`;
}
