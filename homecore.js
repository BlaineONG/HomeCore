// ═══════════════════════════════════════════════════════════════
// HOME CORE — Engine
// ═══════════════════════════════════════════════════════════════
// Reads configuration from HOMECORE_CONFIG (config.js)
// ═══════════════════════════════════════════════════════════════

(function(){
'use strict';

// ─── Validate config loaded ────────────────────────────────
if(typeof HOMECORE_CONFIG==='undefined'){
  document.body.innerHTML=`<div class="setup-msg">
    <h1>CONFIG NOT FOUND</h1>
    <p>Copy <code>config.example.js</code> to <code>config.js</code> and fill in your Home Assistant URL, access token, and entity IDs.</p>
    <p>See the <a href="https://github.com/YOUR_REPO/homecore" style="color:var(--cyan)">README</a> for setup instructions.</p>
  </div>`;
  return;
}

const C=HOMECORE_CONFIG;
const CX=280,CY=280;

// ─── Build entity lookup maps from config ──────────────────
// Flatten security sensors into a lookup: entity_id → {type, where}
const secMap={};
['person','pet','vehicle','other'].forEach(type=>{
  if(C.SECURITY_SENSORS?.[type]){
    Object.entries(C.SECURITY_SENSORS[type]).forEach(([eid,where])=>{
      secMap[eid]={type:type.toUpperCase(),where};
    });
  }
});

// Soil sensor entity list
const soilEntities=C.SOIL_SENSORS.map(s=>s.entity);
// Water zone entity list
const waterEntities=C.WATER_ZONES.map(z=>z.entity);
// Infra entity list
const infraEntities=C.INFRA_MONITORS||[];
// Indoor sensor entity maps
const indoorTempMap={},indoorHumMap={};
(C.INDOOR_SENSORS||[]).forEach((r,i)=>{
  if(r.temp)indoorTempMap[r.temp]=i;
  if(r.humidity)indoorHumMap[r.humidity]=i;
});

// ─── State ─────────────────────────────────────────────────
const S={
  solar:0,batPwr:0,batSOC:0,grid:0,load:0,solT:0,gExp:0,gImp:0,batC:0,
  temp:0,hum:0,wind:0,gust:0,rnRate:0,rnDay:0,uv:0,pm:0,press:1013,
  thnCnt:0,thnDst:0,raining:false,rnProb:0,
  fcHi:0,fcLo:0,fcDsc:'CLEAR',fcSh:'',
  alarms:{},
  soil:new Array(C.SOIL_SENSORS.length).fill(null),
  water:new Array(C.WATER_ZONES.length).fill(0),
  infraSt:{},iUp:0,iN:0,
  ups:'OL',upsB:100,upsL:0,haCPU:0,haRAM:0,haTmp:0,
  indoorTemp:new Array((C.INDOOR_SENSORS||[]).length).fill(0),
  indoorHum:new Array((C.INDOOR_SENSORS||[]).length).fill(0),
  ipm:0,ping:0,down:0,up:0,
  conn:false,lastEvt:null,motionCnt:0,
};
let sH=[];
let sc={energy:0,garden:0,weather:50,security:100,infra:100,water:0,house:80};

// ─── Build indoor room HTML ────────────────────────────────
const houseDiv=document.getElementById('houseRooms');
if(houseDiv&&C.INDOOR_SENSORS){
  C.INDOOR_SENSORS.forEach((r,i)=>{
    houseDiv.innerHTML+=`<div class="ws">${r.name.toUpperCase()} <span class="v" id="iT${i}">--</span>°C · <span class="v" id="iH${i}">--%</span></div>`;
  });
  if(C.INDOOR_PM25)houseDiv.innerHTML+=`<div class="ws">PM2.5 <span class="v" id="vIPM">--</span></div>`;
}

// ─── Scores ────────────────────────────────────────────────
function calcSc(){
  const sf=Math.min(S.solar/C.SOLAR_MAX_W,1);
  const net=S.solar-S.load;
  sc.energy=Math.round(sf*70+(net>0?30:Math.max(0,30+net/Math.max(S.load,1)*30)));

  const act=S.soil.filter(v=>v!==null&&v>0);
  sc.garden=act.length>0?Math.round(Math.max(0,Math.min(100,100-Math.abs(act.reduce((a,b)=>a+b,0)/act.length-55)*2.5))):0;

  let ws=100;
  if(S.wind>40)ws-=30;else if(S.wind>20)ws-=10;
  if(S.rnRate>5)ws-=30;else if(S.rnRate>.5)ws-=15;
  if(S.uv>10)ws-=20;else if(S.uv>7)ws-=10;
  if(S.pm>50)ws-=20;else if(S.pm>25)ws-=10;
  if(S.temp>38)ws-=15;else if(S.temp<5)ws-=15;
  if(S.thnCnt>0&&S.thnDst<10)ws-=20;
  sc.weather=Math.max(0,Math.min(100,ws));

  let ss=100;
  const anyArmed=Object.values(S.alarms).some(v=>v!=='disarmed');
  if(anyArmed)ss=70;
  if(S.motionCnt>0&&anyArmed)ss=40;
  if(S.motionCnt>3)ss=20;
  sc.security=ss;

  const vs=Object.values(S.infraSt);S.iN=vs.length;
  S.iUp=vs.filter(v=>v==='up'||v==='on'||v==='Online').length;
  sc.infra=S.iN>0?Math.round(S.iUp/S.iN*100):100;

  sc.water=Math.min(100,Math.round(S.water.reduce((a,b)=>a+b,0)/(C.WATER_DAILY_MAX_L||200)*100));

  const temps=S.indoorTemp.filter(v=>v>0);
  let hh=100;
  if(temps.length>0){const at=temps.reduce((a,b)=>a+b,0)/temps.length;if(at>30)hh-=25;else if(at>26)hh-=10;if(at<18)hh-=20;}
  if(S.ipm>50)hh-=30;else if(S.ipm>25)hh-=15;
  sc.house=Math.max(0,Math.min(100,hh));
}

function rainLikely(){
  let prob=0;
  if(S.press<1005)prob+=30;else if(S.press<1010)prob+=15;
  if(S.hum>85)prob+=25;else if(S.hum>70)prob+=10;
  if(S.rnRate>0)prob+=20;if(S.raining)prob+=15;if(S.thnCnt>0)prob+=10;
  return Math.min(100,Math.round((prob+S.rnProb)/2));
}

// ─── SVG tick generation ───────────────────────────────────
function gT(id,n,r1,r2,c,oM,oN,ev){
  const g=document.getElementById(id);if(!g)return;
  for(let i=0;i<n;i++){const a=(i*360/n)*Math.PI/180,m=i%ev===0;
    const l=document.createElementNS('http://www.w3.org/2000/svg','line');
    l.setAttribute('x1',CX+(m?r1-4:r1)*Math.cos(a));l.setAttribute('y1',CY+(m?r1-4:r1)*Math.sin(a));
    l.setAttribute('x2',CX+r2*Math.cos(a));l.setAttribute('y2',CY+r2*Math.sin(a));
    l.setAttribute('stroke',c);l.setAttribute('stroke-opacity',m?oM:oN);l.setAttribute('stroke-width',m?'1.5':'.5');
    g.appendChild(l);
  }
}

// ─── Clock ─────────────────────────────────────────────────
function clk(){
  const n=new Date(),t=[n.getHours(),n.getMinutes(),n.getSeconds()].map(v=>String(v).padStart(2,'0'));
  document.getElementById('st').textContent=t.join(':');
  document.getElementById('rT').textContent=t[0]+':'+t[1];
  const M='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
  const D='SUN MON TUE WED THU FRI SAT'.split(' ');
  document.getElementById('rD').textContent=`${D[n.getDay()]} · ${n.getDate()} ${M[n.getMonth()]} ${n.getFullYear()}`;
}

// ─── Graph ─────────────────────────────────────────────────
function dG(){
  const cv=document.getElementById('gC'),cx=cv.getContext('2d'),d=devicePixelRatio||1,r=cv.getBoundingClientRect();
  cv.width=r.width*d;cv.height=r.height*d;cx.scale(d,d);
  const w=r.width,h=r.height;cx.clearRect(0,0,w,h);
  if(sH.length<2)return;
  const mx=Math.max(...sH,1000),st=w/(sH.length-1);
  cx.beginPath();cx.moveTo(0,h);sH.forEach((v,i)=>cx.lineTo(i*st,h-(v/mx)*(h-4)));
  cx.lineTo((sH.length-1)*st,h);cx.closePath();
  const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,229,255,.12)');g.addColorStop(1,'rgba(0,229,255,.01)');
  cx.fillStyle=g;cx.fill();
  cx.beginPath();sH.forEach((v,i)=>{const x=i*st,y=h-(v/mx)*(h-4);i===0?cx.moveTo(x,y):cx.lineTo(x,y)});
  cx.strokeStyle='#00e5ff';cx.lineWidth=1.5;cx.shadowColor='rgba(0,229,255,.5)';cx.shadowBlur=5;cx.stroke();cx.shadowBlur=0;
  const lx=(sH.length-1)*st,ly=h-(sH[sH.length-1]/mx)*(h-4);
  cx.beginPath();cx.arc(lx,ly,3,0,Math.PI*2);cx.fillStyle='#00e5ff';cx.fill();
}

// ─── Arc helper ────────────────────────────────────────────
function sA(id,r,s,mx=270){const c=2*Math.PI*r,a=(s/100)*c*(mx/360);document.getElementById(id)?.setAttribute('stroke-dasharray',`${a} ${c}`);}

// ─── Ring update ───────────────────────────────────────────
function uR(){
  calcSc();
  sA('aEn',260,sc.energy);sA('aGd',247,sc.garden);sA('aWx',234,sc.weather);
  sA('aSc',221,sc.security);sA('aIn',208,sc.infra);sA('aWt',195,sc.water,180);sA('aHh',182,sc.house);
  const aSc=document.getElementById('aSc');if(aSc)aSc.setAttribute('stroke',sc.security>70?'#ffab00':sc.security>30?'#ff9100':'#ff1744');
  const aGd=document.getElementById('aGd');if(aGd)aGd.setAttribute('stroke',sc.garden>50?'#00e676':sc.garden>25?'#ffab00':'#ff1744');
  const aIn=document.getElementById('aIn');if(aIn)aIn.setAttribute('stroke',sc.infra>80?'#b388ff':sc.infra>50?'#ffab00':'#ff1744');
  const aHh=document.getElementById('aHh');if(aHh)aHh.setAttribute('stroke',sc.house>60?'#ff80ab':sc.house>30?'#ffab00':'#ff1744');
  const sf=Math.min(S.solar/C.SOLAR_MAX_W,1),co=document.getElementById('cg');
  if(co){co.style.setProperty('--ps',sf>.5?'4s':sf>.1?'2.5s':'1.5s');co.style.setProperty('--cx',String(.2+sf*.5));}
}

// ─── UI update ─────────────────────────────────────────────
function uUI(){
  const $=id=>document.getElementById(id);
  $('vSol').textContent=Math.round(S.solar);
  $('vSolT').textContent=S.solT.toFixed(1);
  const ld=Math.round(S.load);$('vLoad').textContent=ld;
  const wL=$('wLoad');
  if(ld>=C.LOAD_ALERT_W){wL.className='w crit';$('loadSub').textContent='HIGH USAGE';}
  else{wL.className='w';$('loadSub').textContent=`${(S.load/1000).toFixed(1)} kW`;}

  const soc=Math.round(S.batSOC);$('vBat').textContent=soc;
  const bb=$('batB');bb.style.width=soc+'%';
  bb.className='bf'+(soc<20?' crit':soc<40?' warn':'');
  $('wBat').className='w'+(soc<20?' crit':soc<40?' warn':'');
  $('batS').textContent=S.batPwr>50?`DISCHARGING ${Math.round(S.batPwr)}W`:S.batPwr<-50?`CHARGING ${Math.round(Math.abs(S.batPwr))}W`:'IDLE';

  // GRID — Sign convention varies by inverter brand!
  // Sungrow: positive = export, negative = import
  // SolarEdge/Fronius: may be opposite — check your sensor
  // If your grid label shows backwards, swap the > and < below
  const gv=Math.round(S.grid);$('vGrd').textContent=Math.abs(gv);
  const wG=$('wGrd'),gL=wG.querySelector('.wl');
  if(gv>50){gL.textContent='GRID EXPORT';wG.className='w';}
  else if(gv<-50){gL.textContent='GRID IMPORT';wG.className='w warn';}
  else{gL.textContent='GRID';wG.className='w';}
  $('vGI').textContent=S.gImp.toFixed(1);$('vGE').textContent=S.gExp.toFixed(1);

  const net=Math.round(S.solar-S.load),ne=$('nP');
  ne.textContent=(net>=0?'+':'')+net;ne.className='nv'+(net<0?' imp':'');

  // Garden
  const act=S.soil.filter(v=>v!==null&&v>0);
  const avg=act.length>0?Math.round(act.reduce((a,b)=>a+b,0)/act.length):0;
  $('vGdn').textContent=avg;
  const dry=S.soil.map((v,i)=>v!==null&&v>0&&v<25?C.SOIL_SENSORS[i].name:null).filter(Boolean);
  $('gdnS').textContent=dry.length>0?`${dry.length} DRY: ${dry.slice(0,2).join(', ')}${dry.length>2?' +more':''}`:`${act.length} sensors · avg moisture`;
  $('gdnB').style.width=avg+'%';
  $('gdnB').className='bf'+(avg<15?' crit':avg<25?' warn':'');
  $('wGdn').className='w'+(avg<15?' crit':avg<25?' warn':'');

  // Water
  const tw=Math.round(S.water.reduce((a,b)=>a+b,0));
  $('vWtr').textContent=tw;$('wtrS').textContent=`${S.water.filter(v=>v>0).length} zones used today`;

  // Weather
  $('vTmp').textContent=Math.round(S.temp);$('vHum').textContent=Math.round(S.hum)+'%';
  $('vWnd').textContent=Math.round(S.wind);$('vUV').textContent=S.uv.toFixed(1);$('vPM').textContent=Math.round(S.pm);
  $('vDsc').textContent=(S.fcDsc||'CLEAR').replace(/_/g,' ');
  const rP=rainLikely();$('vRnP').textContent=rP;
  $('vRnS').textContent=S.raining?'RAINING':'DRY';$('vRnT').textContent=S.rnDay.toFixed(1);
  $('vThn').textContent=S.thnCnt;$('vThnD').textContent=S.thnDst>0?Math.round(S.thnDst):'--';
  $('rnB').style.width=rP+'%';$('wRn').className='w'+(rP>70||S.raining?' warn':'');
  $('vHi').textContent=S.fcHi;$('vLo').textContent=S.fcLo;$('vFc').textContent=S.fcSh;

  // Security
  const anyArmed=Object.values(S.alarms).some(v=>v!=='disarmed');
  const armedPanels=Object.entries(S.alarms).filter(([k,v])=>v!=='disarmed');
  let aT='DISARMED';
  if(armedPanels.length===C.ALARM_PANELS.length&&armedPanels.length>0)aT='ALL ARMED';
  else if(armedPanels.length>0)aT=armedPanels.length+' ARMED';
  $('vAlm').textContent=aT;$('wSec').className='w'+(anyArmed?' warn':'');
  if(S.lastEvt){const ago=Math.round((Date.now()-S.lastEvt.time)/60000);
    $('vEvt').textContent=`${S.lastEvt.type} · ${S.lastEvt.where} · ${ago<1?'just now':ago+'m ago'}`;}
  else $('vEvt').textContent='NO EVENTS';
  $('rM').textContent=anyArmed?'ARMED':'HOME';$('rM').className='rm'+(anyArmed?' armed':'');

  // Infra
  const dn=Object.entries(S.infraSt).filter(([k,v])=>v!=='up'&&v!=='on'&&v!=='Online');
  $('vInf').textContent=dn.length===0?'ALL OK':`${dn.length} DOWN`;
  $('wInf').className='w'+(dn.length>0?' crit':'');
  $('vInfD').textContent=`${S.iUp}/${S.iN} up · UPS ${S.ups} ${Math.round(S.upsB)}%`;

  // Indoor sensors
  (C.INDOOR_SENSORS||[]).forEach((r,i)=>{
    const tEl=$(`iT${i}`),hEl=$(`iH${i}`);
    if(tEl)tEl.textContent=S.indoorTemp[i]?Math.round(S.indoorTemp[i]):'--';
    if(hEl)hEl.textContent=S.indoorHum[i]?Math.round(S.indoorHum[i])+'%':'--';
  });
  const ipmEl=$('vIPM');if(ipmEl)ipmEl.textContent=Math.round(S.ipm);

  // Internet
  $('vPng').textContent=S.ping?Math.round(S.ping):'--';
  $('vDwn').textContent=S.down?Math.round(S.down):'--';
  $('vUp').textContent=S.up?Math.round(S.up):'--';

  // Bottom alerts
  $('aE').textContent=S.gExp.toFixed(1)+' kWh';$('aB').textContent=S.batC.toFixed(1)+' kWh';
  $('aW').textContent=tw+' L';$('aG').textContent=avg+'% avg';
  $('cd').className='cd'+(S.conn?'':' off');
  uR();dG();
}

// ─── Tooltip ───────────────────────────────────────────────
const TD={
  energy:()=>({t:'ENERGY',c:'#00e5ff',s:sc.energy,r:[
    ['Solar',Math.round(S.solar)+' W'],['House Load',Math.round(S.load)+' W'+(S.load>=C.LOAD_ALERT_W?' !!':'')],
    ['Battery',Math.round(S.batSOC)+'% · '+(S.batPwr>50?'Disch':S.batPwr<-50?'Chg':'Idle')],
    ['Grid',Math.abs(Math.round(S.grid))+' W '+(S.grid>50?'exp':S.grid<-50?'imp':'~0')],
    ['Net',(S.solar-S.load>=0?'+':'')+Math.round(S.solar-S.load)+' W'],['Today',S.solT.toFixed(1)+' kWh']]}),
  garden:()=>{
    const r=S.soil.map((v,i)=>v!==null&&v>0?[C.SOIL_SENSORS[i].name+(C.SOIL_SENSORS[i].indoor?' (in)':''),Math.round(v)+'%'+(v<25?' LOW':'')]:null).filter(Boolean);
    if(!r.length)r.push(['No sensors','--']);
    return{t:'GARDEN',c:'#00e676',s:sc.garden,r};},
  weather:()=>({t:'WEATHER',c:'#448aff',s:sc.weather,r:[
    ['Temp',Math.round(S.temp)+'°C'],['Humidity',Math.round(S.hum)+'%'],
    ['Wind',Math.round(S.wind)+' (gust '+Math.round(S.gust)+') km/h'],
    ['UV',S.uv.toFixed(1)],['PM2.5',Math.round(S.pm)],['Pressure',Math.round(S.press)+' hPa'],
    ['Rain',S.raining?'RAINING':'Dry'],['Today',S.rnDay.toFixed(1)+' mm'],
    ['Thunder',S.thnCnt+' · '+Math.round(S.thnDst)+' km'],
    ['Rain Likely',rainLikely()+'%']]}),
  security:()=>{
    const r=C.ALARM_PANELS.map(p=>{const v=S.alarms[p]||'disarmed';const n=p.split('.').pop().replace(/_/g,' ');
      return[n,v==='disarmed'?'Disarmed':v.replace(/_/g,' ').toUpperCase()];});
    if(S.lastEvt){const ago=Math.round((Date.now()-S.lastEvt.time)/60000);
      r.push(['Last',`${S.lastEvt.type} · ${S.lastEvt.where}`]);r.push(['When',ago<1?'Just now':ago+'m ago']);}
    return{t:'SECURITY',c:'#ffab00',s:sc.security,r};},
  infra:()=>{
    const dn=Object.entries(S.infraSt).filter(([k,v])=>v!=='up'&&v!=='on'&&v!=='Online');
    const r=[['Devices',`${S.iUp}/${S.iN} up`]];
    if(C.UPS)r.push(['UPS',S.ups+' · '+Math.round(S.upsB)+'% · '+Math.round(S.upsL)+'% load']);
    if(C.HA_SYSTEM)r.push(['HA',Math.round(S.haCPU)+'% CPU · '+Math.round(S.haRAM)+'% RAM · '+Math.round(S.haTmp)+'°C']);
    if(dn.length)r.push(['DOWN',dn.map(([k])=>k.split('.').pop().replace('_status','').replace(/_/g,' ')).join(', ')]);
    return{t:'INFRASTRUCTURE',c:'#b388ff',s:sc.infra,r};},
  water:()=>{
    const r=[['Total Today',Math.round(S.water.reduce((a,b)=>a+b,0))+' L']];
    C.WATER_ZONES.forEach((z,i)=>r.push([z.name,Math.round(S.water[i])+' L']));
    return{t:'IRRIGATION',c:'#00bcd4',s:sc.water,r};},
  house:()=>{
    const r=(C.INDOOR_SENSORS||[]).map((rm,i)=>[rm.name,`${S.indoorTemp[i]?Math.round(S.indoorTemp[i]):'--'}°C · ${S.indoorHum[i]?Math.round(S.indoorHum[i]):'--'}%`]);
    if(C.INDOOR_PM25)r.push(['PM2.5',Math.round(S.ipm)+(S.ipm>25?' HIGH':'')]);
    if(C.INTERNET)r.push(['Internet',`${Math.round(S.ping||0)}ms · ${Math.round(S.down||0)}↓ ${Math.round(S.up||0)}↑`]);
    return{t:'HOUSE HEALTH',c:'#ff80ab',s:sc.house,r};},
};

function showTT(d,x,y){
  const tt=document.getElementById('tt'),da=TD[d]();
  document.getElementById('ttH').textContent=da.t;document.getElementById('ttH').style.color=da.c;
  let h=`<div class="ts" style="color:${da.c}">${da.s}<span style="font-size:10px;opacity:.6">%</span></div>`;
  da.r.forEach(([k,v])=>{const isA=typeof v==='string'&&(v.includes('LOW')||v.includes('DOWN')||v.includes('HIGH')||v.includes('!!'));
    h+=`<div class="tr${isA?' alert':''}"><span>${k}</span><span class="tv2">${v}</span></div>`;});
  document.getElementById('ttB').innerHTML=h;
  let l=x+14,t=y-18;if(l+310>innerWidth)l=x-310-14;if(t+200>innerHeight)t=innerHeight-200-14;if(t<14)t=14;
  tt.style.left=l+'px';tt.style.top=t+'px';tt.style.borderColor=da.c;
  tt.style.boxShadow=`0 0 16px ${da.c}44,inset 0 0 24px ${da.c}08`;tt.classList.add('show');
}
function hideTT(){document.getElementById('tt').classList.remove('show');}
document.querySelectorAll('.rh').forEach(el=>{
  el.addEventListener('mouseenter',e=>showTT(el.dataset.d,e.clientX,e.clientY));
  el.addEventListener('mousemove',e=>showTT(el.dataset.d,e.clientX,e.clientY));
  el.addEventListener('mouseleave',hideTT);
  el.addEventListener('touchstart',e=>{e.preventDefault();const t=e.touches[0];showTT(el.dataset.d,t.clientX,t.clientY);},{passive:false});
});
document.addEventListener('touchstart',e=>{if(!e.target.closest('.rh'))hideTT();});

// ─── HA WebSocket ──────────────────────────────────────────
let ws=null,mid=1;
function connectHA(){
  if(!C.USE_LIVE_DATA)return;
  ws=new WebSocket(C.HA_URL.replace('http','ws')+'/api/websocket');
  ws.onopen=()=>console.log('[HomeCore] WebSocket connected');
  ws.onmessage=ev=>{
    const m=JSON.parse(ev.data);
    if(m.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:C.HA_TOKEN}));
    if(m.type==='auth_ok'){
      S.conn=true;console.log('[HomeCore] Authenticated');
      ws.send(JSON.stringify({id:mid++,type:'subscribe_events',event_type:'state_changed'}));
      ws.send(JSON.stringify({id:mid++,type:'get_states'}));
      if(C.FORECAST?.weather_entity){
        ws.send(JSON.stringify({id:mid++,type:'weather/subscribe_forecast',entity_id:C.FORECAST.weather_entity,forecast_type:'daily'}));
      }
    }
    if(m.type==='auth_invalid'){console.error('[HomeCore] Auth failed — check your HA_TOKEN');S.conn=false;}
    if(m.type==='result'&&m.result&&Array.isArray(m.result)){m.result.forEach(proc);uUI();}
    if(m.type==='event'&&m.event?.type==='weather_forecast'){
      const fc=m.event.forecast;
      if(fc?.length>0&&fc[0].precipitation_probability!=null)S.rnProb=Math.round(fc[0].precipitation_probability);
      uUI();
    }
    if(m.type==='result'&&m.result?.forecast){
      const fc=m.result.forecast;
      if(fc.length>0&&fc[0].precipitation_probability!=null)S.rnProb=Math.round(fc[0].precipitation_probability);
    }
    if(m.type==='event'&&m.event?.event_type==='state_changed'){
      const ns=m.event.data.new_state;if(ns){proc(ns);uUI();}
    }
  };
  ws.onclose=()=>{S.conn=false;uUI();console.log('[HomeCore] Disconnected, retrying in 5s');setTimeout(connectHA,5000);};
  ws.onerror=e=>{console.error('[HomeCore] WebSocket error',e);S.conn=false;};
}

