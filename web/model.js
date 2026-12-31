// Relative coordinates, 1 unit = 1 pixel in the reference photograph, not a physical mm.
function boardView(host,parts,select) {
  const T=THREE,scene=new T.Scene(),root=new T.Group()
  const camera=new T.PerspectiveCamera(31,1,25,18000)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setPixelRatio(Math.min(2,devicePixelRatio)); renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.09
  const canvas=renderer.domElement
  canvas.addEventListener('webglcontextlost',()=>{ if(!host.hidden)setMode('front'); $('[data-mode="3d"]').disabled=true })
  host.append(canvas)
  const controls=new T.OrbitControls(camera,canvas)
  controls.minDistance=570;controls.maxDistance=8500;controls.maxPolarAngle=Math.PI*.91
  controls.screenSpacePanning=true
  // Studio lights
  const fill=new T.DirectionalLight(0xcde7ff,2);fill.position.set(350,520,-540);scene.add(fill)
  const lower=new T.DirectionalLight(0xd4f7ff,2.3);lower.position.set(50,-600,150);scene.add(lower)
  scene.environmentIntensity=.84
  const sun=new T.DirectionalLight(0xffeddb,2.2)
  sun.position.set(-1200,2400,1300);scene.add(root,sun,new T.HemisphereLight(0xe5f4ff,0x604830,.72))
  const mats={}
  function mat(col,metal=0,rough=.52){
    if(typeof col!=='string')return col
    return mats[col+metal+rough]??=new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough})
  }
  const steel=mat('#bfc8ce',.52,.29), tin=mat('#dfddd2',.45,.42),copper=mat('#cb6722',.38,.27)
  const black='#15181b',ivory='#fff0cb',cream='#f4ce78',carbon='#302f30'
  function mesh(g,geo,c,x,y,z){
    const obj=new T.Mesh(geo,mat(c));obj.position.set(x,y,z);g.add(obj);return obj
  }
  function box(g,c,x,y,z,w,h,d,r=0){
    return mesh(g,r?new T.RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z)
  }
  function cyl(g,c,x,y,z,r,h,axis='y',seg=28){
    const m=mesh(g,new T.CylinderGeometry(r,r,h,seg),c,x,y,z)
    if(axis==='x')m.rotation.z=Math.PI/2
    if(axis==='z')m.rotation.x=Math.PI/2
    return m
  }
  function surface(w,h,paint) {
    const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h
    paint(cvs.getContext('2d'))
    const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
    return new T.MeshStandardMaterial({map:tex,roughness:.7})
  }
  function label(g,s,x,y,z,w,d){
    const m=surface(256,64,c=>{
      c.fillStyle='#ede3c8';c.fillRect(0,0,256,64);c.fillStyle='#342f23';c.font='bold 32px monospace';c.textAlign='center';c.fillText(s,128,43,238)
    })
    mesh(g,new T.PlaneGeometry(w,d),m,x,y,z).rotation.x=-Math.PI/2
  }
  const substrate=surface(1740,1710,c=>{
    c.fillStyle='#97572e';c.fillRect(0,0,1740,1710);c.translate(-92,-475)
    c.lineWidth=12;c.strokeStyle='#f5dfbd';c.strokeRect(113,495,1690,1670)
    c.beginPath()
    for(const [x,y] of [[100,631],[890,631],[990,667],[990,1292],[1050,1292],[1050,1460],[1260,1460],[1260,1815],[1110,1815],[1110,2155]]) c.lineTo(x,y)
    c.stroke();c.lineWidth=2
    for(const a of parts){
      const {x,y,w,d,id}=a
      if(a.kind==='jumper')continue
      c.strokeRect(x-w/2-5,y-d/2-5,w+10,d+10)
      c.fillStyle='#ffeccc';c.font='bold 13px monospace';c.fillText(id,x-w/2,y+d/2+18)
    }
    // Bake contact shadows into the synthetic substrate, leaving the photographs untouched.
    c.save()
    for(const a of parts){
      if(['jumper','pad'].includes(a.kind))continue
      c.shadowColor='rgba(28,13,6,.64)'
      c.shadowBlur=Math.min(26,a.h*.16)
      c.shadowOffsetX=Math.min(19,a.h*.1);c.shadowOffsetY=-Math.min(31,a.h*.15)
      c.fillStyle='#53351c'
      c.beginPath()
      if(a.kind==='cap'&&a.w===a.d)c.arc(a.x,a.y,a.w*.45,0,7)
      else c.rect(a.x-.46*a.w,a.y-.46*a.d,.92*a.w,.92*a.d)
      c.fill()
    }
    c.restore()
    c.fillStyle='#ffeccc';c.font='bold 28px monospace'
    c.fillText('PB4-DYI  /  BN44-00442C',172,545);c.fillText('Vs',1200,617);c.fillText('Va',1745,1260)
    c.font='bold 19px monospace';c.fillText('DONG YANG E.P',1075,1232);c.fillText('MICOM CHECK',1500,2035)
    for(const [x,y] of [[145,517],[1060,510],[1781,2142],[157,842],[1580,825],[1406,1304],[1760,1935]]){
      c.fillStyle='#dfbc91';c.beginPath();c.arc(x,y,26,0,7);c.fill()
      c.fillStyle='#352926';c.beginPath();c.arc(x,y,14,0,7);c.fill()
    }
  })
  const base=box(root,'#764429',0,-11,0,1740,22,1710,8)
  const top=mesh(root,new T.PlaneGeometry(1740,1710),substrate,0,.3,0);top.rotation.x=-Math.PI/2
  const groups={},picks=[]
  for(const a of parts){
    const {id,w,d,h,kind:k}=a, g=new T.Group()
    g.name=id;g.position.set(a.x-962,1,a.y-1330);root.add(g);groups[id]=g
    if(k==='cap'){
      const lying=d>w*1.35,ax=lying?'z':'y',len=lying?d:h,y=lying?w*.5:h*.5
      cyl(g,id==='CS850'?'#007e4b':black,0,y,0,w*.5,len,ax,40)
      cyl(g,tin,0,lying?y:h,lying?-len*.50:0,w*.43,4,ax)
      if(lying) {
        for(let j=-1;j<2;j++) box(g,'#f1e5cb',0,w,j*d*.24,w*.46,2,4)
        label(g,id==='CS850'?id:'100µF 500V',0,w+2,0,w*.86,w*.23)
      } else for(let j=0;j<3;j++)box(g,'#79828b',0,h+2.1,0,w*.75,1,1.8).rotation.y=j*Math.PI/3
    }else if(k==='heatsink'){
      box(g,tin,0,10,0,w,15,d)
      for(let j=0;j<6;j++)box(g,steel,(j-2.5)*(w-8)/5,h/2,0,7,h,d)
      box(g,tin,-w*.36,h*.48,0,9,h*.95,d)
      if(id==='H/S801S'){
        box(g,tin,0,h+2,0,w,7,d,3)
        label(g,'BN44-00442C',0,h+7,0,w*.89,37)
      }
      for(let j=-1;j<2;j++)cyl(g,steel,-w/2,h*.47,d*.32*j,14,12,'x',12)
    }else if(k==='transformer'||id.startsWith('LP80')){
      box(g,carbon,0,h*.47,0,w,h*.8,d,11)
      box(g,'#151516',0,h*.73,0,w*.88,h*.22,d*.86,12)
      box(g,cream,0,h*.75,0,w*.6,h*.62,d*.56,22)
      if(id==='F-14')for(let t=-4;t<=4;t++)box(g,copper,-w*.2+t*7,h*1.06,0,5,7,d*.42,2)
      if(id==='TM801S')for(let t=-4;t<=4;t++)box(g,'#e8c16b',t*12,h*1.06,0,1,2,d*.43)
      if(id.startsWith('LP'))box(g,ivory,0,h*.55,0,w*.44,h*.92,d,9)
      else {
        for(const s of [-1,1])box(g,carbon,0,h*.65,s*d*.39,w,h*.7,d*.19,8)
        if(id==='F-14')box(g,carbon,0,h*.94,0,w*.33,h*.26,d*.84)
      }
      if(id.startsWith('LP'))label(g,id,0,h*1.02,0,w*.42,w*.15)
    }else if(k==='coil'){
      const r=Math.min(w,d)
      mesh(g,new T.TorusGeometry(.322*r,.15*r,14,52),carbon,0,h/2,0).rotation.x=Math.PI/2
      for(let j=0;j<32;j++){
        const t=j*Math.PI/16
        const turn=mesh(g,new T.TorusGeometry(r*.165,r*.023,6,14),copper,r*.32*Math.cos(t),h/2,r*.32*Math.sin(t))
        turn.rotation.y=-t;turn.scale.y=1.5
      }
    }else if(k==='connector'){
      if(id==='CN800S'){
        box(g,steel,0,h/2,0,w,h,d,10);box(g,black,0,h/2,0,w*.91,h+5,d*.89,16)
        for(const s of [-1,0,1])box(g,tin,w*(s?-.1:.18),h+10,d*.24*s,23,18,7)
      }else{
        box(g,ivory,0,6,0,w,12,d)
        for(const s of [-1,1]){
          box(g,ivory,(w-6)/2*s,h/2,0,6,h,d);box(g,ivory,0,h/2,(d-6)/2*s,w,h,6)
        }
        const n=id==='CN801'?12:6
        for(let j=0;j<n;j++){const t=(j+.5)/n-.5;box(g,tin,w>d?t*w:0,h*.49,d>w?t*d:0,6,h*.86,6)}
      }
    }else if(k==='jumper'||k==='fuse'||k==='resistor'||k==='diode'){
      const ax=w>d?'x':'z',l=Math.max(w,d),r=Math.min(w,d)*.47
      cyl(g,tin,0,r+5,0,3,l,ax,8)
      if(k!=='jumper'){
        cyl(g,k==='fuse'?ivory:k==='diode'?carbon:'#9f4434',0,r+5,0,r,l*.72,ax)
        for(const s of [-1,1])cyl(g,k==='resistor'?'#e9b347':steel,ax==='x'?l*.24*s:0,r+5,ax==='z'?l*.24*s:0,r+1,Math.max(3,l*.07),ax)
      }
    }else if(k==='disc'){
      cyl(g,id==='VX801S'?'#006846':'#1277ad',0,h*.6,0,Math.max(w,d)*.46,Math.min(w,d),w>d?'z':'x')
    }else if(k==='pad'){
      cyl(g,steel,0,3,0,Math.min(w,d)*.42,5)
    }else if(k==='pot'){
      box(g,ivory,0,h/2,0,w,h,d,4);cyl(g,tin,0,h,0,w*.35,6);box(g,black,0,h+3,0,w*.6,2,4)
    }else{
      const col=id==='SH801S'?steel :id==='F-15'||id==='CX802S'?'#315aad':id==='CP801S'?ivory:/^C/.test(id)?'#a83d27':/^R/.test(id)?ivory:carbon
      box(g,col,0,h/2,0,w,h,d,Math.min(w/6,5))
      if(id==='SH801S')for(let j=0;j<7;j++)for(let n=0;n<3;n++)cyl(g,carbon,0,h*.27+n*h*.24,(j-3)*d*.136,10,w+2,'x',10)
    }
    g.children.forEach(o=>{o.userData.ref=id;picks.push(o)})
  }
  // Four detachable harnesses. Lead colours identify the virtual endpoints only.
  const cables=new T.Group(),looms={}
  scene.add(cables)
  for (const [id,key,colour,dx,dz] of [
    ['CN800S','ac','#272c34',-1,0],['CN801','cn801','#2ba6b2',1,0],
    ['CN802','cn802','#cc9255',0,1],['CN804','cn804','#db6845',-1,0]]){
    const plug=new T.Group(),a=parts.find(p=>p.id===id),power=key==='ac'
    if(!a)continue
    looms[key]=plug;cables.add(plug);plug.name=id+' loom'
    plug.position.copy(groups[id].position);plug.position.y+=a.h
    box(plug,power?black:'#dacdaf',0,27,0,a.w*.91,56,a.d*.88,6)
    const n=power?1:(id==='CN801'?12:6)
    for(let i=0;i<n;i++){
      const off=(i-(n-1)/2)*Math.min(17,Math.max(a.w,a.d)*.8/n),x=dz*off,z=dx*off
      const pts=[[x,42,z],[x,145,z],[x+dx*135,218,z+dz*135],[x+dx*360,170,z+dz*360],[x+dx*690,50,z+dz*690],[x+dx*1200,-45,z+dz*1200]]
      const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q)))
      mesh(plug,new T.TubeGeometry(curve,22,power?37:6.6,9,false),power||i%3?black:colour,0,0,0)
    }
    box(plug,colour,0,71,0,a.w*.86,15,a.d*.86,4)
    plug.children.forEach(m=>{m.userData.ref=id})
  }
  cables.visible=false
  const layers=addBoardLayers({T,root,groups,picks,parts,mesh,mat,box,top,base,cables,looms})
  let isBench=false
  const highlight=new T.Box3Helper(new T.Box3(),0x36ffcd)
  highlight.material.depthTest=false;highlight.material.transparent=true;highlight.renderOrder=10
  scene.add(highlight)
  let current,down,frame
  function draw(){
    if(frame)return
    frame=requestAnimationFrame(()=>{
      frame=0;renderer.render(scene,camera)
      const v=highlight.box.getCenter(new T.Vector3()).project(camera)
      const tag=host.querySelector('.tag')
      if(tag){tag.style.left=(v.x+1)*50+'%';tag.style.top=(1-v.y)*50+'%';tag.hidden=isBench||!highlight.visible||!current||Math.abs(v.x)>.98||Math.abs(v.y)>.98}
    })
  }
  function reset(){
    controls.target.set(0,0,0)
    camera.position.set(-580,3360,1980).multiplyScalar(Math.max(1,1.24/camera.aspect))
    controls.update();draw()
  }
  function flip(toBack=camera.position.y>=0){
    controls.target.set(0,0,0)
    camera.position.set(-260,toBack?-3600:3600,1550).multiplyScalar(Math.max(1,1.2/camera.aspect))
    controls.update();draw()
  }
  function resize(){if(host.clientWidth&&host.clientHeight){
    camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);draw()
  }}
  function focus(id,zoom=false){
    current=groups[id];highlight.visible=!!current&&current.parent.visible&&!isBench
    const rear=layers.category[id]==='smd'
    if(current&&!isBench&&rear!==(camera.position.y<0)&&zoom)flip(rear)
    root.updateMatrixWorld(true)
    if(current){
      highlight.box.setFromObject(current).expandByScalar(9)
      if(zoom){current.getWorldPosition(controls.target);camera.position.copy(controls.target).add(new T.Vector3(-110,rear?-500:850,rear?150:570));controls.update()}
    }
    draw()
  }
  controls.addEventListener('change',draw)
  canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
  canvas.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
    const b=canvas.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},camera)
    const wires=cables.visible?cables.children.filter(p=>p.visible).flatMap(p=>p.children):[]
    const enabled=picks.filter(o=>o.parent.parent.visible)
    const hit=ray.intersectObjects([...enabled,...wires,...(base.visible?[base]:[])],false)[0]
    if(hit?.object.userData.ref)select(hit.object.userData.ref)
  })
  layers.bind(()=>focus(current?.name),flip)
  new ResizeObserver(resize).observe(host);resize();reset()
  function harness(config){
    isBench=!!config;layers.apply(isBench)
    if(isBench)cables.visible=true
    for(const [key,plug] of Object.entries(looms))plug.visible=!config||!!config[key]
    highlight.visible=!config&&!!current
    draw()
  }
  return {focus,reset,resize,harness,flip,zoom(factor){
    camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update();draw()
  },exportGLB:async()=>{
    const rel=root.clone()
    if(cables.visible)rel.add(cables.clone())
    rel.scale.setScalar(1/1740)
    rel.userData={units:'Relative only. Board width normalized to one. No measured dimensions.',source:'Photo 04. Illustrative component envelope model.'}
    return new T.GLTFExporter().parseAsync(rel,{binary:true})
  }}
}
