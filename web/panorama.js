function panoramaPage(targetID){
 const reg=DB.registration,{width:w,height:h}=reg,c=DB.copper.whole
 const get=(n)=>reg.frames.find(f=>f.id===n).H
 const proj=(m,x,y)=>{
   const den=m[6]*x+m[7]*y+m[8]
   return [(m[0]*x+m[1]*y+m[2])/den,(m[3]*x+m[4]*y+m[5])/den]
 }
 const coords=DB.back.map(a=>{
   const h=get(a.photo),[x,y]=proj(h,a.x,a.y)
   const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>proj(h,a.x+i*a.w/2,a.y+j*a.d/2).map(v=>v.toFixed(1)).join(',')).join(' ')
   return {...a,points,x,y}
 })
 const joins=DB.joins.slice().sort((a,b)=>Number(b.risk)-Number(a.risk))
 const labels={raster:'Фотопанорама',cu:'Медь по фото',pads:'Пайка',parts:'Элементы',names:'Позиции',joins:'Стыки',conflict:'Спорные зоны'}
 const flags={raster:true,cu:false,pads:false,parts:true,names:false,joins:false,conflict:false}
 const tag=(s,k,e='')=>`<label class="layer"><input type="checkbox" data-layer="${k}" ${flags[k]?'checked':''}>${s}<span>${e}</span></label>`
 article.innerHTML=`<div class="survey"><div class="benchHead"><div><div class="micro">ОБОРОТ · ${reg.frames.length} КАДРА · ${w} × ${h} PX</div><h1>Панорама платы</h1></div>
 <div class="presets"><button data-layer-set="original">Фото</button><button data-layer-set="copper">Медь и детали</button><button data-layer-set="joints">Проверка стыков</button><a href="web/panorama.jpg" download="PB4-DYI-back.jpg">↓ JPG</a></div></div>
 <div class="surveyGrid"><div id="mapPort"><div id="mosaic" style="width:${w}px;height:${h}px">
 <img id="layer-raster" src="web/panorama.jpg" draggable="false" width="${w}" height="${h}" alt="Панорама обратной стороны платы">
 <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
 <path d="${c.cu.join('')}" id="layer-cu" fill="#ffaf43" fill-rule="evenodd" stroke="#ffa450" stroke-width="1.2"/>
 <path d="${c.pads}" id="layer-pads" fill="#68dcff" fill-rule="evenodd" opacity=".7"/>
 <path d="${c.uncertain}" id="layer-conflict" fill="#fa4e76" fill-rule="evenodd" opacity=".85"/>
 <g id="layer-parts">${coords.map(p=>`<polygon points="${p.points}" data-mark="${p.id}"><title>${p.id} · ${esc(p.name)}</title></polygon>`).join('')}</g>
 <g id="layer-names">${coords.map(p=>`<text x="${p.x}" y="${p.y-9}" text-anchor="middle">${p.id}</text>`).join('')}</g>
 <g id="layer-joins">${joins.map((r,i)=>`<path data-seam="${i}" d="${r.path}" fill="none" stroke="${r.risk?'#ff5b55':'#6cddff'}" stroke-width="2.4" vector-effect="non-scaling-stroke"><title>${r.a} / ${r.b}</title></path>`).join('')}</g>
 <g id="crosshair"></g></svg></div>
 <div class="zoom"><button id="panPlus" aria-label="Увеличить обзор">+</button><button id="panMinus" aria-label="Уменьшить обзор">−</button><button id="panFit" title="Вписать">⛶</button></div>
 <div class="panStatus"><span id="magnify"></span> · Недостающая область справа внизу не восстановлена</div></div>
 <aside class="panTools"><h2>Слои</h2><div class="layerList">${Object.entries(labels).map(([k,s])=>tag(s,k,k==='parts'?coords.length:k==='joins'?joins.length:'')).join('')}</div>
 <label class="layer">Прозрачность меди<input type="range" min="0" max="100" value="42" id="opacity"></label>
 <div class="block"><div class="kicker">Найти деталь</div><select id="locate">${options(Object.fromEntries(coords.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(a=>[a.id,a.id+' · '+a.mark.slice(0,24)])))}</select></div><div id="found"></div>
 <div class="block"><h3>Контроль стыков</h3><p class="text">Вдоль границ проверены ${joins.reduce((n,r)=>n+r.attempts,0)} участков. Для ${joins.filter(r=>r.risk).length} пар нужна сверка.</p><select id="pickSeam"><option value="">Выбрать шов…</option>${options(joins.map(r=>(r.risk?'Сверить':'Обзор')+' · '+r.a+' ↔ '+r.b+' · '+(r.p95??'н/д')+' px'))}</select><div id="seamInfo"></div></div></aside></div>
 <details class="benchBox"><summary>Как читать слои и оценку точности</summary><p>Масштаб 100 % показывает пиксель панорамы на пиксель CSS. Общая система по фото 21. Из 23 проекций 19 дали пиксели итоговой мозаики, остальные уточняют расположение и маркировку. Контуры корпусов и позиционные номера перенесены по своим опорным кадрам. Щёлкните по контуру, чтобы выбрать деталь.</p>
 <p>Слой меди — оптическое выделение, включая возможные ложные границы маски и бликов. Совпадение рисунка не доказывает электрический контакт. Пустоты не интерполированы. Малые смещения вероятны над плоскостью припоя.</p>
 <p>Голубые и красные линии показывают фактические стыки, отдельно от 69 пар сопоставленных снимков. Сравнение локальных окон 31 × 31 в пределах ±6 px по каждому направлению. Порог нормированной корреляции 0,75. p95 — 95-й процентиль модуля сдвига среди сопоставленных окон. Красный означает p95 более 3 px, меньше трёх надёжных совпадений или меньше половины успешных проб. Это повод пересмотреть участок, не доказательство обрыва.</p></details></div>`
 const host=$('#mapPort'),mosaic=$('#mosaic'),fingers=new Map()
 let z=1,x=0,y=0,didMove=false
 const sync=()=>{
   for(const k in flags){
    $('#layer-'+k).style.display=flags[k]?'':'none'
    $('[data-layer="'+k+'"]').checked=flags[k]
   }
   $('#layer-cu').style.opacity=1-$('#opacity').value/100
 }
 const draw=()=>{
   mosaic.style.transform=`translate(${x}px,${y}px) scale(${z})`
   $('#magnify').textContent=Math.round(z*100)+' %'
 }
 const center=(a,b,s)=>{z=s;x=host.clientWidth/2-z*a;y=host.clientHeight/2-z*b;draw()}
 const fitAll=()=>center(w/2,h/2,Math.min((host.clientWidth-10)/w,(host.clientHeight-20)/h))
 const zoom=(factor,u=host.clientWidth/2,v=host.clientHeight/2)=>{
   const next=Math.min(6,Math.max(.055,z*factor));x=u-(u-x)*next/z;y=v-(v-y)*next/z;z=next;draw()
 }
 function pick(id,go=true){
   const p=coords.find(t=>t.id===id);if(!p)return
   $('#locate').value=id
   $('#crosshair').innerHTML=`<circle cx="${p.x}" cy="${p.y}" r="${Math.max(18,Math.min(90,p.w*.43))}" stroke="#ffe473" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>`
   $('#found').innerHTML=`<h3>${esc(p.name)}</h3><p class="text">${esc(p.spec)}</p><div class="tools">${button(p.id)}<a href="photos/${p.photo}.jpg" target="_blank">Кадр ${p.photo} ↗</a></div>`
   if(go)center(p.x,p.y,Math.min(2,host.clientWidth/Math.max(270,p.w*2.4)))
 }
 function seam(n){
   if(n==='')return
   const r=joins[+n];flags.joins=true;sync();$('#pickSeam').value=n
   $('#seamInfo').innerHTML=`<p class="${r.risk?'warn':'read'}">${r.valid} / ${r.attempts} совпадений · p95 ${r.p95??'н/д'} px</p><p class="text">Центр на максимальном измеренном сдвиге или на доступном участке. Кружки показывают пробы.</p><div class="tools">${[r.a,r.b].map(k=>`<a target="_blank" href="photos/${k}.jpg">Кадр ${k} ↗</a>`).join('')}</div>`
   $('#crosshair').innerHTML=r.checks.map(([u,v,r,dx,dy])=>`<circle cx="${u}" cy="${v}" r="2.5" fill="${r<.75?'#919bab':Math.hypot(dx,dy)>3?'#fc4d74':'#60ffad'}"/>`).join('')
   center(r.x,r.y,1.75)
 }
 $('#pickSeam').onchange=e=>seam(e.target.value)
 $('#locate').onchange=e=>pick(e.target.value)
 $('#panFit').onclick=fitAll;$('#panPlus').onclick=()=>zoom(1.35);$('#panMinus').onclick=()=>zoom(.74)
 $('#opacity').oninput=()=>{flags.cu=true;sync()}
 all('[data-layer]').forEach(el=>el.onchange=()=>{flags[el.dataset.layer]=el.checked;sync()})
 all('[data-layer-set]').forEach(el=>el.onclick=()=>{
    const set=el.dataset.layerSet
    for(const k in flags)flags[k]=k==='raster'||(set==='copper'&&['cu','parts'].includes(k))||(set==='joints'&&k==='joins')
    $('#crosshair').replaceChildren();sync()
 })
 host.onwheel=e=>{e.preventDefault();const r=host.getBoundingClientRect();zoom(Math.exp(Math.max(-.6,Math.min(.6,-e.deltaY*.0025))),e.clientX-r.left,e.clientY-r.top)}
 host.onpointerdown=e=>{
   if(e.target.closest('button'))return
   didMove=false;fingers.set(e.pointerId,[e.clientX,e.clientY,e.target.dataset])
   host.setPointerCapture(e.pointerId)
 }
 host.onpointermove=e=>{
   const a=fingers.get(e.pointerId);if(!a)return
   const dx=e.clientX-a[0],dy=e.clientY-a[1]
   if(!didMove&&Math.hypot(dx,dy)<4)return
   didMove=true
   if(fingers.size===2){
    const [u,v]=[...fingers].find(([id])=>id!==e.pointerId)[1],r=host.getBoundingClientRect()
    zoom(Math.hypot(u-e.clientX,v-e.clientY)/Math.max(1,Math.hypot(u-a[0],v-a[1])),u-r.left,v-r.top)
   }else{x+=dx;y+=dy;draw()}
   fingers.set(e.pointerId,[e.clientX,e.clientY,a[2]])
 }
 host.onpointerup=e=>{
   const d=fingers.get(e.pointerId)?.[2]
   fingers.delete(e.pointerId)
   if(!didMove&&d?.mark)pick(d.mark,false)
   if(!didMove&&d?.seam)seam(d.seam)
 }
 host.onpointercancel=e=>fingers.delete(e.pointerId)
 sync();fitAll();pick(targetID||'B-022',!!targetID)
}