function proc(e){
  const id=e.entity_id,v=parseFloat(e.state)||0,raw=e.state;
  const en=C.ENERGY||{},wx=C.WEATHER||{},fc=C.FORECAST||{},ups=C.UPS||{},ha=C.HA_SYSTEM||{},net=C.INTERNET||{};

  // Energy
  if(id===en.solar_power){S.solar=v;sH.push(v);if(sH.length>48)sH.shift();}
  if(id===en.battery_power)S.batPwr=v;
  if(id===en.battery_soc)S.batSOC=v;
  if(id===en.grid_power)S.grid=v;
  if(id===en.house_load)S.load=v;
  if(id===en.solar_today)S.solT=v;
  if(id===en.grid_export_today)S.gExp=v;
  if(id===en.grid_import_today)S.gImp=v;
  if(id===en.battery_charge_today)S.batC=v;

  // Weather
  if(id===wx.outdoor_temp)S.temp=v;
  if(id===wx.outdoor_humidity)S.hum=v;
  if(id===wx.wind_speed)S.wind=v;
  if(id===wx.wind_gust)S.gust=v;
  if(id===wx.rain_rate)S.rnRate=v;
  if(id===wx.rain_today)S.rnDay=v;
  if(id===wx.uv_index)S.uv=v;
  if(id===wx.pm25)S.pm=v;
  if(id===wx.pressure)S.press=v;
  if(id===wx.thunder_count)S.thnCnt=v;
  if(id===wx.thunder_distance)S.thnDst=v;
  if(id===wx.rain_status)S.raining=raw==='on';

  // Forecast
  if(id===fc.high_today)S.fcHi=Math.round(v);
  if(id===fc.low_today)S.fcLo=Math.round(v);
  if(id===fc.description)S.fcDsc=(raw||'clear').toUpperCase();
  if(id===fc.short_text)S.fcSh=raw||'';

  // Alarms
  if(C.ALARM_PANELS?.includes(id))S.alarms[id]=raw||'disarmed';

  // Soil
  const si=soilEntities.indexOf(id);if(si!==-1)S.soil[si]=v;

  // Water
  const wi=waterEntities.indexOf(id);if(wi!==-1)S.water[wi]=v;

  // Infra
  if(infraEntities.includes(id))S.infraSt[id]=raw;

  // UPS
  if(id===ups.status)S.ups=raw;
  if(id===ups.battery)S.upsB=v;
  if(id===ups.load)S.upsL=v;

  // HA System
  if(id===ha.cpu)S.haCPU=v;
  if(id===ha.ram)S.haRAM=v;
  if(id===ha.temperature)S.haTmp=v;

  // Indoor sensors
  if(id in indoorTempMap)S.indoorTemp[indoorTempMap[id]]=v;
  if(id in indoorHumMap)S.indoorHum[indoorHumMap[id]]=v;
  if(id===C.INDOOR_PM25)S.ipm=v;

  // Internet
  if(id===net.ping)S.ping=v;
  if(id===net.download)S.down=v;
  if(id===net.upload)S.up=v;

  // Security events
  if(id in secMap&&raw==='on'){
    const s=secMap[id];
    S.lastEvt={type:s.type,where:s.where,time:Date.now()};
    S.motionCnt++;
  }
  if(id in secMap&&raw==='off')S.motionCnt=Math.max(0,S.motionCnt-1);
}

