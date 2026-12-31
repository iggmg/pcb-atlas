'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const B=DB.board,C=DB.case,M=createModel(B)
const parts=[...DB.front.map(p=>({...p,side:'front'})),...DB.back.map(p=>({...p,side:'back'}))]
const lookup=id=>parts.find(p=>p.id===id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(id,name=id)=>`<button class="chip" data-go="${esc(id)}">${esc(name)} ↗</button>`
const options=obj=>Object.entries(obj).map(([id,name])=>`<option value="${id}">${esc(name)}</option>`).join('')
const labelVolts=k=>B.rails[k]?.uncertain?'По панели':M.volts(k)
const readStatus={read:'Читается',unknown:'Неясно',partial:'Частично'}
let current=lookup('CN801'),view,mode='3d',page='map',focusRail=''
const glyph=k=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"><path d="${({connector:'M4 7H28V25H4Z M9 11V20 M14 11V20 M19 11V20 M24 11V20',cap:'M1 16H12 M12 6V26 M20 6V26 M20 16H31',resistor:'M1 16H6L9 9L14 23L18 9L23 23L26 16H31',diode:'M1 16H9V8L22 16L9 24V16 M22 7V25M22 16H31',jumper:'M3 18H29M5 13V22M27 13V22',chip:'M8 6H24V26H8Z M4 10H8 M4 16H8 M4 22H8 M24 10H28 M24 16H28 M24 22H28 M11 10H14',pad:'M3 16H29M16 3V29M8 16A8 8 0 1 1 24 16A8 8 0 1 1 8 16',pot:'M2 17H7V11H25V23H7V17M25 17H30M16 2V15L12 10'})[k]||'M3 10L16 4L29 10V23L16 29L3 23Z M3 10L16 16L29 10M16 16V29'}"/></svg>`
function renderList(){
  const q=$('#q').value.toLowerCase().trim()
  const filtered=parts.filter(p=>['zone','side','confidence'].every(k=>!$('#'+k).value||p[k]===$('#'+k).value)&&[p.id,p.mark,p.name,p.spec,p.role].join(' ').toLowerCase().includes(q))
  $('#total').textContent=filtered.length
  $('#parts').innerHTML=filtered.map(p=>`<button class="part ${current.id===p.id?'on':''}" data-id="${p.id}">${glyph(p.kind)}<span><b>${p.id}</b><small>${esc(p.name)}</small></span><i title="${readStatus[p.confidence]}" class="${p.confidence}"></i></button>`).join('')||'<p class="pad">Ничего не найдено</p>'
  $('#coverage').textContent=`Лицевая  ${DB.front.length}     ·     Оборот  ${DB.back.length}`
}
function inspect(){
 const p=current,port=B.connectors[p.id]
 const reads=C.measurements.filter(row=>row[0]===p.id||row[1].includes(p.id))
 const block=(title,body)=>`<div class="block"><div class="kicker">${title}</div><p>${esc(body)}</p></div>`
 const pinlist=port?`<div class="block"><div class="line"><div class="kicker">Контакты · DC</div><span class="text">отн. GND</span></div>${port.pins.map((s,i)=>`<button class="pin ${s===focusRail?'active':''}" data-pin="${s}"><span>${String(i+1).padStart(2,'0')}</span><b>${s}</b><span class="${s==='Vs'||s==='Va'?'warn':s==='GND'?'text':'read'}">${B.rails[s]?labelVolts(s):s==='GND'?'0 В':'сигнал'}</span></button>`).join('')}<div class="text">${port.order}</div></div>`:''
 const r=B.rails[focusRail]
 $('#detail').innerHTML=`<div class="line"><span class="micro">${B.zones[p.zone]}</span><span class="badge ${p.confidence}">${readStatus[p.confidence]}</span></div><h1>${p.id}</h1><h2>${esc(p.name)}</h2>
 <div class="tools">${!DB.photos.some(f=>f.id===p.photo)?'':`<button class="chip" data-photo="${p.photo}">Фото ${p.photo} ↗</button>`}<button class="chip" data-note="${p.id}">＋ Запись</button>${['CN801','CN802'].includes(p.id)?'<button class="chip" data-measure="'+p.id+'">Щупы ↗</button>':''}${p.side==='back'?'<button class="chip" data-sc-pan="'+p.id+'">На панораму</button>':''}${JSON.stringify(DB.nets).includes('"'+p.id+'"')?'<button class="chip" data-circuit="'+p.id+'">Схема</button>':''}${C.trace.includes(p.id)?'<button class="chip" data-page="trace">Схема VCC</button>':''}</div>
 ${pinlist}${focusRail&&port?.pins.includes(focusRail)?block(focusRail,r?labelVolts(focusRail)+' · '+M.fmt(r.a)+' А. '+r.desc:B.signals[focusRail]):''}
 ${reads.length?block('Из протокола',reads.map(a=>a[1]+'  '+a[3]).join('  ·  ')):''}
 ${port?'':block('Маркировка',p.mark)+block('Характеристики',p.spec)}
 ${block('Назначение',p.role)}${block('Напряжение',p.voltage)}${block('Проверка',p.check)}
 <div class="block text">${p.side==='front'?'Лицевая сторона':'Оборот'} · Кадр ${p.photo} · ${p.x} × ${p.y} px ${p.side==='front'?'на фото 04':''}</div>`
 $('#detail').scrollTop=0
 $('#stage .tag').textContent=p.id
}
function select(id,smart=true){
 const p=lookup(id);if(!p)return
 current=p;focusRail=''
 if(page!=='map')navigate('map')
 history.replaceState(null,'','#part/'+encodeURIComponent(id))
 all('.part.on').forEach(el=>el.classList.remove('on'))
 const el=all('.part').find(b=>b.dataset.id===id)
 el?.classList.add('on')
 if(el&&smart)$('#parts').scrollTop=el.offsetTop-$('#parts').offsetTop-55
 inspect()
 if(smart&&p.side==='back')setMode('back',p.photo)
 else if(smart&&(mode==='back'||mode==='archive'))setMode(view?'3d':'front')
 else if(mode==='3d')view?.focus(p.id)
 else if(mode!=='archive')markPoints()
}
function setMode(m,n){
 mode=m
 $('#layerTools').hidden=m!=='3d'
 $('#stage').hidden=m!=='3d';$('#photo').hidden=m==='3d';$('#glb').hidden=m!=='3d';$('#frameTools').hidden=m==='3d'||m==='front'
 all('[data-mode]').forEach(el=>el.classList.toggle('on',el.dataset.mode===mode))
 if(m==='3d'){
   try{view??=boardView($('#stage'),DB.front,id=>{if(page==='bench'){document.querySelector('[data-link="'+(id==='CN800S'?'ac':id.toLowerCase())+'"]')?.click()}else select(id,false)});view.resize();view.focus(current.id);view.flip(current.side==="back")}
   catch(e){console.warn(e);return setMode('front')}
   $('#modeHint').textContent='Модель по фото · без масштаба'
   $('#hint').textContent='Вращайте плату · Колесо для масштаба · Нажмите на деталь'
 }else loadFrame(m,n)
}
function saveFile(name,blob){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
$('#zone').insertAdjacentHTML('beforeend',options(B.zones))
for(const s of ['zone','side','q','confidence'])$('#'+s).oninput=renderList
$('#rails').innerHTML=M.rails.map(k=>`<button class="rail" data-rail="${k}">${k}<strong>${labelVolts(k)}</strong><small>${M.fmt(B.rails[k].a)} А · паспорт</small></button>`).join('')
$('#glb').onclick=async()=>saveFile('PB4-DYI.glb',new Blob([await view.exportGLB()],{type:'model/gltf-binary'}))
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return
 const d=btn.dataset
 if(d.id)select(d.id,!btn.classList.contains('point'))
 if(d.go)select(d.go)
 if(d.mode){setMode(d.mode);history.replaceState(null,'',d.mode==='archive'?'#photos':'#map')}
 if(d.photo){if(page!=='map')navigate('map');setMode('archive',Number(d.photo))}
 if(d.pin||d.rail){if(d.rail)select(B.rails[d.rail].port);focusRail=d.pin||d.rail;inspect()}
 if(d.page)navigate(d.page)
 if(d.measure)navigate('meter',d.measure)
 if(d.scPan)navigate('panorama',d.scPan)
 if(d.circuit)navigate('schematic',d.circuit)
 if(d.note)navigate('log')
})

function route(){
 const hash=location.hash.slice(1)
 document.querySelector('#reviewFrames')?.close()
 if(hash==='guide/causes'){navigate('guide','causes');return}
 if(/^guide\/[1-7]$/.test(hash)){navigate('guide',Number(hash.slice(-1))-1);return}
 if(hash==='compare'){
   navigate('panorama')
   const first=DB.copper.borders.find(row=>row.sites.length)
   if(first)compareFrames(first.a,first.b,...first.sites[0])
   history.replaceState(null,'','#compare')
   return
 }
 if(/^meter\/(A5V|B5V|B15V)$/.test(hash)){
   navigate('meter',hash.split('/')[1]);return
 }
 if(hash==='photos'){navigate('map');setMode('archive');history.replaceState(null,'','#photos');return}
 if(hash.startsWith('part/')){
   try{const id=decodeURIComponent(hash.slice(5));if(lookup(id)){navigate('map');select(id);return}}catch{}
 }
 const known=all('nav button').some(el=>el.dataset.page===hash)
 navigate(known?hash:'guide')
}
window.addEventListener('DOMContentLoaded',()=>{renderList();inspect();route()})
window.addEventListener('hashchange',route)
