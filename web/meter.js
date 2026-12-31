// Все щупы — объекты SVG. У интерфейса нет канала к реальному прибору.
function meterPage(){
  const root=document.querySelector('#content')
  const db=DB.board,records=DB.case.measurements
  const photo=DB.photos?.find(p=>p.id===1&&p.width===1920&&p.height===2560)
  const rowY=[1045,1102,1158,1213,1265,1317,1368,1419,1471,1520,1571,1618]
  let compare=false
  const $=s=>root.querySelector(s)
  const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const fmt=n=>String(n).replace('.',','),num=n=>String(n).padStart(2,'0')
  const modes={off:'OFF',dc:'V⎓',ac:'V~',ohm:'Ω',beep:'•)))',ma:'mA⎓'}
  const jobs={CN801:'CN801',CN802:'CN802',part:'Резистор',loop:'Цепь тока'}
  const scenarios={healthy:'Исправная модель',record:'Сбой из протокола',idle:'Дежурный режим',b15:'Отказ выхода B15V',bench:'Состояние стенда'}
  const state={job:'CN801',mode:'dc',jack:'v',scenario:'healthy',red:2,black:3,lead:'red',value:'2.2',break:false,zoom:0}
  const ports={ma:106,com:190,v:274}
  const leadName={black:'Чёрный',red:'Красный'}
  const lineSet=['GND','A5V','B5V','B15V']
  let warning='',nodes=[],drag=null
  const connector=()=>db.connectors[state.job]
  const label=(x,y,s,size=14,c='#f6f0df',anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}">${safe(s)}</text>`
  const rect=(x,y,w,h,r,c,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}"/>`
  const dot=(x,y,r,c,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}"/>`
  const grad=(id,colors,horiz=false)=>`<linearGradient id="dmm-${id}" x2="${horiz?1:0}" y2="${horiz?0:1}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const fill=id=>'url(#dmm-'+id+')'
  const defs=`<defs>
    ${grad('case',['#c48113','#ffd257','#ffbe31','#f3ae1f','#bd790c'],true)}
    ${grad('inner',['#42505c','#1b242c','#222e36'])}
    ${grad('lcd',['#9aac8c','#d3dfb7','#c0cfa8'])}
    ${grad('steel',['#939b9e','#f8ffff','#8a9a9e','#4c585c'])}
    ${grad('rim',['#73828a','#404d56','#131b1f'])}
    ${grad('dial',['#46525c','#29343c','#171f24'])}
    ${grad('ivory',['#b99c72','#fcf5cb','#fff7db','#bea377'],true)}
    ${grad('pin',['#83622d','#ffe19a','#d3953d','#fff5b9','#9d6825'])}
    ${grad('pcb',['#975e2b','#8a5025','#6a3a1b'])}
    ${grad('red',['#ff9c83','#ff5646','#dc271d','#8d1715'])}
    ${grad('black',['#697684','#394956','#18242d','#091015'])}
    <pattern id="dmm-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0h24 M0 0v24" fill="none" stroke="#678395" opacity=".22"/></pattern>
    <pattern id="dmm-fiber" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h4M0 0v4" fill="none" stroke="#fbc17b" opacity=".1"/></pattern>
    <filter id="dmm-shadow" x="-35%" y="-40%" width="180%" height="200%"><feDropShadow dx="2" dy="8" stdDeviation="6" flood-color="#02090c" flood-opacity=".7"/></filter>
  </defs>`
  const grip=(x,y,color,angle)=>`<g transform="translate(${x} ${y}) rotate(${angle})" data-meter-grip="${color}">
    <path d="M-69 -4 H-12L0 0L-12 4H-69Z" fill="${fill('steel')}" stroke="#35434b"/>
    <path d="M-91 -11L-41 -5L-39 5L-91 11Z" fill="${fill(color)}"/>
    ${rect(-204,-11,132,22,10,fill(color),'#10171c')}
    ${rect(-80,-19,8,38,4,fill(color))}
    ${rect(-225,-6,28,12,4,fill(color))}
    ${Array.from({length:11},(_,i)=>rect(-194+i*7,-9,3,18,1,'#0003')).join('')}
    ${label(-100,5,color==='red'?'+':'−',17)}
    </g>`
  function cable(tip,color,angle){
    const x=tip[0]-223*Math.cos(angle*Math.PI/180),y=tip[1]-223*Math.sin(angle*Math.PI/180)
    const j=color==='black'?ports.com:ports[state.jack],bend=color==='black'?551:575
    const path=state.job==='CN802'&&angle>0?
      `M${j} 478 C${j} ${bend} ${j-14} ${bend} ${j+67} ${bend} C465 ${bend} 365 210 422 ${y-22} C475 ${y-100} ${x-35} ${y-64} ${x} ${y}`:
      `M${j} 478 C${j} ${bend} ${j-14} ${bend} ${j+92} ${bend} C${x+118} ${bend} ${x-95} ${y+20} ${x} ${y}`
    return `<g fill="none" stroke-linecap="round"><path d="${path}" stroke="#02090c" stroke-width="12"/><path d="${path}" stroke="${color==='black'?'#111820':'#d93228'}" stroke-width="9"/><path d="${path}" transform="translate(-1 -2)" stroke="${color==='black'?'#42525f':'#ff7d62'}" stroke-width="2"/></g>${dot(j,468,17,fill(color),'#04090a')}${rect(j-9,459,18,37,8,fill(color))}`
  }
  function setupNodes(){
    const con=connector()
    if(!con)return [{pin:1,name:state.job==='loop'?'Плюс':'A',x:636,y:207},{pin:2,name:state.job==='loop'?'Нагрузка':'B',x:636,y:360}]
    return con.pins.map((name,k)=>({name,pin:k+1,locked:!lineSet.includes(name),x:state.job==='CN801'?643:778-55*k,y:state.job==='CN801'?105+34*k:336}))
  }
  function preset(job=state.job){
    state.job=job
    state.mode=job==='part'?'ohm':job==='loop'?'ma':'dc'
    state.jack=job==='loop'?'ma':'v'
    state.red=job==='CN801'?2:1
    state.black=connector()?3:2
    state.lead='red'
    warning=''
  }
  function read(){
    const {mode,jack,scenario,red,black,job}=state
    const deny=message=>({bad:true,display:'STOP',message})
    if(mode==='off')return {bad:true,display:'',message:'Прибор модели выключен.'}
    if(connector()&&(jack==='ma'||mode==='ma'))return deny('Токовый вход на разъёме заблокирован. Подключение амперметра поперёк шины может вызвать короткое замыкание. Ток доступен в отдельной учебной цепи.')
    if(connector()&&mode!=='dc')return deny(mode==='ac'?'Переменная составляющая в модели не задана. Для шин выбран режим постоянного напряжения V⎓.':'Сопротивление и прозвонка доступны только на отдельной обесточенной детали.')
    if(job==='loop'&&(mode!=='ma'||jack!=='ma'))return deny('Для учебного разрыва нужны mA⎓ и вход mA. Прибор модели включён последовательно с нагрузкой.')
    if(job==='part'&&(jack!=='v'||!['ohm','beep'].includes(mode)))return deny('Для изолированной детали доступны Ω или прозвонка и вход VΩ.')
    if(!red||!black)return {display:'—',message:'Выберите свободный щуп, затем точку в тренажёре.'}
    if(red===black)return deny('Одна точка выбрана дважды. Нужны две разные точки модели.')
    const sign=red===1?1:-1
    if(job==='loop')return {n:state.break?0:10*sign,unit:'mA',message:state.break?'Учебный ключ разомкнут. Ток равен нулю.':'В последовательной цепи модели I = 3 В / 300 Ом = 10 мА. Сопротивление прибора принято равным нулю.'}
    if(job==='part'){
      const n=Number(state.value)
      if(state.value==='open')return {display:'OL',message:'В цепи модели обрыв. Символ OL означает выход за диапазон измерения.'}
      return {n,unit:'Ω',message:mode==='beep'?(n<25?'Сигнал прозвонки · ниже условного порога 25 Ом.':'Без сигнала · сопротивление выше условного порога 25 Ом.'):'Изолированный образец, питание отсутствует. Сопротивлением проводов в расчёте пренебрегаем.'}
    }
    const cn=connector()
    const a=cn.pins[red-1],b=cn.pins[black-1]
    if(!lineSet.includes(a)||!lineSet.includes(b))return deny('Логические сигналы исключены. Их уровни для этой платы не заданы.')
    const options=scenario==='bench'?{...benchState}:scenario==='idle'?{request:false}:{fault:scenario}
    const result=labSolver.run(options)
    const v={...result.rails,GND:0}
    const key=a==='GND'?b:b==='GND'?a:null
    const known=Number.isFinite(v[a])&&Number.isFinite(v[b])
    let message=!known?'Для выбранного состояния напряжение неизвестно.':key==='GND'?'Оба контакта относятся к общей точке вторичной стороны.':!key?'Разность двух шин. Паспортные значения заданы относительно GND.':a==='GND'?'Полярность обратная. Показание равно потенциалу красного щупа минус потенциал чёрного.':db.rails[key].label+'. Разность потенциалов относительно GND вторичной стороны.'
    if(known&&key&&key!=='GND'&&!v[key]&&key!=='A5V')message+=result.signals.ps?' По модели линия не поднялась после запроса.':' В выбранном состоянии запрос запуска отсутствует.'
    return {n:known?v[a]-v[b]:null,unit:'V',display:'—',key,message,scenario:options.fault}
  }
  function screen(result){
    const vals={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'}
    const seg=['5,0 23,0 26,3 23,6 5,6 2,3','24,7 27,4 30,7 30,24 27,27 24,24','24,32 27,29 30,32 30,49 27,52 24,49','5,50 23,50 26,53 23,56 5,56 2,53','0,32 3,29 6,32 6,49 3,52 0,49','0,7 3,4 6,7 6,24 3,27 0,24','5,25 23,25 26,28 23,31 5,31 2,28']
    if(state.mode==='off')return ''
    let digits=label(190,139,result.display||'—',47,'#304738')
    if(Number.isFinite(result.n)){
      const [a,b]=result.n.toFixed(2).split('.')
      const raw=(a+b).padStart(5)
      digits=`<g transform="translate(86 90) skewX(-4)" fill="#1e352b">${[...raw].map((s,i)=>`<g transform="translate(${i*35+(i>2?8:0)} 0)">${seg.map((pts,j)=>`<polygon points="${pts}" opacity="${vals[s]?.includes('abcdefg'[j])?1:.059}"/>`).join('')}</g>`).join('')}${dot(106,53,3.5,'#1e352b')}</g>${label(281,141,result.unit,19,'#1e352b')}`
    }
    return label(88,82,'AUTO',12,'#39543d','start')+label(285,82,result.bad?'LOCK':state.mode==='beep'?'CONT':state.mode==='ohm'?'RES':'DC',12,'#39543d','end')+digits
  }
  function meter(result){
    const funcs=Object.entries(modes)
    const angle=i=>-110+44*i
    const rot=angle(Object.keys(modes).indexOf(state.mode))
    return `<g filter="url(#dmm-shadow)">
      ${rect(37,19,306,511,33,fill('case'),'#744718')}
      ${[40,330].map(x=>Array.from({length:10},(_,j)=>rect(x,202+18*j,10,10,3,'#81520b80')).join('')).join('')}
      ${rect(54,31,272,479,23,fill('inner'),'#15212c')}
      ${label(80,53,'КОНТУР',14,'#f7b137','start')}${label(297,53,'DMM   /   01',12,'#ccd4d8','end')}
      ${rect(65,60,250,114,11,'#11191d','#61717b')}
      ${rect(73,67,234,98,5,fill('lcd'),'#101a1e')}
      ${screen(result)}
      ${rect(76,184,228,5,2,'#10191e')}
      ${dot(190,307,84,fill('rim'))}${dot(190,307,79,'#0c1419')}
      ${Array.from({length:54},(_,i)=>`<path d="M190 227v${i%3===0?-7:-4}" stroke="#a4b0b7" opacity=".62" transform="rotate(${i*360/54} 190 307)"/>`).join('')}
      ${funcs.map(([key,s],i)=>{
        const a=angle(i)*Math.PI/180,x=190+106*Math.sin(a),y=307-103*Math.cos(a)
        return `<g data-meter-mode="${key}">${rect(x-23,y-15,46,29,6,state.mode===key?'#bc8a282e':'transparent')}${label(x,y+6,s,17,state.mode===key?'#ffc94c':'#d4e1e7')}</g>`
      }).join('')}
      <g data-meter-dial="1" transform="rotate(${rot} 190 307)">
        ${dot(190,307,72,fill('dial'),'#53616b')}
        ${rect(163,238,54,137,14,'#101920')}
        ${rect(167,239,46,132,12,fill('rim'),'#74808a')}
        ${rect(172,243,36,122,10,fill('dial'))}
        <path d="M190 230l-8 20h16Z" fill="#ffd154"/>
        ${Array.from({length:8},(_,i)=>rect(176,270+i*10,28,4,2,'#131c21')).join('')}
      </g>
      ${label(190,406,'М О Д Е Л Ь',11,'#a0b0bb')}
      ${Object.entries(ports).map(([k,x])=>`<g data-meter-jack="${k}">
        ${label(x,432,k==='v'?'VΩ':k==='com'?'COM':'mA',16,k==='com'?'#eef3f4':'#ff8377')}
        ${dot(x,468,26,'#10171c','#525f68')}${dot(x,468,22,k==='com'?'#495960':'#b6382d')}${dot(x,468,15,'#1c2731')}${dot(x,468,10,'#0c1118','#555867')}
      </g>`).join('')}</g>`
  }
  function board(result){
    const vertical=state.job==='CN801',cn=connector()
    const x=cn&&!vertical?436:527,y=cn&&!vertical?225:29
    const w=827-x,h=530-y
    let body=rect(x+3,y+9,w,h,17,'#090e11')+rect(x,y,w,h,17,fill('pcb'),'#d39c57')+rect(x,y,w,h,17,fill('fiber'))
    for(const [px,py] of [[x+19,y+19],[811,512]]){
      body+=dot(px,py,11,'#aa874f','#dbbb80')+dot(px,py,7,'#111b21','#6a5744')
    }
    if(cn){
      body+=label(vertical?x+w/2:519,y+32,state.job,20)+label(x+w/2,vertical?521:509,vertical?'1 ↓ 12  ·  КАДР 01':'6 ← 1  ·  КАДР 14',13)
      if(vertical){
        body+=rect(590,78,108,427,8,'#4f321c')+rect(586,74,108,422,6,fill('ivory'))+rect(610,86,62,404,5,'#887b5c')+rect(581,186,13,204,4,fill('ivory'))
        body+=`<path d="M701 83H803V494H701Z M607 104H571" stroke="#fce6b9" stroke-width="2" fill="none"/>`
      }else{
        body+=rect(469,280,343,111,6,'#4c3223')+rect(464,275,343,111,6,fill('ivory'))+rect(472,290,328,76,3,'#926e41')
        body+=rect(554,381,166,12,3,fill('ivory'))
      }
    }else{
      const part=state.job==='part'
      body+=label(684,84,part?'ОБРАЗЕЦ · Ω':'КОНТУР · mA',18)
      body+=label(685,111,part?'БЕЗ ПИТАНИЯ':'УЧЕБНЫЙ РАЗРЫВ',14)
      if(part){
        body+=`<path d="M636 207H735V360H636" stroke="#dbc07e" stroke-width="8" fill="none"/>`
        body+=rect(708,233,54,104,5,fill('steel'))+rect(708,248,54,73,3,'#202529')
        body+=`<g transform="translate(735 284) rotate(90)">${label(0,5,state.value==='open'?'OL':state.value==='2.2'?'2R20':'101',20)}</g>`
      }else{
        body+=`<path d="M636 207H758V263M758 280V360H636" stroke="#f1cb84" stroke-width="6" fill="none"/>
          
          <path d="M741 265H775 M749 280H767" stroke="#fcf8e5" stroke-width="5"/>
          <rect x="681" y="348" width="58" height="24" fill="#24333f" stroke="#feefc1" stroke-width="3"/>`
        body+=label(710,365,'300 Ω',13)+label(715,263,'+ 3 В',14)
        body+=rect(674,196,51,19,2,'#80461e')+`<path d="M673 207L724 ${state.break?179:207}" stroke="#f0dc91" stroke-width="5"/>`
      }
      body+=label(679,448,part?'ИЗОЛИРОВАНО':'ПОСЛЕДОВАТЕЛЬНО',16)+label(679,476,'ВНЕ ПЛАТЫ',13)
    }
    return body+nodes.map(p=>{
      const {x,y,pin,name,locked}=p
      const clr=result.bad?'':state.red===pin?'#ff4b3c':state.black===pin?'#14202c':''
      const hit=vertical?rect(556,y-16,250,32,0,'transparent'):cn?rect(x-27,275,54,195,0,'transparent'):rect(x-36,y-30,72,60,0,'transparent')
      const socket=cn?rect(x-24,y-(vertical?15:32),48,vertical?30:64,3,fill('ivory'),'#bcac8a')+rect(x-14,y-11,28,22,4,'#5c5038'):dot(x,y,21,'#ecd396')
      const title=vertical?label(766,y+5,name,16,locked?'#f3c58e':'#fff9e7')+label(713,y+5,num(pin),12,'#ffdb96'):
        cn?label(x,419,num(pin),15)+label(x,445,name,13,locked?'#f3c58e':'#fff9e7'):label(x,y+47,name,14)
      return `<g data-meter-pin="${pin}" class="dmm-contact ${locked?'dmm-control':''}"><title>${num(pin)} · ${name}</title>${socket}
      ${dot(x,y,8,fill('pin'),'#654627')}${rect(x-4,y-3,8,6,1,'#665126')}
      ${clr?`<circle cx="${x}" cy="${y}" r="14" stroke="${clr}" stroke-width="4" fill="none"/>`:''}
      ${title}${hit}</g>`
    }).join('')
  }
  function leads(result,moving=null){
    const probe=color=>{
      const p=!result.bad&&nodes.find(n=>n.pin===state[color])
      const parked=!p
      const red=color==='red'
      const pt=moving?.color===color?moving.xy:p?[p.x,p.y]:[red?506:449,red?146:167]
      const other=nodes.find(n=>n.pin===state[red?'black':'red'])
      const angle=parked?-69:state.job==='CN802'?((p.x<(other?.x||670))?53:72):p.y<(other?.y||300)?10:-10
      return {c:cable(pt,color,angle),p:grip(...pt,color,angle)}
    }
    const a=probe('black'),b=probe('red')
    return `<g pointer-events="none">${a.c}${b.c}</g>${a.p}${b.p}`
  }
  function compareLabels(result){
    const available=state.job==='CN801'&&!!photo,active=available&&compare
    $('#dmm-ref-toggle').hidden=!available
    $('#dmm-ref-toggle').setAttribute('aria-expanded',String(active))
    $('#dmm-ref-toggle').textContent=active?'Скрыть фото 01':'Сверить с фото 01'
    $('#dmm-ref').hidden=!active
    $('.dmm-visual').classList.toggle('split-photo',active)
    if(!active)return
    const marked=rowY.map((y,i)=>{
      const lead=result.bad?'':state.red===i+1?'red':state.black===i+1?'black':''
      const color=lead==='red'?'#c62123':'#0b1016'
      const frame=lead?`<rect x="966" y="${y-23}" width="162" height="46" rx="5" fill="none" stroke="white" stroke-width="7"/>
        <rect x="966" y="${y-23}" width="162" height="46" rx="5" fill="none" stroke="${color}" stroke-width="4"/>
        <path d="M1128 ${y}h24" stroke="${color}" stroke-width="6"/>
        <rect x="1140" y="${y-21}" width="68" height="42" rx="9" fill="${color}" stroke="white" stroke-width="3"/>`:''
      return `<g data-dmm-row="${i+1}" data-dmm-color="${lead}">${frame}${label(1174,y+10,num(i+1),31,lead?'white':'#c5d3de')}</g>`
    }).join('')
    $('#dmm-row-markers').innerHTML=marked
    $('#dmm-ref-note').textContent=result.bad?'Щупы отключены':Object.entries(leadName).filter(([k])=>state[k]).map(([k,name])=>name+' · '+num(state[k])+' '+db.connectors.CN801.pins[state[k]-1]).join('   /   ')||'Щупы сняты'
  }
  root.innerHTML=`<section class="dmm">
   <div class="dmm-head"><div><div class="micro">МАСТЕР &nbsp; / &nbsp; ТРЕНАЖЁР</div><h1>Виртуальный мультиметр</h1></div><div class="dmm-safe">Только симуляция · без связи с прибором</div></div>
   <div class="dmm-layout">
    <div class="dmm-main">
     <div class="dmm-tabs">${Object.entries(jobs).map(([k,v])=>`<button data-meter-job="${k}">${v}</button>`).join('')}</div>
     <div class="dmm-visual">
       <svg id="dmm-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 600" role="group" aria-label="Мультиметр, два щупа и модель узла"></svg>
       <div id="dmm-ref" hidden>${photo?`<svg viewBox="568 911 673 845" role="img" aria-label="Фото 01 с номерами строк шелкографии CN801">
         <image href="${safe(photo.file)}" width="1920" height="2560"/>
         <rect x="1134" y="1008" width="80" height="647" rx="12" fill="#111921" opacity=".88"/>
         <g id="dmm-row-markers"></g>
       </svg><b id="dmm-ref-note"></b><p>По надписям, контакты закрыты жгутом. Номера справа относятся к строкам шелкографии.</p>
       <a href="${safe(photo.file)}" target="_blank" rel="noopener">Фото 01 целиком ↗</a>`:''}</div>
     </div>
     <button id="dmm-ref-toggle" aria-controls="dmm-ref" aria-expanded="false" hidden>Сверить с фото 01</button>
     <div class="dmm-mobile"><button data-meter-zoom="0">Обзор</button><button data-meter-zoom="1">Прибор</button><button data-meter-zoom="2">Узел</button></div>
     <div class="dmm-toolbar">
      <div><div class="kicker">Переключатель</div><div class="dmm-row">${Object.entries(modes).map(([k,v])=>`<button data-meter-mode="${k}" title="${k==='beep'?'Прозвонка':v}">${v}</button>`).join('')}</div></div>
      <div><div class="kicker">Вход красного</div><div class="dmm-row"><button data-meter-jack="v">VΩ</button><button data-meter-jack="ma">mA</button></div></div>
     </div>
    </div>
    <div class="dmm-settings">
      <div id="dmm-config"></div>
      <div class="dmm-leads">
        <div class="line"><div class="kicker">Щупы на модели</div><button class="chip" id="dmm-swap">⇄ Поменять</button></div>
        <div id="dmm-targets"></div>
        <p class="text" id="dmm-hint"></p>
      </div>
      <div id="dmm-result" aria-live="polite"></div>
      <div class="dmm-actions"><button class="primary" id="dmm-demo">Показать пример</button>
      <button class="chip" id="dmm-error">Ошибка режима</button><button class="chip" id="dmm-clear">Снять щупы</button></div>
    </div>
   </div>
   <div class="dmm-warning">Точки доступны только внутри модели. Открытый телевизор и накопительные конденсаторы опасны даже после отключения. Физическая диагностика — для квалифицированного специалиста.</div>
   <details class="dmm-doc"><summary>Высокие напряжения и первичная сторона · только данные</summary>
   <div class="scroll"><table><thead><tr><th>Обозначение</th><th>Контекст</th><th>Значение</th><th>Источник</th></tr></thead>
   <tbody>${records.filter(r=>['CP805S','CM806','B-022','CP815'].includes(r[0])).map(r=>`<tr><td>${safe(r[1])}</td><td>${safe(r[2])}</td><td>${safe(r[3])}</td><td>Протокол</td></tr>`).join('')}
   ${['Vs','Va'].map(key=>`<tr><td>${key}</td><td>Уставку определяет наклейка панели</td><td>${db.rails[key].v.join('–')}${db.rails[key].uncertain?'?':''} В</td><td>Паспорт платы · 37–39</td></tr>`).join('')}</tbody></table></div>
   <p>${safe(DB.case.source)}</p></details>
   <details class="dmm-doc"><summary>Как читать показания</summary>
   <p>Отсчёт красного минус отсчёт чёрного. Для учебных шин опора — GND вторичной цепи. Номер контакта и направление указаны по шелкографии. Токи на шильдике относятся ко всей линии. Количество знаков на дисплее выбрано для имитации прибора. Допуски и пульсации не заданы.</p>
   <p>Паспорт относится к работающему выходу. Протокол хранит сообщённые значения при указанных условиях. Уровень на дисплее вычислен для конца выбранного сценария. Переключатель «Состояние стенда» читает текущую конфигурацию симулятора.</p>
   <p>Справочные материалы · <a href="https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-measure-dc-voltage-with-a-digital-multimeter">Fluke · DC</a> · <a href="https://assets.fluke.com/manuals/15b17b__umeng0300.pdf#page=11">Fluke · Ω</a> · <a href="https://www.keysight.com/blogs/en/tech/bench/2022/06/14/how-to-use-a-digital-multimeter">Keysight · функции мультиметра</a></p></details>
  </section>`
  const svg=$('#dmm-svg')
  function draw(){
    nodes=setupNodes()
    const r=read(),cn=connector()
    svg.setAttribute('viewBox',['0 0 860 600','17 0 354 545',state.job==='CN801'?'496 0 360 560':state.job==='CN802'?'420 180 430 375':'480 0 380 557'][state.zoom])
    svg.innerHTML=defs+rect(0,0,860,600,0,fill('grid'))+board(r)+meter(r)+`<g id="dmm-cables">${leads(r)}</g>`
    compareLabels(r)
    const options=(ls,k)=>Object.entries(ls).map(([v,t])=>`<option value="${v}" ${String(k)===v?'selected':''}>${safe(t)}</option>`).join('')
    const config=cn?`<label class="kicker" for="dmm-state">Сценарий запуска</label><select id="dmm-state">${options(scenarios,state.scenario)}</select>
      <div class="dmm-preset">${[...new Set(cn.pins.filter(k=>lineSet.includes(k)&&k!=='GND'))].map(k=>`<button data-meter-rail="${k}" class="chip ${k===r.key?'active':''}">${k} · ${fmt(db.rails[k].v[0])} В</button>`).join('')}</div>`:
      state.job==='part'?`<label class="kicker" for="dmm-spec">Изолированный образец</label><select id="dmm-spec">${options({'2.2':'2R20 · 2,2 Ом','100':'101 · 100 Ом',open:'Обрыв'},state.value)}</select>`:
      `<label class="kicker" for="dmm-switch">Модель · 3 В / 300 Ом</label><select id="dmm-switch">${options({closed:'Ключ замкнут',open:'Ключ разомкнут'},state.break?'open':'closed')}</select>`
    $('#dmm-config').innerHTML=config
    $('#dmm-targets').innerHTML=['red','black'].map(k=>`<div class="dmm-pick"><button data-meter-lead="${k}"><i></i>${leadName[k]}</button>
      <select aria-label="${leadName[k]} щуп" data-meter-contact="${k}">${options({0:'Снят',...Object.fromEntries(nodes.filter(n=>!n.locked).map(n=>[n.pin,num(n.pin)+' · '+n.name]))},r.bad?0:state[k])}</select></div>`).join('')
    $('#dmm-hint').textContent=r.bad?'Щупы временно отключены. При исправлении восстановится прежнее положение.':'Выберите цвет, затем контакт на рисунке. Можно перетащить щуп или выбрать точку в списке.'
    const ref=db.rails[r.key]
    const protocol=ref&&records.find(row=>row[1]===r.key&&row[0]===state.job)
    const value=Number.isFinite(r.n)?fmt(r.n.toFixed(2))+' '+({V:'В',mA:'мА','Ω':'Ом'}[r.unit]):r.display||'Выкл.'
    $('#dmm-result').className=(r.bad||warning)?'caution':''
    $('#dmm-result').innerHTML=`<div class="kicker">${r.bad?'Измерение недоступно':'Показание модели'}</div><strong>${value}</strong>
      <p>${safe(warning?warning+" Положение щупов не изменилось.":r.message)}</p>
      ${ref?`<div class="dmm-fact"><span>Паспорт · ${r.key}</span><b>${fmt(ref.v[0])} В</b></div><div class="dmm-fact"><span>${protocol?'Запись · '+protocol[2]:'Запись на '+state.job}</span><b>${protocol?protocol[3]:'нет данных'}</b></div>`:''}`
    for(const k of ['mode','jack','job','zoom','lead']){
      for(const el of root.querySelectorAll(`button[data-meter-${k}]`)){
        const on=el.getAttribute('data-meter-'+k)===String(state[k])
        el.classList.toggle('active',on)
        el.setAttribute('aria-pressed',String(on))
      }
    }
  }
  function contact(pin,color){
    const p=nodes.find(n=>n.pin===pin)
    if(read().bad){warning='Сначала выберите совместимые режим и гнездо.';return}
    if(p?.locked){warning=p.name+' · логический контакт. Рабочий уровень этой ревизии не подтверждён.';return}
    const other=color==='red'?'black':'red'
    if(pin&&pin===state[other]){warning='Место занято другим щупом. Используйте «Поменять» для смены полярности.';return}
    state[color]=pin
    if(!state[other])state.lead=other
  }
  function action(el){
    warning=''
    const d=el.dataset
    if(el.id==='dmm-ref-toggle'){compare=!compare}
    else if(d.meterJob){preset(d.meterJob);state.zoom=0}
    else if(d.meterMode)state.mode=d.meterMode
    else if(d.meterJack){if(d.meterJack!=='com')state.jack=d.meterJack}
    else if(d.meterDial){const list=Object.keys(modes);state.mode=list[(list.indexOf(state.mode)+1)%list.length]}
    else if(d.meterPin)contact(+d.meterPin,state.lead)
    else if(d.meterLead)state.lead=d.meterLead
    else if(d.meterZoom)state.zoom=+d.meterZoom
    else if(d.meterRail){preset();state.red=connector().pins.indexOf(d.meterRail)+1}
    else if(el.id==='dmm-error'){state.mode=state.job==='loop'?'dc':'ma';state.jack=state.job==='loop'?'v':'ma'}
    else if(el.id==='dmm-demo')preset()
    else if(el.id==='dmm-swap'){[state.red,state.black]=[state.black,state.red]}
    else if(el.id==='dmm-clear'){state.red=state.black=0;state.lead='red'}
    else return
    draw()
  }
  $('.dmm').onclick=e=>{
    const target=e.target.closest('button,[data-meter-mode],[data-meter-jack],[data-meter-dial],[data-meter-pin]')
    if(target)action(target)
  }
  $('.dmm').onchange=e=>{
    const el=e.target
    warning=''
    if(el.id==='dmm-state')state.scenario=el.value
    if(el.id==='dmm-spec')state.value=el.value
    if(el.id==='dmm-switch')state.break=el.value==='open'
    if(el.dataset.meterContact)contact(+el.value,el.dataset.meterContact)
    draw()
  }
  const coords=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  svg.onpointerdown=e=>{
    const grip=e.target.closest('[data-meter-grip]')
    if(!grip||read().bad)return
    const color=grip.dataset.meterGrip
    drag={color,origin:coords(e)}
    svg.setPointerCapture(e.pointerId)
  }
  svg.onpointermove=e=>{
    if(!drag)return
    const p=coords(e)
    if(Math.hypot(p.x-drag.origin.x,p.y-drag.origin.y)>6)drag.moved=true
    if(drag.moved)$('#dmm-cables').innerHTML=leads(read(),{color:drag.color,xy:[p.x,p.y]})
  }
  svg.onpointerup=e=>{
    if(!drag)return
    state.lead=drag.color
    warning=''
    if(drag.moved){
      const p=coords(e)
      const hit=nodes.find(n=>state.job==='CN801'?p.x>=556&&p.x<=806&&Math.abs(p.y-n.y)<=17:
        state.job==='CN802'?Math.abs(p.x-n.x)<=27&&p.y>=275&&p.y<=470:Math.hypot(n.x-p.x,n.y-p.y)<35)
      if(hit)contact(hit.pin,drag.color)
      else warning='Отпустите щуп над контактом или укажите его в списке.'
    }
    drag=null;draw()
  }
  svg.onpointercancel=()=>{drag=null;draw()}
  draw()
}