// ─── Demo/dummy data ──────────────────────────────────────
function demo(){
  const h=new Date().getHours();
  S.solar=Math.max(0,Math.sin((h-6)/12*Math.PI)*7500+(Math.random()-.5)*800);
  S.batSOC=30+Math.random()*60;S.batPwr=(Math.random()>.5?1:-1)*Math.random()*2000;
  S.grid=(Math.random()-.4)*3000;S.load=1500+Math.random()*3000;
  S.solT=8+Math.random()*20;S.gExp=2+Math.random()*10;S.gImp=1+Math.random()*5;S.batC=3+Math.random()*8;
  S.temp=18+Math.random()*14;S.hum=40+Math.random()*40;S.wind=5+Math.random()*25;S.gust=S.wind+Math.random()*15;
  S.rnRate=Math.random()*3;S.rnDay=Math.random()*10;S.uv=Math.random()*12;S.pm=Math.random()*40;
  S.press=1000+Math.random()*30;S.thnCnt=Math.floor(Math.random()*5);S.thnDst=Math.random()*30;
  S.raining=Math.random()>.7;S.rnProb=Math.floor(Math.random()*100);
  S.fcHi=28+Math.floor(Math.random()*8);S.fcLo=12+Math.floor(Math.random()*6);
  S.fcDsc=['CLEAR','PARTLY_CLOUDY','CLOUDY','RAIN','SHOWER','STORM'][Math.floor(Math.random()*6)];
  S.fcSh='Possible showers';
  C.ALARM_PANELS.forEach(p=>S.alarms[p]=Math.random()>.7?'armed_away':'disarmed');
  C.SOIL_SENSORS.forEach((_,i)=>S.soil[i]=Math.random()>.2?15+Math.random()*65:null);
  C.WATER_ZONES.forEach((_,i)=>S.water[i]=Math.random()*30);
  infraEntities.forEach(e=>S.infraSt[e]=Math.random()>.92?'down':'up');
  S.ups='OL';S.upsB=90+Math.random()*10;S.upsL=10+Math.random()*30;
  S.haCPU=10+Math.random()*40;S.haRAM=30+Math.random()*30;S.haTmp=40+Math.random()*15;
  (C.INDOOR_SENSORS||[]).forEach((_,i)=>{S.indoorTemp[i]=19+Math.random()*8;S.indoorHum[i]=35+Math.random()*30;});
  S.ipm=5+Math.random()*30;S.ping=5+Math.random()*30;S.down=50+Math.random()*50;S.up=15+Math.random()*25;
  S.motionCnt=Math.floor(Math.random()*3);S.conn=true;
  if(Math.random()>.5)S.lastEvt={type:['PERSON','PET','VEHICLE'][Math.floor(Math.random()*3)],where:['Driveway','Front Yard','Patio','Doorbell'][Math.floor(Math.random()*4)],time:Date.now()-Math.random()*600000};
  sH.push(S.solar);if(sH.length>48)sH.shift();uUI();
}

// ─── Init ──────────────────────────────────────────────────
gT('tO',90,269,276,'#00e5ff','.35','.1',9);
gT('tM',48,160,168,'#00e5ff','.25','.1',6);
gT('tI',60,146,152,'#00e5ff','.3','.08',5);
clk();setInterval(clk,1000);
for(let i=0;i<24;i++)sH.push(Math.max(0,Math.sin((i-6)/12*Math.PI)*7000+(Math.random()-.5)*500));

if(C.USE_LIVE_DATA){connectHA();}
else{demo();setInterval(demo,3000);}
addEventListener('resize',dG);

})();
