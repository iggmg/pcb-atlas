// Единые координаты с панорамой. Все дополнительные привязки получены на фото 20.
function copperPage(){
  const root=document.querySelector('#content'),data=DB.copper,reg=DB.registration
  if(!data||!reg){root.textContent='Слой проводников недоступен в этой сборке.';return}
  const get=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
  const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const no=i=>String(i).padStart(2,'0'),fmt=n=>String(n).replace('.',',')
  const frames=new Map(reg.frames.map(f=>[f.id,f]))
  const links=data.seams
  const borders=data.borders||[]
  const sum=key=>borders.reduce((n,r)=>n+r[key],0)
  function project({x,y,photo}){
    const [a,b,c,d,e,f,g,h,k]=frames.get(photo).H
    return [(a*x+b*y+c)/(g*x+h*y+k),(d*x+e*y+f)/(g*x+h*y+k)]
  }
  const anchors=[
    ['DM807',1610,576,'A'],['DM807',1622,824,'K'],
    ['JP814',1845,873,'верх'],['JP814',1864,1242,'низ']
  ].map(([id,x,y,key])=>({id,x,y,key,photo:20,lead:true}))
  const loc=[...DB.back,...anchors].map(p=>({...p,title:p.lead?p.id+' · '+p.key:p.id,world:project(p)}))
  const fromId=id=>loc.find(p=>p.id===id)
  const intro='Светлые поля распознаны по цвету покрытия. Изолированные участки могут сливаться, а надписи и припой — разрывать контур. Электрическая связь требует отдельной проверки.'
  root.innerHTML=`<section class="cu-map">
    <div class="cu-caption"><div><div class="micro">ОБОРОТ  /  ${data.frames.length} КАДРА  /  ${links.length} ПАР</div><h1>Карта проводников</h1></div>
      <div class="cu-chooser"><label>Вид<select id="cu-frame" aria-label="Вид карты проводников">
      <option value="0">Весь оборот</option>${data.frames.map(f=>`<option value="${f.id}">Кадр ${no(f.id)} · ${f.width} × ${f.height}</option>`).join('')}</select></label>
      <button type="button" class="chip" id="cu-save" title="Сохранить векторный контур без фотографии">↓ SVG</button></div></div>
    <div class="cu-body"><div class="cu-field">
      <div class="cu-tools"><div class="cu-segments">${['Контуры','Наложение','Фото'].map((s,i)=>`<button type="button" data-cu-view="${i}">${s}</button>`).join('')}</div>
        <div class="cu-controls"><button title="Уменьшить" id="cu-out">−</button><button id="cu-fit" title="Вписать весь кадр">100%</button><button id="cu-in" title="Увеличить">+</button></div></div>
      <div class="cu-screen"><svg xmlns="http://www.w3.org/2000/svg" id="cu-svg" preserveAspectRatio="xMidYMid meet" tabindex="0" aria-label="Карта проводников. Стрелки для перемещения, плюс и минус для масштаба, ноль для сброса"></svg></div>
      <div class="cu-strip"><span id="cu-xy"></span><span id="cu-note">Выберите контур или точку</span></div>
    </div>
    <div class="cu-side">
      <section class="cu-pane"><div class="kicker">СЛОИ</div>
      <label><input id="cu-pads" type="checkbox" checked><i style="background:#dae6eb"></i>Возможная пайка</label>
      <label><input id="cu-points" type="checkbox"><i style="background:#60f5d1"></i>Позиции и выводы</label>
      <label id="cu-err-label"><input id="cu-errors" type="checkbox"><i style="background:#ff6174"></i>Различия контуров на фото</label>
      <label id="cu-cut-label"><input id="cu-cuts" type="checkbox"><i style="background:#ef86ff"></i>Различия на стыках фото</label>
      <label id="cu-opacity-label" hidden>Прозрачность<input id="cu-opacity" aria-label="Прозрачность контуров" type="range" min="0" max="90" value="47"></label>
      <div class="cu-short"><div class="kicker">НАЙТИ НА ПЛАТЕ</div>
      ${[['B-022','UCC28061'],['RP839'],['JP814'],['DM807'],['PCM802S'],['QM801'],['QM858']].map(([id,label])=>`<button class="chip" data-cu-ref="${id}">${label||id}</button>`).join('')}</div>
      </section>
      <section class="cu-pane" id="cu-info" aria-live="polite"></section>
      <section class="cu-pane cu-metrics" id="cu-stats"></section>
    </div></div>
    <p class="cu-caption-text">${intro} Штриховка обозначает область вне выделенного фрагмента. Снизу справа нет исходных данных.</p>
    <details class="cu-seams"><summary>Что видно вдоль швов панорамы · ${borders.length} пар</summary>
    <p>Проверено ${sum('length')} границ соседних пикселей. В ${sum('both')} точках обе маски показывают светлое поле, в ${sum('background')} обе показывают фон. В ${sum('different')} классификация различается. Исключено ${sum('skip')} из-за видимой пайки или отсутствия данных. Для различий между фото выбрана одна метка на ячейку 12 × 12 px в каждой паре. Переход ведёт к первой метке этой пары.</p>
    <div class="scroll"><table><thead><tr><th>Пара</th><th>Поле</th><th>Фон</th><th>Различие</th><th>Пропуск</th><th>Показать</th></tr></thead><tbody>${borders.map((b,i)=>`<tr><td>${b.a} ↔ ${b.b}</td><td>${b.both}</td><td>${b.background}</td><td>${b.different}</td><td>${b.skip}</td><td>${b.sites.length?`<button class="chip" data-cu-cut="${i}">Метки · ${b.sites.length}</button>`:'—'}</td></tr>`).join('')}</tbody></table></div></details>
    <details class="cu-seams"><summary>Сверка контуров на ${links.length} перекрытиях</summary>
    <p>Здесь сравниваются пары перекрывающихся снимков. Реальные границы их склейки смотрите на вкладке панорамы. IoU — отношение площади пересечения двух масок к площади их объединения в общей видимой области. Низкое значение может указывать на блик, разную экспозицию или ошибку геометрии. Показатель не оценивает электрическую непрерывность. Ошибки характерных точек приведены в пикселях панорамы.</p>
    <div class="scroll"><table><thead><tr><th>Ракурсы</th><th>Совпадения</th><th>Медиана</th><th>P95</th><th>IoU полей</th></tr></thead><tbody>${[...links].sort((a,b)=>a.iou-b.iou).map(s=>{
      const m=reg.seams.find(t=>t.a===s.a&&t.b===s.b)
      return `<tr><td><button class="chip" data-cu-frame="${s.a}">${s.a}</button> ↔ <button class="chip" data-cu-frame="${s.b}">${s.b}</button></td><td>${m.inliers}</td><td>${fmt(m.median)}</td><td>${fmt(m.p95)}</td><td class="${s.iou<65?'warn':''}">${fmt(s.iou)} %</td></tr>`
    }).join('')}</tbody></table></div></details></section>`
  const svg=get('#cu-svg'),picker=get('#cu-frame'),info=get('#cu-info')
  let f,w,h,id=0,layer=0,zoom=1,cx,cy,visible=[],missing=false
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const view=()=>{
    cx=clamp(cx,0,w);cy=clamp(cy,0,h)
    svg.setAttribute('viewBox',[cx-w/(2*zoom),cy-h/(2*zoom),w/zoom,h/zoom].join(' '))
    const sc=Math.min(svg.clientWidth/w,svg.clientHeight/h)*zoom
    svg.style.setProperty('--cu-r',Math.max(1.5,Math.min(12,4.5/Math.max(sc,.01)))+'px')
    get('#cu-fit').textContent=Math.round(zoom*100)+'%'
  }
  const home=()=>{zoom=1;cx=w/2;cy=h/2;view()}
  const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  function magnify(factor,p={x:cx,y:cy}){
    const z=clamp(zoom*factor,.75,24)
    cx=p.x+(cx-p.x)*zoom/z;cy=p.y+(cy-p.y)*zoom/z
    zoom=z;view()
  }
  function layers(){
    const overlay=layer===1
    const img=get('#cu-image')
    img.style.display=layer?'':'none'
    get('#cu-fields').style.opacity=overlay?String(1-get('#cu-opacity').value/100):String(Number(layer===0))
    get('#cu-fields').style.pointerEvents=layer===2?'none':'auto'
    get('#cu-paint').style.display=get('#cu-pads').checked?'':'none'
    get('#cu-marks').style.display=get('#cu-points').checked?'':'none'
    get('#cu-diff').style.display=get('#cu-errors').checked&&id===0&&layer!==2?'':'none'
    get('#cu-opacity-label').hidden=!overlay
    get('#cu-err-label').hidden=!!id
    get('#cu-cut-label').hidden=!!id
    get('#cu-trouble').style.display=!id&&get('#cu-cuts').checked?'':'none'
    get('#cu-pads').disabled=layer===2
    get('#cu-errors').disabled=layer===2
    all('[data-cu-view]').forEach(b=>{b.classList.toggle('on',+b.dataset.cuView===layer);b.setAttribute('aria-pressed',String(+b.dataset.cuView===layer));b.disabled=missing&&b.dataset.cuView!=='0'})
  }
  function unselect(){
    all('.cu-picked').forEach(el=>el.classList.remove('cu-picked'))
    info.innerHTML=`<div class="kicker">ВИДИМЫЙ КОНТУР</div><h2>Выберите участок</h2><p>Нажмите на медное поле, чтобы выделить его границу. Сравните результат с фотографией в режиме наложения.</p>`
  }
  function mark(index,focus=false){
    const p=visible[index]
    if(!p)return
    unselect()
    get('#cu-points').checked=true
    layers()
    const marker=get(`[data-cu-mark="${index}"]`)
    marker.classList.add('cu-picked')
    const part=p.lead?DB.front.find(v=>v.id===p.id):p
    const [x,y]=id?[p.x,p.y]:p.world
    if(focus){
      cx=x;cy=y;zoom=id?3.8:6;view()
    }
    const other=id?0:p.photo
    info.innerHTML=`<div class="kicker">ПОЗИЦИЯ · КАДР ${no(p.photo)}</div><h2>${text(p.title)}</h2><p>${text(part?.name||'Площадка сквозного элемента')}</p>
      <p class="mono">${Math.round(x)}, ${Math.round(y)} px</p>
      <div class="cu-short"><button class="chip" id="cu-focus">По центру</button><button class="chip" id="cu-link">${id?'На панораме':'Кадр '+p.photo}</button>${part?`<button data-go="${text(p.id)}" class="chip">Карточка ↗</button>`:''}</div>`
    get('#cu-focus').onclick=()=>mark(index,true)
    get('#cu-link').onclick=()=>{load(other);mark(visible.indexOf(p),true)}
  }
  function island(path){
    unselect()
    path.classList.add('cu-picked')
    const bounds=path.getBBox()
    info.innerHTML=`<div class="kicker">ФРАГМЕНТ ${id?no(id):'ОБЩИЙ'}</div>
      <h2>Контур ${+path.dataset.cuArea+1}</h2><p>Габарит выделения ${Math.round(bounds.width)} × ${Math.round(bounds.height)} px. Номер действует только в этом виде. Один контур может включать несколько цепей.</p>
      <div class="cu-short"><button class="chip" id="cu-focus">Приблизить</button><button class="chip" id="cu-clear">Снять</button></div>`
    get('#cu-clear').onclick=unselect
    get('#cu-focus').onclick=()=>{
      cx=bounds.x+bounds.width/2;cy=bounds.y+bounds.height/2
      zoom=clamp(.75*Math.min(w/bounds.width,h/bounds.height),1,18);view()
    }
  }
  function load(next){
    id=next;picker.value=String(id);missing=false
    f=id?data.frames.find(t=>t.id===id):data.whole
    w=f.width;h=f.height
    visible=id?loc.filter(p=>p.photo===id):loc
    const cover=f.cover||`M0 0H${w}V${h}H0z`
    const url=id?`photos/${no(id)}.jpg`:'web/panorama.jpg'
    svg.innerHTML=`<defs><pattern id="cu-hatch" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 32L32 0" stroke="#415361" stroke-width="3"/></pattern></defs>
    <rect width="${w}" height="${h}" fill="url(#cu-hatch)"/>
    <path fill="#102d2b" fill-rule="evenodd" d="${cover}"/>
    <image width="${w}" height="${h}" id="cu-image" preserveAspectRatio="none"/>
    <g fill-rule="evenodd" id="cu-fields">
      <g class="cu-fill">${f.cu.map((d,j)=>`<path d="${d}" data-cu-area="${j}"/>`).join('')}</g>
      <path d="${f.pads}" fill="#dce4e5" id="cu-paint" pointer-events="none"/></g>
    <path d="${f.uncertain||''}" id="cu-diff" fill="#ff6174" fill-rule="evenodd" pointer-events="none"/>
    <g id="cu-trouble" fill="none" stroke="#ef86ff" stroke-width="1.8" pointer-events="none">${id?'':borders.map(b=>b.sites.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8" vector-effect="non-scaling-stroke"/>`).join('')).join('')}</g>
    <g id="cu-marks">${visible.map((p,k)=>{
      const [x,y]=id?[p.x,p.y]:p.world
      return `<circle data-cu-mark="${k}" cx="${x}" cy="${y}" r="7" vector-effect="non-scaling-stroke"><title>${text(p.title)}</title></circle>`
    }).join('')}</g>`
    const img=get('#cu-image')
    img.addEventListener('error',()=>{
      if(!img.isConnected)return
      missing=true;layer=0;layers();get('#cu-note').textContent='Снимок недоступен · Показана геометрия'
    })
    img.setAttribute('href',url)
    get('#cu-xy').textContent=`${w} × ${h} px`
    get('#cu-note').textContent=id?'Кадр '+no(id):'Панорама · '+data.frames.length+' ракурса'
    const agreement=links.filter(e=>!id||e.a===id||e.b===id).map(e=>e.iou).sort((a,b)=>a-b)
    const mid=Math.floor(agreement.length/2)
    const m=(agreement[mid]+agreement[(agreement.length-1)>>1])/2
    get('#cu-stats').innerHTML=`<div class="kicker">ПО РАСПОЗНАВАНИЮ</div>
      <div>Контуры полей <b>${f.cu.length}</b></div><div>Доля поля в маске <b>${fmt(f.field)} %</b></div>
      <div>Медиана IoU <b>${fmt(+m.toFixed(1))} %</b></div><div>Метки слоя <b>${visible.length}</b></div>
      <p>${m<65?'Слабое совпадение масок. Возможны блики и потери. ':''}${id?'Сравнение с соседними ракурсами.':'Розовым выделены различия распознанных контуров. Дефекты платы по цвету слоя не определяются.'} Доли не показывают полноту схемы.</p>`
    unselect();layers();home()
  }
  const touch=new Map()
  let start=null
  svg.onpointerdown=e=>{
    if(e.button!==0)return
    touch.set(e.pointerId,[e.clientX,e.clientY])
    start=touch.size===1?{x:e.clientX,y:e.clientY,target:e.target}:null
    svg.setPointerCapture(e.pointerId)
  }
  svg.onpointermove=e=>{
    const p=local(e)
    if(!start){
      const idx=e.target.dataset.cuMark
      get('#cu-note').textContent=idx!=null?visible[+idx].title:missing?'Только геометрия':id?'Кадр '+no(id):'Панорама · '+data.frames.length+' ракурса'
    }
    get('#cu-xy').textContent=p.x>=0&&p.y>=0&&p.x<w&&p.y<h?`X ${Math.round(p.x)} · Y ${Math.round(p.y)}`:'—'
    const old=touch.get(e.pointerId)
    if(!old)return
    touch.set(e.pointerId,[e.clientX,e.clientY])
    if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<4)return
    start=null
    if(touch.size===2){
      const [u,v]=[...touch].find(([k])=>k!==e.pointerId)[1]
      magnify(Math.hypot(e.clientX-u,e.clientY-v)/Math.max(1,Math.hypot(old[0]-u,old[1]-v)),local({clientX:u,clientY:v}))
    }else{
      const r=svg.getScreenCTM().a
      cx-=(e.clientX-old[0])/r;cy-=(e.clientY-old[1])/r
      view()
    }
  }
  svg.onlostpointercapture=svg.onpointercancel=e=>{touch.delete(e.pointerId);start=null}
  svg.onpointerup=e=>{
    touch.delete(e.pointerId)
    if(start){
      const el=start.target
      if(el.hasAttribute('data-cu-mark'))mark(+el.dataset.cuMark)
      else if(el.hasAttribute('data-cu-area'))island(el)
      else unselect()
    }
    start=null
  }
  svg.addEventListener('wheel',e=>{
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.0027),local(e))
  },{passive:false})
  svg.onkeydown=e=>{
    if(e.key==='0')home()
    else if(e.key==='+'||e.key==='=')magnify(1.4)
    else if(e.key==='-')magnify(1/1.4)
    else if(e.key.startsWith('Arrow')){
      cx+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*w/zoom*.1
      cy+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*h/zoom*.1;view()
    }else return
    e.preventDefault()
  }
  picker.onchange=()=>load(+picker.value)
  all('[data-cu-frame]').forEach(el=>el.onclick=()=>{load(+el.dataset.cuFrame);get('.cu-field').scrollIntoView({block:'start'})})
  all('[data-cu-cut]').forEach(el=>el.onclick=()=>{
    const b=borders[+el.dataset.cuCut]
    load(0)
    get('#cu-cuts').checked=true;get('#cu-points').checked=false
    layer=missing?0:1;layers()
    function spot(i){
      const [x,y]=b.sites[i]
      zoom=8;cx=x;cy=y;view()
      info.innerHTML=`<div class="kicker">ШОВ ${b.a} ↔ ${b.b}</div><h2>Метка ${i+1} из ${b.sites.length}</h2><p>Алгоритм по-разному определил границу в точке (${x}, ${y}). Возможны блик или сдвиг снимка.</p><button class="primary" data-pair="${b.a},${b.b},${x},${y}">Сопоставить два фото</button><div class="cu-short"><button id="cu-prev" class="chip">Назад</button><button id="cu-next" class="chip">Дальше</button></div>`
      get('#cu-next').onclick=()=>spot((i+1)%b.sites.length)
      get('#cu-prev').onclick=()=>spot((i+b.sites.length-1)%b.sites.length)
    }
    spot(0);get('.cu-field').scrollIntoView({block:'start'})
  })
  all('[data-cu-view]').forEach(el=>el.onclick=()=>{layer=+el.dataset.cuView;layers()})
  all('[data-cu-ref]').forEach(el=>el.onclick=()=>{
    const p=fromId(el.dataset.cuRef)
    if(!visible.includes(p))load(0)
    mark(visible.indexOf(p),true)
  })
  all('.cu-pane input').forEach(el=>el.oninput=layers)
  get('#cu-fit').onclick=home
  get('#cu-in').onclick=()=>magnify(1.4)
  get('#cu-out').onclick=()=>magnify(1/1.4)
  get('#cu-save').onclick=()=>{
    const xml=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill-rule="evenodd"><title>Визуальная маска полей, электрические связи не установлены</title><g fill="#b77639">${f.cu.map(d=>`<path d="${d}"/>`).join('')}</g>${get('#cu-pads').checked?`<path d="${f.pads}" fill="#97aaae"/>`:''}</svg>`
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
    a.download=`PB4-DYI-fields-${id?no(id):'all'}.svg`
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  load(0)
}
