"use strict";
const API="https://tie.digitraffic.fi/api", AREAS=["Riihimäki","Hyvinkää","Nurmijärvi","Vantaa","Helsinki"];
const $=id=>document.getElementById(id); let stations=[],model=null,loading=false; const observations=[],lastSeen=new Map(); let db=null; const dbReady=new Promise(resolve=>{if(!("indexedDB" in window)){resolve(null);return}const request=indexedDB.open("traffic-monitor",1);request.onupgradeneeded=()=>{const d=request.result;if(!d.objectStoreNames.contains("observations"))d.createObjectStore("observations",{keyPath:"id",autoIncrement:true})};request.onsuccess=()=>{db=request.result;resolve(db)};request.onerror=()=>resolve(null)});
const api=async path=>{const r=await fetch(API+path,{headers:{"Digitraffic-User":"traffic-monitor/0.1 github-pages"}});if(!r.ok)throw Error("HTTP "+r.status);return r.json()};
function isVt3(s){
 const p=s.properties||{}, road=p.roadAddress?.roadNumber;
 return road!=null?Number(road)===3:/^(?:vt\s*3|tie\s*3)(?:\b|_)/i.test(p.name||p.names?.fi||"");
}
function matchArea(s){
 const p=s.properties||{}, name=[p.name,p.names?.fi,p.stationName].filter(Boolean).join(" ").toLowerCase();
 const municipality=AREAS.find(a=>a.toLowerCase()===String(p.municipality||"").toLowerCase());
 if(municipality)return municipality;
 return AREAS.find(a=>name.includes(a.toLowerCase()))||
 (/lemmenmäki|herajoki|parmala/.test(name)?"Riihimäki":/noppo/.test(name)?"Hyvinkää":/klaukkala|nummimäki|karhunkorpi|kotamäki/.test(name)?"Nurmijärvi":/keimola|kivistö/.test(name)?"Vantaa":/pirkkola/.test(name)?"Helsinki":undefined);
}
function onRoute(s){
 if(!isVt3(s))return false;
 const p=s.properties||{},lat=s.geometry?.coordinates?.[1];
 if(p.municipality&& !AREAS.some(a=>a.toLowerCase()===String(p.municipality).toLowerCase()))return false;
 return !!matchArea(s)||(!p.municipality&&Number.isFinite(lat)&&lat>=60.15&&lat<=60.78);
}
function northFirst(a,b){
 const pa=a.properties?.roadAddress||{},pb=b.properties?.roadAddress||{};
 if(Number.isFinite(pa.roadSection)&&Number.isFinite(pb.roadSection))return pb.roadSection-pa.roadSection||(pb.distanceFromRoadSectionStart||0)-(pa.distanceFromRoadSectionStart||0);
 return (b.geometry?.coordinates?.[1]||0)-(a.geometry?.coordinates?.[1]||0);
}
function presetDirection(p){
 const n=String(p.presentationName||"").toLowerCase(),d=String(p.direction||""),c=String(p.directionCode??"");
 if(/ramppi|tienpinta|maisema|(?:tie|vt)\s*(?!3\b)\d+/.test(n))return "";
 if(c==="1"||d==="INCREASING_DIRECTION")return "Pohjoinen";
 if(c==="2"||d==="DECREASING_DIRECTION")return "Etelä";
 if(["3","4"].includes(c)||d.startsWith("CROSSING_ROAD"))return "";
 if(/tampereelle|hämeenlinnaan|pohjoiseen|pohjoinen/.test(n))return "Pohjoinen";
 if(/helsinkiin|etelään|etelä/.test(n))return "Etelä";
 return "";
}
function cameraTitle(s,p){
 const name=s.properties?.name||s.properties?.names?.fi||s.id;
 return String(name).replace(/^(?:vt\s*3|tie\s*3)[_\s,.-]*/i,"VT3 ").replaceAll("_"," ")+" – "+(presetDirection(p)||p.presentationName||"Kuvaussuunta tuntematon");
}
function displayPresets(s){
 const all=getPresets(s);
 const directional=all.filter(p=>presetDirection(p));
 return directional.length?directional:all;
}
function imgUrl(p){const u=p.imageUrl||p.imageUrlBase||("https://weathercam.digitraffic.fi/"+p.id+".jpg");return u.startsWith("https://")?u:null}
function getPresets(s){return (s.properties?.presets||[]).filter(p=>p.inCollection!==false&&p.id)}
async function csvDownload(){await restoreObservations();if(!observations.length)return;const cols=["havaittu_aika_iso","kamera","esiasento","kuvan_aikaleima_iso","henkiloautot","kuorma_autot","bussit","moottoripyorat","yhteensa","luottamus_keskiarvo","luottamus_minimi","luottamus_maksimi","kuva_url"];const q=x=>'"'+String(x??"").replaceAll('"','""')+'"';const rows=[cols.join(";"),...observations.map(o=>cols.map(k=>q(o[k])).join(";"))];const blob=new Blob(["\ufeff"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="traffic-monitor-"+new Date().toISOString().replaceAll(":","-")+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function record(o){observations.push(o);$("logcount").textContent=observations.length+" havaintoa";const d=await dbReady;if(d){try{d.transaction("observations","readwrite").objectStore("observations").add(o)}catch(e){console.warn("Tallennus epäonnistui",e)}}}
async function restoreObservations(){const d=await dbReady;if(!d)return;await new Promise(resolve=>{const req=d.transaction("observations","readonly").objectStore("observations").getAll();req.onsuccess=()=>{observations.splice(0,observations.length,...req.result);$("logcount").textContent=observations.length+" havaintoa";resolve()};req.onerror=()=>resolve()})}
async function clearObservations(){observations.length=0;lastSeen.clear();$("logcount").textContent="0 havaintoa";const d=await dbReady;if(d)d.transaction("observations","readwrite").objectStore("observations").clear()}
function render(){const area=$("area").value,items=stations.filter(s=>area==="all"||matchArea(s)===area);const root=$("cards");root.replaceChildren();for(const s of items){for(const p of displayPresets(s)){const section=document.createElement("section");section.className="card";const title=document.createElement("h3");title.textContent=cameraTitle(s,p);const info=document.createElement("p");info.className="muted";info.textContent="Kameran esiasento: "+p.id+" · "+(p.presentationName||"suuntaa ei ilmoitettu");const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;canvas.dataset.url=imgUrl(p)||"";canvas.dataset.camera=s.properties?.name||s.id;canvas.dataset.preset=p.id;canvas.dataset.imageTime=p.lastUpdated||p.measuredTime||p.timestamp||"";const result=document.createElement("p");result.className="muted";result.textContent="Kuvaa ladataan…";const link=document.createElement("a");link.textContent="Avaa alkuperäinen kuva";link.href=canvas.dataset.url;link.target="_blank";link.rel="noopener noreferrer";section.append(title,info,canvas,result,link);root.append(section);draw(canvas,result)}}if(!root.children.length)root.textContent="Valitulta alueelta ei löytynyt keruussa olevaa kameraa. Tarkista kameraluettelo Fintrafficista."}
async function detector(){if(!model){if(!window.cocoSsd)throw Error("Tunnistusmallin lataus epäonnistui");model=await cocoSsd.load()}return model}
async function draw(canvas,result){const url=canvas.dataset.url;if(!url){result.textContent="Kuvaosoite puuttuu";return}const ctx=canvas.getContext("2d"),img=new Image();img.crossOrigin="anonymous";img.onload=async()=>{canvas.height=Math.round(canvas.width*img.height/img.width);ctx.drawImage(img,0,0,canvas.width,canvas.height);result.textContent="Kuva ladattu · "+new Date().toLocaleTimeString("fi-FI");if(!$("detect").checked)return;try{result.textContent="Tunnistetaan ajoneuvoja…";const m=await detector();const found=(await m.detect(canvas)).filter(o=>["car","truck","bus","motorcycle"].includes(o.class));ctx.strokeStyle="#70ffac";ctx.lineWidth=3;ctx.font="15px sans-serif";for(const o of found){const [x,y,w,h]=o.bbox;ctx.strokeRect(x,y,w,h);ctx.fillStyle="#70ffac";ctx.fillText(o.class+" "+Math.round(o.score*100)+"%",x,Math.max(16,y-4))}result.textContent="Kuvassa tunnistettuja ajoneuvoja: "+found.length+" (ei liikennevirran mittaus)";
const camera=canvas.dataset.camera,preset=canvas.dataset.preset,imageTime=canvas.dataset.imageTime;
const key=camera+"|"+preset;const sample=document.createElement("canvas");sample.width=32;sample.height=18;const sx=sample.getContext("2d",{willReadFrequently:true});sx.drawImage(img,0,0,32,18);const pixels=sx.getImageData(0,0,32,18).data;let hash=2166136261;for(let i=0;i<pixels.length;i+=4){hash=Math.imul(hash^pixels[i],16777619);hash=Math.imul(hash^pixels[i+1],16777619);hash=Math.imul(hash^pixels[i+2],16777619)}const fingerprint=imageTime||String(hash>>>0);
if(lastSeen.get(key)!==fingerprint){lastSeen.set(key,fingerprint);
const counts={car:0,truck:0,bus:0,motorcycle:0};found.forEach(o=>counts[o.class]++);
const scores=found.map(o=>o.score);
record({havaittu_aika_iso:new Date().toISOString(),kamera:camera,esiasento:preset,kuvan_aikaleima_iso:imageTime,henkiloautot:counts.car,kuorma_autot:counts.truck,bussit:counts.bus,moottoripyorat:counts.motorcycle,yhteensa:found.length,luottamus_keskiarvo:scores.length?(scores.reduce((x,y)=>x+y,0)/scores.length).toFixed(3):"",luottamus_minimi:scores.length?Math.min(...scores).toFixed(3):"",luottamus_maksimi:scores.length?Math.max(...scores).toFixed(3):"",kuva_url:url});
}}catch(e){result.textContent="Tunnistus ei onnistunut: "+e.message}};img.onerror=()=>{result.textContent="Kuvan lataus epäonnistui (verkko/CORS). Avaa alkuperäinen kuva linkistä."};img.src=url+(url.includes("?")?"&":"?")+"t="+Math.floor(Date.now()/600000)}
async function loadCameras(){const j=await api("/weathercam/v1/stations");const features=j.features||[];stations=features.filter(s=>onRoute(s)&&getPresets(s).length).sort(northFirst);render();return stations.length}
function formatTmsSpeeds(values,station){
  const p=station?.properties||{};
  const isVt3=Number(p.roadAddress?.roadNumber)===3 || /^vt3(?:_|\b)/i.test(p.name||"");
  function measurement(name,unit){
    const sensor=values.find(v=>v.name===name);
    const raw=sensor?.value??sensor?.sensorValue;
    const n=typeof raw==="number"?raw:typeof raw==="string"&&raw.trim()!==""?Number(raw):NaN;
    return Number.isFinite(n)&&n>=0?n.toLocaleString("fi-FI",{maximumFractionDigits:1})+" "+unit:"ei mittaustietoa";
  }
  return [1,2].map(direction=>{
    const label=isVt3?(direction===1?"Pohjoiseen":"Etelään"):"Suunta "+direction;
    const speed=measurement("KESKINOPEUS_5MIN_LIUKUVA_SUUNTA"+direction,"km/h");
    const flow=measurement("OHITUKSET_5MIN_LIUKUVA_SUUNTA"+direction,"ajon./h");
    return label+": keskinopeus "+speed+", liikennemäärä "+flow+" (5 min perusteella)";
  }).join(" · ");
}
async function loadTms(){try{const j=await api("/tms/v1/stations");const selected=(j.features||[]).filter(onRoute).sort(northFirst);if(!selected.length){$("tms").textContent="VT3:n LAM-asemia ei löytynyt valitulta tieosuudelta. Mittausdata saatavilla Digitrafficista.";return}const data=await Promise.allSettled(selected.map(s=>api("/tms/v1/stations/"+(s.properties?.id||s.id)+"/data")));$("tms").replaceChildren();selected.forEach((s,i)=>{const line=document.createElement("p");const d=data[i].status==="fulfilled"?data[i].value:null;const values=d?.sensorValues||d?.properties?.sensorValues||[];line.textContent=(s.properties?.name||s.id)+": "+(d?formatTmsSpeeds(values,s):"Mittausdataa ei saatu: "+(data[i].reason?.message||"verkkovirhe"));$("tms").append(line)})}catch(e){$("tms").textContent="LAM-tietoja ei saatu: "+e.message}}
async function refresh(){if(loading)return;loading=true;$("refresh").disabled=true;$("status").textContent="Päivitetään…";try{const n=await loadCameras();$("status").textContent=n+" kamera-asemaa · "+stations.reduce((sum,s)=>sum+displayPresets(s).length,0)+" kuvaa · tarkistettu "+new Date().toLocaleTimeString("fi-FI")}catch(e){$("status").textContent="Kameraluetteloa ei saatu: "+e.message+"; selaimen CORS-rajoitus tai verkkovirhe."}await loadTms();loading=false;$("refresh").disabled=false}
$("download").addEventListener("click",csvDownload);$("clear").addEventListener("click",clearObservations);$("refresh").addEventListener("click",refresh);$("area").addEventListener("change",render);$("detect").addEventListener("change",render);restoreObservations().then(refresh);setInterval(refresh,60000);setInterval(()=>{if($("autoDownload").checked&&observations.length&&document.visibilityState==="visible")csvDownload()},600000);

// PWA: asennuskehotus ja sovelluksen staattisen kuoren offline-välimuisti.
let installPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;$("install").hidden=false});
$("install").addEventListener("click",async()=>{if(!installPrompt)return;const p=installPrompt;installPrompt=null;$("install").hidden=true;await p.prompt()});
window.addEventListener("appinstalled",()=>{$("install").hidden=true;installPrompt=null});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
