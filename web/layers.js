// Register reverse-side geometry with the front photograph. H includes the reflection.
function addBoardLayers({T,root,groups,picks,parts,mesh,mat,box,top,base,cables,looms}){
  const project=(m,x,y)=>[(m[0]*x+m[1]*y+m[2])/(m[6]*x+m[7]*y+m[8]),(m[3]*x+m[4]*y+m[5])/(m[6]*x+m[7]*y+m[8])]
  const xy=(x,y)=>project(DB.alignment.H,x,y)
  const origin=new Map(DB.registration.frames.map(f=>[f.id,f.H]))
  const w=DB.registration.width,h=DB.registration.height
  const names={top:'Маркировка',front:'Лицевые детали',jump:'Перемычки',sink:'Радиаторы',base:'Текстолит',copper:'Дорожки',pads:'Пайка',smd:'Детали SMD',wire:'Кабели'}
  const defaults=Object.fromEntries(Object.keys(names).map(k=>[k,k!=='wire']))
  const visibility={...defaults}
  const layers={base,top,wire:cables}
  for(const k of ['front','jump','sink','smd']){
    const group=new T.Group()
    root.add(group);layers[k]=group
  }
  const category={}
  for(const p of parts){
    const key={heatsink:'sink',jumper:'jump'}[p.kind]||'front'
    category[p.id]=key;layers[key].add(groups[p.id])
  }
  function foil(path,color,depth){
    const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h
    const ctx=cvs.getContext('2d')
    ctx.fillStyle=color;ctx.fill(new Path2D(path),'evenodd')
    const tex=new T.CanvasTexture(cvs)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    const m=new T.MeshBasicMaterial({map:tex,alphaTest:.4,side:T.DoubleSide,toneMapped:false})
    const plane=new T.PlaneGeometry(1,1,36,36)
    const v=plane.attributes.position,uv=plane.attributes.uv
    for(let j=0;j<v.count;j++){
      const [u,z]=xy(uv.getX(j)*w,(1-uv.getY(j))*h)
      v.setXYZ(j,u-962,0,z-1330)
    }
    plane.computeVertexNormals()
    return mesh(root,plane,m,0,depth,0)
  }
  layers.copper=foil(DB.copper.whole.cu.join(''),'#dfa459',-24)
  layers.pads=foil(DB.copper.whole.pads,'#d4e0de',-26)
  base.material=mat('#204d3b')
  for(const a of DB.back){
    if(a.id==='B-226')continue
    const H=origin.get(a.photo)
    const local=(x,y)=>xy(...project(H,x,y))
    const [x,y]=local(a.x,a.y),[u,v]=local(a.x+a.w,a.y),[s,t]=local(a.x,a.y+a.d)
    const dx=Math.hypot(u-x,v-y),dz=Math.hypot(s-x,t-y)
    const ht=Math.max(3,Math.min(dx,dz)*.47)
    const g=new T.Group()
    g.name=a.id;groups[a.id]=g;category[a.id]='smd';layers.smd.add(g)
    g.position.set(x-962,-27-ht/2,y-1330)
    g.rotation.y=-Math.atan2(v-y,u-x)
    const color=a.kind==='cap'?'#be925a':a.kind==='resistor'?'#20252a':'#171b20'
    box(g,color,0,0,0,dx,ht,dz)
    const n={'B-022':8,'B-165':4,'B-192':7}[a.id]||(a.id.startsWith('PC')?2:0)
    const silver=mat('#d7dce0',.43,.42)
    if(n){
      for(let j=0;j<n;j++){
        const length=Math.max(dx,dz)*((j+.5)/n-.5)
        box(g,silver,dx>dz?length:0,ht*.28,dz>=dx?length:0,dx>dz?dx*.47/n:dx*1.34,ht*.20,dz>=dx?dz*.47/n:dz*1.34)
      }
    }else if(a.kind!=='chip'){
      box(g,silver,0,0,0,dx*(dx>dz?1.17:.88),ht*.73,dz*(dz>=dx?1.17:.88))
    }
    g.children.forEach(m=>{m.userData.ref=a.id;picks.push(m)})
  }
  for(const [k,m] of Object.entries(layers))m.name=names[k]
  let split=0
  function apply(bench=false){
    const cfg=bench?defaults:visibility
    const gap=bench?0:split
    for(const [k,g] of Object.entries(layers))g.visible=cfg[k]
    for(const [key,factor] of Object.entries({top:.04,front:1,jump:.42,sink:1.75,smd:-1.55,copper:-.55,pads:-1.01,wire:1})){
      layers[key].position.y=({top:.3,smd:0,copper:-24,pads:-26}[key]||0)+factor*gap
    }
    if(!bench)for(const g of Object.values(looms))g.visible=true
  }
  const container=$('#layerBox')
  container.innerHTML=`<summary>☷ &nbsp; Слои</summary><div class="layerOptions">${Object.entries(names).map(([k,label])=>`<label class="layer"><input type="checkbox" data-mesh="${k}" ${visibility[k]?'checked':''}>${label}</label>`).join('')}<label class="layer">Разнос<input type="range" min="0" max="360" value="0" id="spread"></label><button class="chip" id="restoreLayers">Собрать плату</button><p class="text">Медь по фото, с пробелами. Разнос условный.</p></div>`
  function bind(update,flip){
    all('[data-mesh]').forEach(el=>el.onchange=()=>{visibility[el.dataset.mesh]=el.checked;apply();update()})
    $('#spread').oninput=e=>{split=+e.target.value;apply();update()}
    $('#restoreLayers').onclick=()=>{Object.assign(visibility,defaults);split=0;$('#spread').value=0;all('[data-mesh]').forEach(el=>el.checked=visibility[el.dataset.mesh]);apply();update();flip(false)}
    $('#flipBoard').onclick=()=>flip()
  }
  apply()
  return {bind,apply,layers,category}
}
