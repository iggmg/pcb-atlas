// Рамки и выноски на исходных кадрах. Все координаты берутся до масштабирования.
function guideFigure(key){
  const fg='#eef9ff',mint='#61f5d3',gold='#ffc06f',slate='#afc4d2'
  const text=(x,y,s,size=12,color=fg,anchor='start',family='mono',weight=600)=>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" class="gf-${family}">${s}</text>`
  const box=(x,y,w,h,c,r=4,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}"/>`
  const wire=(d,c,n=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"/>`
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  if(key==='loads'){
    const layout=small=>{
      const w=small?342:618,left=small?94:174,right=small?187:339
      const items=[
        ['CN801','Основная плата','A5V · B5V · B15V',mint],
        ['CN802','Логика панели','B5V · VS_ON','#7ec5ff'],
        ['CN804','Питание панели','Vs · Va · B15V',gold]
      ]
      return `<svg class="${small?'gf-narrow':'gf-wide'}" viewBox="0 0 ${w} 288" aria-hidden="true">
        ${box(9,26,left-9,236,'#163832',9,'#458e7e')}
        ${[40,248].map(y=>circle(21,y,4,'#98a98a')+circle(21,y,2.5,'#182627')).join('')}
        ${text(left/2+4,91,'БП',small?23:28,mint,'middle','sans',750)}
        ${text(left/2+4,111,'PB4-DYI',small?11:14,fg,'middle')}
        ${Array.from({length:2},(_,i)=>{
          const x=small?22:44,r=small?18:30
          return box(x+i*(r+5),141,r,39,'#0c2826',4,'#44897a')+box(x+3+i*(r+5),147,r-6,25,'#286354',3)
        }).join('')}
        ${wire(`M${left*.26} 186v15h${left*.38}v16M${left*.42} 186v8h${left*.32}v23`,'#307061',2)}
        ${items.map(([port,name,sub,c],i)=>{
          const y=52+92*i,a=y+(1-i)*11,x=right-4,mid=(left+right)/2
          const cables=[-6,0,6].map(off=>wire(`M${left-1} ${a+off}C${mid} ${a+off} ${mid} ${y+off} ${x} ${y+off}`,c,1.8)).join('')
          return `${cables}
            ${box(left-8,a-17,14,34,'#d8d7c4',3,'#fffbe7')}
            ${[-8,0,8].map(k=>box(left-5,a+k-2,8,4,'#474135',1)).join('')}
            ${box(mid-32,(a+y)/2-12,64,24,'#0b161e',5,c)}
            ${text(mid,(a+y)/2+4,port,13,c,'middle')}
            ${box(right,y-34,w-right-9,68,'#1a2b38',7,'#435666')}
            ${box(right-3,y-15,6,30,c,2)}
            ${text(right+(small?11:20),y-3,name,small?13:18,fg,'start','sans',650)}
            ${text(right+(small?11:20),y+17,sub,small?11:14,c)}
            ${small?'':Array.from({length:3},(_,j)=>box(w-39+j*7,y-15,4,30,'#314856',1)).join('')}`
        }).join('')}
      </svg>`
    }
    return `<figure class="guide-figure gf-net" role="img" aria-label="Связи блока питания. CN801 — основная плата, CN802 — логика панели, CN804 — питание панели. Условная схема жгутов.">${layout(false)}${layout(true)}</figure>`
  }
  const row=(y,h,name,number,c)=>[965,y,164,h,name,number,c]
  const source={
    standby:{id:1,tag:'CN801',x:1047,y:1102,cx:111,cy:135,scale:.67,
      boxes:[row(1077,49,'A5V','Строка 02',mint)]},
    request:{id:1,tag:'CN801',x:1047,y:1045,cx:111,cy:133,scale:.67,
      boxes:[row(1017,56,'PS_ON','Строка 01',mint)]},
    rails:{id:1,tag:'CN801',x:1047,y:1213,cx:116,cy:44,scale:.49,
      boxes:[row(1189,48,'B15V','№ 04',gold),row(1344,99,'B5V','№ 07, 08',mint),
        row(1495,98,'B15V','№ 10, 11',gold),row(1597,45,'B5V','№ 12',mint)]},
    vcc:{id:20,tag:'PFC',x:977,y:1082,cx:103,cy:139,scale:.56,
      boxes:[[844,902,267,366,'UCC28061','Корпус SOIC-16',gold]]},
    feed:{id:20,tag:'VCC',x:1824,y:815,cx:125,cy:119,scale:.34,
      boxes:[[1562,511,142,367,'DM807','Выводной диод',gold],
        [1818,901,82,175,'JP814','Перемычка',mint],[1734,1088,173,73,'RP839','2R20 · 2,2 Ом',mint]]},
    gates:{id:17,tag:'ВЫХОД',x:1399,y:1352,cx:102,cy:140,scale:.95,
      boxes:[[1315,1271,165,165,'D4184','QM858?',gold]]}
  }[key]
  if(!source)return ''
  const {id,tag,x,y,cx,cy,scale,boxes}=source
  const photo=DB.photos?.find(p=>p.id===id)
  const caption='Кадр '+String(id).padStart(2,'0')+' · '+tag
  const alt=caption+' · '+boxes.map(([, , , ,name,desc])=>name+' — '+desc).join(', ')
  if(!photo)return `<figure class="guide-figure gf-missing">${alt} · Снимок недоступен</figure>`
  const url=String(photo.file).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  const rects=boxes.map(([u,v,w,h,name,desc,color])=>({
    x:cx+(u-x)*scale,y:cy+(v-y)*scale,w:w*scale,h:h*scale,name,desc,color
  }))
  const windows=rects.map(b=>`M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`).join('')
  const marks=rects.map((b,index)=>{
    const a=b.x,r=b.x+b.w,t=b.y,d=b.y+b.h,m=(t+d)/2,c=b.color
    const size=Math.min(11,b.h*.28,b.w*.25)
    const corners=`M${a+size} ${t}H${a}v${size} M${r-size} ${t}H${r}v${size} M${a+size} ${d}H${a}v${-size} M${r-size} ${d}H${r}v${-size}`
    const yLabel=key==='rails'?[m,m,m-6,m+6][index]:m
    const line=`M${r} ${m}H180L191 ${yLabel}H200`
    return `${box(a,t,b.w,b.h,'none',0,'#091420')}
      ${wire(corners,'#0b171c',5)}${wire(corners,c,2.7)}
      ${wire(line,'#0a1920',4)}${wire(line,c,1.6)}${circle(200,yLabel,3,c)}
      ${text(211,yLabel-1,b.name,b.name.length>=8?18:20,c)}
      ${text(211,yLabel+17,b.desc,13,slate,'start','sans',500)}`
  }).join('')
  // Вправо выровнена колонка обозначений. На широком экране слева видно больше того же фото.
  return `<figure class="guide-figure" role="img" aria-label="${alt}">
    <svg viewBox="0 0 325 300" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <image href="${url}" x="${cx-x*scale}" y="${cy-y*scale}" width="${photo.width*scale}" height="${photo.height*scale}"/>
      <path d="M-800 -250H600V600H-800Z${windows}" fill="#041018" opacity=".36" fill-rule="evenodd"/>
      ${box(186,-250,300,850,'#101c25',0)}
      ${wire('M186 -50V350','#37505e')}
      ${marks}
      ${id===1?text(211,282,'НАДПИСИ',10,'#90a6b4'):text(211,282,'ОБОРОТ',10,'#90a6b4')}
    </svg>
    <figcaption>${caption}</figcaption>
  </figure>`
}
