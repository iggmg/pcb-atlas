// Плоские карты используют пиксели исходника. Лицевая сторона всегда привязана к 04.
const photoMap=(()=>{
  const get=id=>document.getElementById(id)
  const host=get('photo'),paper=get('paper'),picker=get('frame')
  const num=n=>String(n).padStart(2,'0')
  const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  let points=[],bounds,scale=1,base=1,x=0,y=0,frameNo=0
  const board=[92,475,1740,1710]
  const tones={read:'#7bf1d3',partial:'#ffc27a',unknown:'#a7bbcd'}

  function symbol(p,front){
    const {w,d,kind:k,id}=p
    const l=Math.max(w,d),h=Math.min(w,d),a=-l/2,b=-h/2
    const rect=(x,y,w,h,c,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
    const disc=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
    const line=(x1,y1,x2,y2,c,t=2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${t}"/>`
    const metal='url(#pmSteel)',dark='#122029',brass='#dfb875'
    let body=''
    if(k==='jumper'){
      body=line(a,0,-a,0,metal,h)+disc(a,0,4,brass)+disc(-a,0,4,brass)
    }else if(k==='pad'||k==='other'){
      body=l/h<1.4?disc(0,0,h*.5,brass)+disc(0,0,h*.31,dark)
        :rect(a,b,l,h,'none')+rect(a,b,l*.22,h,brass)+rect(l*.28,b,l*.22,h,brass)
    }else if(k==='heatsink'){
      body=rect(a,b,l,h,metal,5)
      for(let z=b+9;z<-b;z+=14)body+=line(a+4,z,-a-4,z,'#3b5564',5)
    }else if(k==='transformer'||k==='coil'){
      body=rect(a,b,l,h,dark,8)+rect(.86*a,.8*b,.86*l,.8*h,'#dc9950',8)
      for(let z=.74*a;z<-.74*a;z+=9)body+=line(z,.74*b,z,-.74*b,'#9b5031',3)
      body+=rect(.23*a,b,.23*l,h,'#24333a',3)
    }else if(k==='connector'){
      body=rect(a,b,l,h,'#eee5c8',5)+rect(.93*a,.74*b,.93*l,.74*h,'#504c41',3)
      const n={CN801:12,CN802:6,CN804:6}[id]
      if(n)for(let i=0;i<n;i++)body+=rect(a+l*(i+.35)/n,-h*.21,l*.3/n,h*.42,'#f8db93')
    }else if((front&&k==='cap'&&h>.87*l)||k==='pot'||k==='disc'){
      body=`<ellipse rx="${-a}" ry="${-b}" fill="${k==='disc'?'#357896':dark}"/>`
      if(k!=='disc')body+=disc(0,0,h*.4,metal)+line(b*.55,0,-b*.55,0,dark,3)+line(0,b*.55,0,-b*.55,dark,3)
    }else if(k==='chip'){
      const n={'B-022':8,'B-165':4,'B-192':7}[id]||(id.startsWith('PC')?2:0)
      for(let i=0;i<n;i++)body+=rect(a+(i+.3)*l/n,b*1.35,l*.4/n,h*1.35,metal)
      body+=rect(a,b,l,h,'#172229',3)+rect(.86*a,.81*b,.86*l,.81*h,'#27353a',2)
    }else if(k==='box'||(front&&k==='cap')){
      body=rect(a,b,l,h,k==='box'?'#a97443':'#253442',6)+rect(a+5,b+5,l-10,h-10,k==='box'?'#d89545':'#344957',3)
      if(k==='cap')body+=rect(.82*a,b,l*.09,h,metal)
    }else{
      body=rect(a,b,l,h,metal,3)+rect(a*.66,b,l*.66,h,k==='cap'?'#ce9561':k==='fuse'?'#c7d9d7':dark,2)
    }
    const title=(!front&&p.confidence!=='unknown'&&k==='resistor')?p.mark:id
    const size=Math.min(26,l*1.2/title.length,h*.34)
    if(!['jumper','pad','other'].includes(k)&&size>=6){
      body+=`<text y="${-h*.17}" text-anchor="middle" font-size="${size}" stroke="#15242a" stroke-width="${size*.2}" paint-order="stroke" fill="white">${xml(title)}</text>`
    }
    return `<g transform="translate(${p.x} ${p.y}) rotate(${d>w?-90:0})">${body}</g>`
  }

  function vector(front,w,h){
    const [a,b,l,d]=front?board:[0,0,w,h]
    const svg=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;pointer-events:none" role="img" aria-label="${front?'Лицевая сторона':'Фрагмент оборота'} · карта по фотографии ${num(frameNo)}">
      <defs>
       <linearGradient id="pmSteel" x2="0" y2="1"><stop stop-color="#d9e7e6"/><stop offset=".48" stop-color="#a9bcbf"/><stop offset="1" stop-color="#638497"/></linearGradient>
       <linearGradient id="pmBoard" x2=".8" y2="1"><stop stop-color="${front?'#78502f':'#1a584a'}"/><stop offset="1" stop-color="${front?'#442c20':'#11302e'}"/></linearGradient>
       <pattern id="pmGrid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 0H80M0 0V80" stroke="#edf9d9" stroke-opacity=".14" stroke-width="2"/></pattern>
      </defs>
      <rect x="${a}" y="${b}" width="${l}" height="${d}" rx="14" fill="url(#pmBoard)" stroke="#c5d4ba" stroke-width="3"/>
      <rect x="${a}" y="${b}" width="${l}" height="${d}" rx="14" fill="url(#pmGrid)"/>
      <g stroke="#e6eddf" stroke-opacity=".34" font-family="monospace" font-weight="600">
      ${points.slice().sort((u,v)=>v.w*v.d-u.w*u.d).map(p=>symbol(p,front)).join('')}</g></svg>`
    paper.innerHTML=svg
  }

  function mark(){
    for(const el of paper.querySelectorAll('.point')){
      const active=el.dataset.id===current?.id
      el.classList.toggle('selected',active)
      el.style.borderColor=active?'':tones[el.dataset.confidence]
      el.setAttribute('aria-pressed',String(active))
    }
  }

  function draw(){
    paper.style.transform=`translate(${x}px,${y}px) scale(${scale})`
    paper.style.setProperty('--inv',1/scale)
  }

  function fitMap(aim=false){
    if(mode==='3d'){
      if(aim&&current)view?.focus(current.id,true)
      else view?.reset()
      return
    }
    if(!bounds||!host.clientWidth||!host.clientHeight)return
    const p=aim&&points.find(t=>t.id===current?.id)
    if(aim&&!p&&current){
      const back=DB.back.some(t=>t.id===current.id)
      setMode(back?'back':'front',back?current.photo:4)
      if(points.some(t=>t.id===current.id))fitMap(true)
      return
    }
    const [a,b,w,h]=bounds
    const top=mode==='front'?108:126
    const cw=host.clientWidth,ch=host.clientHeight
    const tools=mode==='archive'?0:host.parentElement.querySelector('.zoom').offsetWidth
    const rw=Math.max(90,cw-38-tools),rh=Math.max(90,ch-top-42)
    base=Math.min(rw/w,rh/h)
    const goal=p?Math.min(rw/(p.w*2.8),rh/(p.d*2.8),6):base
    scale=Math.max(base,goal)
    x=(cw-tools)/2-(p?p.x:a+w/2)*scale
    y=top+rh/2-(p?p.y:b+h/2)*scale
    draw()
  }

  function load(m,n){
    const front=m==='front',vectors=front&&DB.public
    const archive=m==='archive'&&!vectors
    const frames=archive?DB.photos.map(t=>t.id):front?[4]:[...new Set(DB.back.map(t=>t.photo))].sort((a,b)=>a-b)
    frameNo=frames.includes(+n)?+n:!archive&&DB.back.some(p=>p.id===current?.id)&&frames.includes(current.photo)?current.photo:frames[0]
    const info=DB.photos?.find(i=>i.id===frameNo),wide=[17,20,21,35].includes(frameNo)
    const w=info?.width||(wide?2560:1920),h=info?.height||(wide?1920:2560)
    points=front?DB.front:archive?[]:DB.back.filter(p=>p.photo===frameNo)
    get('frameTools').hidden=front
    picker.replaceChildren(...frames.map(i=>new Option(archive?`Фото ${num(i)} · ${frames.indexOf(i)+1}/${frames.length}`:`Фрагмент ${num(i)} · ${DB.back.filter(p=>p.photo===i).length} поз.`,i)))
    picker.value=String(frameNo)
    get('modeHint').textContent=archive?`Фото ${num(frameNo)} · ${w} × ${h}`:`${front?'Лицевая':'Оборот'} · ${vectors?'карта':'фото'} ${num(frameNo)}`
    get('hint').textContent=archive?'Перетаскивайте фото · Колесо для масштаба':`${points.length} поз. · ${vectors?'Условные контуры · ':''}Нажмите на точку · Колесо для масштаба`
    Object.assign(paper.style,{width:w+'px',height:h+'px',boxShadow:vectors?'none':''})
    paper.replaceChildren()
    bounds=front?board:[0,0,w,h]
    if(vectors){
      vector(front,w,h)
      if(!front&&points.length){
        const a=Math.min(...points.map(p=>p.x-p.w/2))-55,b=Math.min(...points.map(p=>p.y-p.d/2))-55
        bounds=[a,b,Math.max(...points.map(p=>p.x+p.w/2))+55-a,Math.max(...points.map(p=>p.y+p.d/2))+55-b]
      }
    }else{
      const img=new Image()
      img.alt='Исходный снимок '+num(frameNo)
      img.draggable=false
      img.src=info.file
      paper.append(img)
    }
    // Мелкие детали получают приоритет над пересекающимися крупными корпусами.
    for(const p of points.slice().sort((u,v)=>v.w*v.d-u.w*u.d)){
      const el=document.createElement('button')
      el.type='button';el.className='point';el.dataset.id=p.id;el.dataset.confidence=p.confidence
      const size=Math.min(30,Math.max(12,Math.min(p.w,p.d)*.55))
      const diameter=`clamp(calc(6px * var(--inv)), ${size}px, calc(20px * var(--inv)))`
      Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:diameter,height:diameter})
      el.title=p.id+' · '+p.name
      el.setAttribute('aria-label',el.title)
      const hit=document.createElement('span')
      Object.assign(hit.style,{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:p.w+'px',height:p.d+'px'})
      el.append(hit)
      paper.append(el)
    }
    mark()
    fitMap()
  }

  function zoom(factor,cx=host.clientWidth/2,cy=host.clientHeight/2){
    if(mode==='3d'){view?.zoom(factor>1 ? .77 : 1.3);return}
    const next=Math.max(base*.65,Math.min(Math.max(8,base*3),scale*factor))
    x=cx-(cx-x)*next/scale
    y=cy-(cy-y)*next/scale
    scale=next
    draw()
  }
  get('plus').onclick=()=>zoom(1.3)
  get('minus').onclick=()=>zoom(1/1.3)
  get('fit').onclick=()=>fitMap()
  get('aim').onclick=()=>fitMap(true)
  picker.onchange=()=>setMode(mode,+picker.value)
  host.addEventListener('wheel',e=>{
    e.preventDefault()
    const r=host.getBoundingClientRect()
    zoom(Math.exp(-Math.max(-200,Math.min(200,e.deltaY*(e.deltaMode?16:1)))*.002),e.clientX-r.left,e.clientY-r.top)
  },{passive:false})
  const fingers=new Map()
  host.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button'))return
    fingers.set(e.pointerId,[e.clientX,e.clientY])
    host.setPointerCapture(e.pointerId)
  }
  host.onpointermove=e=>{
    const old=fingers.get(e.pointerId)
    if(!old)return
    fingers.set(e.pointerId,[e.clientX,e.clientY])
    if(fingers.size===2){
      const [u,v]=[...fingers].find(([k])=>k!==e.pointerId)[1],r=host.getBoundingClientRect()
      zoom(Math.hypot(e.clientX-u,e.clientY-v)/Math.max(1,Math.hypot(old[0]-u,old[1]-v)),u-r.left,v-r.top)
    }else{x+=e.clientX-old[0];y+=e.clientY-old[1];draw()}
  }
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>fingers.delete(e.pointerId)
  if(window.ResizeObserver)new ResizeObserver(()=>{if(bounds&&mode!=='3d'&&host.clientWidth)fitMap()}).observe(host)
  return {load,mark,fitMap}
})()
function loadFrame(m,n){photoMap.load(m,n)}
function fit(aim=false){photoMap.fitMap(aim)}
function markPoints(){photoMap.mark()}
