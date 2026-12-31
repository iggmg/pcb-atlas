/* Restored subcircuits. Paths reference terminal IDs in data/nets.json.
   Rendering never merges nets or infers connectivity from crossed paths. */
function schematicPage(startPart) {
  const article = document.querySelector('#content'), book = DB.nets
  if (!book?.sheets?.length) {
    article.textContent = 'Схемы недоступны в этой сборке.'
    return
  }
  const { sheets, levels } = book
  const registry = new Map([...DB.front, ...DB.back].map(p => [p.id,p]))
  const esc = str => String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const txt = (x,y,s,t='normal',align='middle') => `<text class="sc-text sc-${t}" x="${x}" y="${y}" text-anchor="${align}">${esc(s)}</text>`
  const circle = (x,y,r,cls='') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`
  const box = (x,y,w,h,cls='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="${cls}"/>`
  const seq = i => String(i+1).padStart(2,'0')
  const go = id => registry.has(id) ? `<button type="button" class="sc-go" data-go="${esc(id)}">${esc(id)} · на карте ↗</button>` : ''
  const pan = id => DB.back.some(p=>p.id===id) ? `<button type="button" class="sc-go" data-sc-pan="${esc(id)}">${esc(id)} · панорама ↗</button>` : ''
  const pinName = a => String(a).replace(/^B-022\./,'UCC28061.').replace(/^@RΣ/,'RΣ')
  const endpoints = net => [...new Set(net.paths.flat().filter(a=>typeof a==='string'))]
  const netParts = net => [...new Set(endpoints(net).map(a=>a.split('.')[0]))]
  const nameOf = p => p.id==='B-022'?'UCC28061':p.id.replace(/^@/,'')
  const jump = (i,id='') => `<button type="button" data-sc-sheet="${i}" data-sc-start="${esc(id)}">${seq(i)} · ${esc(sheets[i].tab)} ↗</button>`
  const pnames = ['ZCDB','VSENSE','TSET','PHB','COMP','AGND','VINAC','HVSEN','PWMCNTL','CS','GDB','VCC','PGND','GDA','VREF','ZCDA']
  const pageFor = id => Math.max(0, sheets.findIndex(s=>s.parts.some(p=>p.id===id)))
  const layerLabels={tracks:'Все проводники',...levels,elements:'Элементы',pins:'Выводы',names:'Позиции',values:'Номиналы',notes:'Подписи',grid:'Сетка',paper:'Подложка'}
  const layers=Object.fromEntries(Object.keys(layerLabels).map(k=>[k,true]))
  const layerControl=k=>`<label><input type="checkbox" data-sc-layer="${k}" checked>${esc(layerLabels[k])}</label>`
  let sheet, factor = 1, iSheet = -1
  article.innerHTML = `<section id="sc-atlas" aria-label="Принципиальные схемы платы">
    <div class="sc-intro"><div><div class="micro">КОНТУР &nbsp; / &nbsp; ${esc(book.board)}</div><h1>Принципиальные схемы</h1></div>
    <div class="sc-limit">Реконструкция фрагментов · ${sheets.length} листов<br>Открытый кружок обозначает границу данных</div></div>
    <div class="sc-tabs">${sheets.map((s,i)=>`<button type="button" data-sc-sheet="${i}"><small>${seq(i)}</small>${esc(s.tab)}</button>`).join('')}</div>
    <div class="sc-main">
      <section class="sc-paper">
        <div class="sc-bar"><div><b id="sc-title"></b><span id="sc-domain"></span></div>
        <div class="sc-actions">
          <button type="button" data-sc-action="layers" aria-expanded="false" aria-controls="sc-layers">Слои <span id="sc-hidden"></span></button>
          <button data-sc-action="minus" aria-label="Уменьшить масштаб">−</button>
          <button data-sc-action="fit" title="Вместить лист" aria-label="Вместить лист">Весь лист</button>
          <button data-sc-action="plus" aria-label="Увеличить масштаб">+</button>
          <button data-sc-action="large" title="Крупный план" aria-label="Крупный план" aria-pressed="false">⛶</button>
        </div></div>
        <div id="sc-layers" hidden>
          <fieldset><legend>Проводники схемы</legend>${Object.keys(layerLabels).slice(0,5).map(layerControl).join('')}</fieldset>
          <fieldset><legend>Обозначения и чертёж</legend>${Object.keys(layerLabels).slice(5).map(layerControl).join('')}</fieldset>
          <div class="sc-presets"><button data-sc-preset="all">Показать всё</button><button data-sc-preset="records">Только связи по протоколу</button><button data-sc-preset="wires">Одни проводники</button></div>
          <p>Подложка здесь условная. Линии показывают электрические связи, геометрия дорожек и текстолита доступна в 3D и на панораме.</p>
        </div>
        <div class="sc-pane" tabindex="0" aria-label="Чертёж с прокруткой"><div class="sc-svg"></div></div>
        <div class="sc-key">${Object.entries(levels).map(([k,v])=>`<span><i class="sc-${k}"></i>${esc(v)}</span>`).join('')}</div>
        <div class="sc-note"></div>
      </section>
      <section class="sc-aside" aria-label="Инспектор соединений">
        <div class="sc-select"><label for="sc-choice">Сеть или компонент</label><select id="sc-choice"></select></div>
        <div class="sc-details" aria-live="polite"></div>
      </section>
    </div>
    <div class="sc-extra"></div>
    <p class="sc-warning">Сетевое напряжение и остаточный заряд опасны. Данные относятся к документам и модели. Работы с платой выполняет квалифицированный специалист.</p>
  </section>`
  const root = article.querySelector('#sc-atlas')
  const el = s => root.querySelector(s)
  const pane=el('.sc-pane'), holder=el('.sc-svg'), chooser=el('#sc-choice')
  function symbol(p) {
    const {kind:k,x,y,id,pins,value:v} = p
    const title = nameOf(p)
    const caption = (dx=0,dy=-23,vy=34) => txt(dx,dy,title,'part')+txt(dx,vy,v,'sub')
    const path = d => `<path d="${d}"/>`
    const line = d => `<path class="sc-thin" d="${d}"/>`
    const token = (a,b,str) => txt(a,b,str,'pin')
    const ic = (a,b,w,h) => box(a,b,w,h,'sc-package')
    const hit = (a,b,w,h) => box(a,b,w,h,'sc-hit')
    if (k==='diode'||k==='rect') return hit(-52,-40,104,85) + caption() +
      path('M-50 0H-13M-13 -13V13L12 0ZM12 -14V14M12 0H50')
    if (k==='res') return hit(-52,-41,104,84) + caption() + path('M-50 0H-27M27 0H50')+box(-27,-10,54,20,'sc-body')
    if (k==='wire') return hit(-52,-41,104,84) + caption() + path('M-50 0H-18Q0 -25 18 0H50')+circle(-18,0,2.5)+circle(18,0,2.5)
    if (k==='el'||k==='cap') return hit(id==='CM861'?-152:-22,-51,174,102)+path('M0 -52V-6M-21 -6H21M0 6V52')+
      path(k==='el'?'M-21 10Q0 2 21 10M-21 -22H-9M-15 -28V-16':'M-21 6H21')+
      (id==='CM861'?txt(-28,-5,title,'part','end')+txt(-28,16,v,'sub','end'):txt(28,-5,title,'part','start')+txt(28,16,v,'sub','start'))
    if (k==='tp') return hit(-36,-45,72,83)+circle(0,0,8,'sc-body')+txt(0,-24,title,'part')+token(0,30,v)
    if (k==='sw'||k==='mos') {
      const mos = k==='mos'
      const body = mos ? path('M-58 0H-24V-10M58 0H24V-10M-34 -10H-14M-10 -10H10M14 -10H34M-32 8H32M0 8V55M0 -10V-22H24V-10M-4 -17L0 -11L4 -17') :
        path('M-58 0H-23M23 0H58M-21 -1L19 -20')+circle(-22,0,3)+circle(22,0,3)+line('M0 55V-8')
      return hit(-58,-43,116,106)+txt(0,-31,title,'part')+txt(56,46,v,'sub')+body+
        (mos?token(-45,20,'D?')+token(45,20,'S?')+token(-16,51,'G?'):'')
    }
    if(k==='bjt') return hit(-55,-55,114,137)+path('M-55 0H-8M-8 -30V30M-8 -15L35 -42V-55M-8 15L35 42V55')+
      token(-34,-9,'B?')+txt(0,80,title,'part')+txt(0,99,v,'sub')
    if(k==='opto') return ic(-83,-85,166,170)+txt(0,-101,title,'part')+txt(0,110,'эквивалент ?','sub')+
      path('M-106 -50H-50V-11M-62 -11H-38L-50 11ZM-63 11H-37M-50 11V50H-106M106 -50H67V-37L39 -14M39 -27V27M39 14L67 37V50H106M57 35L67 37L64 27')+
      line('M-26 -7L1 -22M-7 -22H1V-14M-26 12L1 -3M-7 -3H1V5')+
      token(-66,-60,'1?')+token(-66,69,'2?')+token(66,-60,'4')+token(66,69,'3')+line('M17 -79V79')
    if(k==='bridge') {
      const arm = (x1,y1,x2,y2) => {
        const a=Math.atan2(y2-y1,x2-x1)*180/Math.PI, r=Math.hypot(x2-x1,y2-y1)/2
        return `<g transform="translate(${(x1+x2)/2} ${(y1+y2)/2}) rotate(${a})">${path(`M-${r} 0H-10M-10 -11V11L10 0ZM10 -12V12M10 0H${r}`)}</g>`
      }
      return hit(-107,-107,214,214)+txt(0,-129,'BP801S · мост ?','part')+arm(-95,0,0,-95)+arm(-95,0,0,95)+arm(0,95,95,0)+arm(0,-95,95,0)+
         token(0,-65,'~')+token(0,74,'~')+txt(70,6,'+','part')+txt(-70,6,'−','part')
    }
    if(k==='ic') return ic(14,-45,133,290)+txt(81,-15,v,'part')+
      path('M0 0H14M0 202H14M147 95H161')+token(76,6,'12  VCC')+token(78,208,'13  PGND')+
      txt(135,99,'9  PWMCNTL','pin','end')+line('M14 40H147M14 156H147')+
      txt(80,61,'PFC','sub')+txt(81,181,'…','sub')
    if(k==='full') return ic(-107,-30,214,312)+txt(0,-48,title,'part')+circle(-92,-16,3,'sc-junc')+
      Object.entries(pins).map(([key,[a,b]])=>{
        const left = +key<=8
        return path(`M${a-x} ${b-y}H${left?-107:107}`)+txt(left?-94:94,b-y+5,left?pnames[key-1]:pnames[key-1]+' '+key,'pin',left?'start':'end')
      }).join('')
    if(k==='port'||k==='plug'){
      const plug=k==='plug', dy=Math.max(...Object.values(pins).map(p=>p[1]))-y
      return ic(plug?-70:15,-18,plug?55:95,dy+36)+txt(plug?-42:61,-32,title,'part')+
        Object.entries(pins).map(([pin,[,b]])=>{
          const wire=DB.board.connectors[id].pins[+pin-1]
          return path(`M0 ${b-y}H${plug?-15:15}`)+txt(plug?-43:62,b-y+5,plug?pin:pin+' '+wire,'pin')
        }).join('')
    }
    throw Error('Нет символа для '+k)
  }

  function diagram() {
    const pins = Object.fromEntries(sheet.parts.flatMap(p=>Object.entries(p.pins).map(([pin,pt])=>[p.id+'.'+pin,pt])))
    const point = item => typeof item==='string' ? pins[item] : item
    const count = new Map(), connected = new Set(), byPoint = new Map()
    for(const n of sheet.nets) for(const branch of n.paths) branch.forEach((v,i)=>{
      if(typeof v==='string') connected.add(v)
      const k = point(v).join(',')
      const degree=i>0&&i<branch.length-1?2:1
      count.set(k,(count.get(k)||0)+degree)
      if (!byPoint.has(k)) byPoint.set(k,[])
      for(let z=0;z<degree;z++)byPoint.get(k).push(n.status)
    })
    const control=(kind,id,title,status) => `class="sc-pick sc-${kind} sc-${status}" tabindex="0" role="button" aria-label="${esc(title)}" data-sc-key="${kind}:${esc(id)}" data-status="${status}"`
    const wires = sheet.nets.map(n=>{
      const d=n.paths.map(path=>path.map((a,i)=>(i?'L':'M')+point(a).join(' ')).join('')).join('')
      return `<g ${control('net',n.id,'Цепь '+n.id,n.status)} data-reference="${esc(n.reference)}" data-terminals="${esc(endpoints(n).join(' '))}"><title>${esc([n.id,n.value,levels[n.status]].join(' · '))}</title>
      <path class="sc-hitline" d="${d}"/><path class="sc-wire" d="${d}"/>
      ${n.tags.map(([x,y,label,align])=>txt(x,y,label,'signal',align)).join('')}</g>`
    }).join('')
    const parts = sheet.parts.map(p=>`<g ${control('component',p.id,nameOf(p),p.status)} data-value="${esc(p.value)}" transform="translate(${p.x} ${p.y})">
      <title>${esc([nameOf(p),p.value,p.role].filter(Boolean).join(' · '))}</title>
      ${symbol(p)}
      ${Object.entries(p.pins).map(([key,[x,y]])=>`<g data-terminal="${esc(p.id+'.'+key)}"><title>${esc(pinName(p.id+'.'+key))}</title>${circle(x-p.x,y-p.y,8,'sc-hit')}${circle(x-p.x,y-p.y,connected.has(p.id+'.'+key)?2.5:4.4,connected.has(p.id+'.'+key)?'sc-pin-dot':'sc-open')}</g>`).join('')}
    </g>`).join('')
    const junctions=[...count].filter(([,v])=>v>=3).map(([key])=>`<g data-sc-joint="${byPoint.get(key).join(' ')}">${circle(...key.split(','),4,'sc-junc')}</g>`).join('')
    holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${esc(sheet.name)}" viewBox="0 0 ${sheet.width} ${sheet.height}">
    <desc>Выберите обозначение или линию. Пунктиром показаны связи без электрического подтверждения.</desc>
    ${sheet.texts.map(a=>txt(a.x,a.y,a.text,a.tone,a.anchor)).join('')}
    ${wires}${parts}${junctions}</svg>`
  }
  function syncLayers() {
    const on=k=>layers[k] && (Object.hasOwn(levels,k)?layers.tracks:true)
    for (const [key,v] of Object.entries(layers)) {
      root.classList.toggle('sc-off-'+key,!on(key))
      const input=el('[data-sc-layer="'+key+'"]')
      input.checked=v
      if (Object.hasOwn(levels,key)) input.disabled=!layers.tracks
    }
    const hidden=Object.keys(layers).filter(k=>!on(k)).length
    el('#sc-hidden').textContent=hidden?'−'+hidden:''
    holder.querySelectorAll('[data-sc-joint]').forEach(node=>{
      node.style.display=node.dataset.scJoint.split(' ').filter(on).length>=3?'':'none'
    })
    holder.querySelectorAll('g.sc-pick').forEach(node=>{
      const visible=node.classList.contains('sc-net')?on(node.dataset.status):layers.elements||layers.names||layers.pins||layers.values
      node.setAttribute('tabindex',visible?'0':'-1')
      node.setAttribute('aria-hidden',String(!visible))
    })
  }
  function applyPreset(preset) {
    for(const k of Object.keys(layers))layers[k]=true
    if(preset==='records')for(const k of ['photo','hyp','label'])layers[k]=false
    if(preset==='wires')for(const k of ['elements','names','values','notes','pins'])layers[k]=false
    syncLayers()
  }
  function selectKey(key) {
    const isNet=key.startsWith('net:'), id=key.slice(key.indexOf(':')+1)
    const picked=(isNet?sheet.nets:sheet.parts).find(x=>x.id===id)
    if(!picked)return
    chooser.value=key
    const related = isNet ? netParts(picked).map(id=>'component:'+id) :
      sheet.nets.filter(n=>netParts(n).includes(id)).map(n=>'net:'+n.id)
    holder.querySelectorAll('.sc-pick').forEach(g=>{
      const selected=g.dataset.scKey===key
      g.classList.toggle('sc-on',selected)
      g.classList.toggle('sc-linked',related.includes(g.dataset.scKey))
      g.setAttribute('aria-pressed',String(selected))
    })
    const to=(key,label)=>`<button type="button" data-sc-key="${esc(key)}">${esc(label)}</button>`
    const field=(label,content)=> content?`<div class="sc-field"><span>${esc(label)}</span>${content}</div>`:''
    const source=esc(picked.source)
    const refs=isNet?endpoints(picked).map(k=>to('component:'+k.split('.')[0],pinName(k))).join('') :
      related.map(n=>to(n,n.slice(4))).join('')
    const info=registry.get(id)
    const read=DB.case.measurements.filter(([partId])=>partId===id)
    const detail = isNet ? field('Относительно',esc(picked.reference)) :
      field('Из протокола',read.map(([,title,mode,val])=>`<p>${esc(title)} · ${esc(mode)}<br><strong>${esc(val)}</strong></p>`).join(''))+
      field('Характеристики',esc(info?.spec))
    const links=sheets.map((s,i)=>{
      if(i===iSheet)return ''
      if(!isNet&&s.parts.some(p=>p.id===id))return jump(i,id)
      if(isNet&&s.nets.some(n=>n.id===id))return jump(i,key)
      return ''
    }).join('')
    el('.sc-details').innerHTML=`<div class="sc-status sc-${picked.status}">${esc(levels[picked.status])}</div>
      <h2>${esc(isNet?id:nameOf(picked))}</h2>
      ${picked.value?`<strong class="sc-val">${esc(picked.value)}</strong>`:''}
      <p>${esc(picked.role)}</p>
      ${isNet?'':`<div class="sc-ref">${go(id)}${pan(id)}</div>`}
      ${field(isNet?'Контакты участка':'Участки на листе',refs?`<div class="sc-ref">${refs}</div>`:'')}
      ${detail}${field('Основание',source)}
      ${field('Другие листы',links?`<div class="sc-ref">${links}</div>`:'')}
      ${isNet?`<div class="sc-ref">${netParts(picked).map(k=>go(k)+pan(k)).join('')}</div>`:''}`
  }
  function extra() {
    const area = el('.sc-extra')
    if(sheet.id!=='vcc') {area.innerHTML='';return}
    const {uvlo:{start,stop},vcc}=DB.case
    area.innerHTML=`<div class="sc-uv"><div><b>Блокировка при пониженном питании</b>
      <p>Порог зависит от предыстории. Модель использует типовые значения TI, отдельно показывает разброс и не предсказывает запуск всей платы.</p></div>
      <div class="sc-vcc"><label>VCC в модели <output></output><input type="range" aria-label="Питание контроллера в модели" min="0" max="21" step="0.05" value="${vcc}"></label>
      <div class="sc-feedback" aria-live="polite"></div>
      <button type="button">Вернуть ${String(vcc).replace('.',',')} В из протокола</button></div></div>`
    const slider=area.querySelector('input'), fmt=v=>String(v).replace('.',',')
    let enabled=false
    const update=()=>{
      const u=Number(slider.value)
      if(u>=start[1]) enabled=true
      else if(u<=stop[1])enabled=false
      area.querySelector('output').textContent=fmt(u)+' В'
      const tail = u<stop[0]?'Ниже минимального порога выключения.':u>start[2]?
        'Выше максимального порога включения.':'Индивидуальные пороги неизвестны.'
      area.querySelector('.sc-feedback').textContent=(enabled?'Блокировка снята':'Блокировка активна')+
        ' при типовых порогах '+fmt(start[1])+' / '+fmt(stop[1])+' В. '+tail
    }
    slider.oninput=update
    area.querySelector('button').onclick=()=>{slider.value=vcc;enabled=false;update()}
    update()
  }
  function zoom(action) {
    const r=pane.getBoundingClientRect(), w=holder.offsetWidth||1,h=holder.offsetHeight||1
    const x=(pane.scrollLeft+r.width/2)/w,y=(pane.scrollTop+r.height/2)/h
    factor=action==='fit'?1:Math.min(3,Math.max(.5,factor+(action==='plus' ? .25 : -.25)))
    holder.style.width=`calc(max(100%, 740px) * ${factor})`
    if(action==='fit') {factor=1; holder.style.width='100%'}
    pane.scrollLeft=action==='fit'?0:x*holder.offsetWidth-r.width/2
    pane.scrollTop=action==='fit'?0:y*holder.offsetHeight-r.height/2
  }
  function show(i,initial='') {
    iSheet=i;sheet=sheets[i]
    root.querySelectorAll('.sc-tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    el('#sc-title').textContent=sheet.name
    el('#sc-domain').textContent=sheet.zone
    el('.sc-note').textContent=sheet.note
    chooser.innerHTML=[['Цепи','net',sheet.nets],['Элементы','component',sheet.parts]].map(([name,k,items])=>
      `<optgroup label="${name}">${items.map(it=>`<option value="${k}:${esc(it.id)}">${esc(nameOf(it))}</option>`).join('')}</optgroup>`).join('')
    diagram()
    syncLayers()
    holder.style.width='max(100%,740px)'
    pane.scrollLeft=0; pane.scrollTop=0;factor=1
    selectKey(sheet.parts.some(p=>p.id===initial)?'component:'+initial:
      initial.startsWith('net:')&&sheet.nets.some(n=>n.id===initial.slice(4))?initial:'net:'+sheet.focus)
    extra()
  }
  function large() {
    const expanded = root.classList.toggle('sc-expanded')
    const b=el('[data-sc-action=large]')
    b.setAttribute('aria-pressed',String(expanded))
    b.setAttribute('aria-label',expanded?'Свернуть крупный план':'Крупный план')
    b.title=b.getAttribute('aria-label'); b.textContent=expanded?'×':'⛶'
    b.focus({preventScroll:true})
  }
  root.addEventListener('click',e=>{
    const preset=e.target.closest('[data-sc-preset]')?.dataset.scPreset
    if(preset){applyPreset(preset);return}
    const terminal=e.target.closest('[data-terminal]')?.dataset.terminal
    if(terminal) {
      const n=sheet.nets.find(n=>layers.tracks&&layers[n.status]&&endpoints(n).includes(terminal))
      if(n){selectKey('net:'+n.id);return}
    }
    const target=e.target.closest('[data-sc-sheet],[data-sc-action],[data-sc-key],[data-go],[data-sc-pan]')
    if(!target)return
    const {scSheet,scAction,scKey,scStart,go,scPan}=target.dataset
    if((go||scPan)&&root.classList.contains('sc-expanded'))large()
    if(scSheet!==undefined)show(Number(scSheet),scStart)
    if(scAction==='layers') {
      const group=el('#sc-layers')
      group.hidden=!group.hidden
      target.setAttribute('aria-expanded',String(!group.hidden))
      return
    }
    if(scAction==='large')large()
    else if(scAction)zoom(scAction)
    if(scKey)selectKey(scKey)
  })
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&root.classList.contains('sc-expanded'))large()
    const k=e.target.closest('g.sc-pick')?.dataset.scKey
    if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectKey(k)}
  })
  el('#sc-layers').addEventListener('change',e=>{
    const k=e.target.dataset.scLayer
    if(k&&Object.hasOwn(layers,k)){layers[k]=e.target.checked;syncLayers()}
  })
  chooser.onchange=e=>selectKey(e.target.value)
  show(pageFor(startPart),startPart||'')
}

