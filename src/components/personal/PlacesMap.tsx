import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
type Point = {id:string;title:string;latitude:number;longitude:number};
export default function PlacesMap({points,onPick}:{points:Point[];onPick?:(lat:number,lng:number)=>void}) {
 const container=useRef<HTMLDivElement>(null);
 const map=useRef<L.Map>(); const pick=useRef(onPick); pick.current=onPick;
 useEffect(()=>{
  if(!container.current)return;
  const m=L.map(container.current,{scrollWheelZoom:false}).setView([41.9,12.5],5);map.current=m;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(m);
  m.on('click',e=>pick.current?.(Number(e.latlng.lat.toFixed(6)),Number(e.latlng.lng.toFixed(6))));
  const observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(container.current);
  return ()=>{observer.disconnect();m.remove();map.current=undefined;};
 },[]);
 useEffect(()=>{
  if(!map.current)return;
  const layer=L.layerGroup().addTo(map.current);
  for(const point of points) {
   const label=document.createElement('span');label.textContent=point.title;
   L.circleMarker([point.latitude,point.longitude],{radius:9,color:'#0305ff',fillColor:'#05ff03',fillOpacity:1}).bindPopup(label).addTo(layer);
  }
  if(points.length) map.current.fitBounds(L.latLngBounds(points.map(p=>[p.latitude,p.longitude] as [number,number])),{maxZoom:13,padding:[25,25]});
  return ()=>{layer.remove();};
 },[points]);
 return <div ref={container} aria-label="Mappa dei luoghi / Places map" className="relative z-0 h-72 w-full rounded-xl border border-border overflow-hidden" />;
}
