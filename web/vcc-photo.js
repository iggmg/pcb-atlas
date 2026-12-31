// Координаты рамок в исходных пикселях снимков до масштабирования.
const vccPhotoEntries = {
    'B-022':[20,844,902,267,366,'UCC28061','Контроллер корректора мощности. В рамке весь корпус SOIC-16 вместе с выводами.'],
    CP815:[20,1660,880,137,201,'Надпись CP815','Обозначение электролитического конденсатора со стороны пайки. Номинал на этом снимке не виден.'],
    RP839:[20,1734,1088,173,73,'2R20 · 2,2 Ом','Чип-резистор возле надписи JP814. Код на корпусе указывает сопротивление.'],
    JP814:[20,1818,901,82,175,'Надпись JP814','Обозначение перемычки возле RP839. Сама перемычка находится на другой стороне платы.'],
    DM807:[20,1562,511,126,367,'Диод DM807','Видны символ диода и область пайки. Корпус скрыт. По фото нельзя подтвердить связь с JP814.'],
    QM801:[34,1067,243,134,102,'Транзистор QM801','Корпус рядом с надписью QM801. Тип транзистора и назначение выводов не установлены.'],
    PCM802S:[17,1501,437,276,132,'Оптопара PCM802S','Один из четырёх соседних корпусов. Модель оптопары и назначение канала не установлены.'],
    CM806:[17,1168,354,156,138,'Надпись CM806','Обозначение конденсатора возле DM805 со стороны пайки. Связь с CP815 по снимку установить нельзя.'],
    QM858:[17,1315,1271,165,165,'Код D4184','Видна маркировка корпуса. Привязка этого ключа к позиции QM858 предположительная.'],
    CN801:[1,682,933,495,825,'Разъём CN801','Справа — таблица сигналов, строки 1–12 сверху вниз. Контакты закрыты жгутом.']
}
function vccPhoto(id) {
  if (!Object.hasOwn(vccPhotoEntries,id)) return ''
  const [n,x,y,w,h,title,description]=vccPhotoEntries[id]
  const frame=String(n).padStart(2,'0'), label=id==='QM858'?'QM858?':id
  const photo=DB.photos?.find(p=>p.id===n)
  if (!photo?.file || !(photo.width>=x+w && photo.height>=y+h))
    return `<figure class="vcp"><figcaption>${label} · Кадр ${frame} недоступен</figcaption></figure>`
  const url=String(photo.file).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  const size=Math.max(w,h)*2.16, k=Math.min(w,h)*.21
  const brackets=[0,1].flatMap(i=>[0,1].map(j=>
    `M${x+i*w} ${y+j*h}h${i?-k:k} M${x+i*w} ${y+j*h}v${j?-k:k}`)).join(' ')
  const alt=`${label} · ${title} · Кадр ${frame}`
  // При увеличении читаем шелкографию или код корпуса слева направо.
  const turn=({'B-022':-90,CP815:-90,RP839:180,JP814:-90,DM807:-90,QM801:180,PCM802S:90,CM806:180})[id]||0
  return `<figure class="vcp${id==='QM858'?' vcp-uncertain':''}">
    <div class="vcp-stage" style="--vcp-turn:${turn}deg">
      <svg role="img" aria-label="${alt}" viewBox="${x+(w-size)/2} ${y+(h-size)/2} ${size} ${size}" preserveAspectRatio="xMidYMid meet">
        <image href="${url}" width="${photo.width}" height="${photo.height}"/>
        <path d="M0 0H${photo.width}V${photo.height}H0Z M${x} ${y}h${w}v${h}h-${w}Z" fill="#03101d" fill-rule="evenodd" opacity=".38"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" vector-effect="non-scaling-stroke" fill="none" stroke="currentColor"/>
        <path d="${brackets}" vector-effect="non-scaling-stroke" fill="none" stroke="#081921" stroke-width="5" stroke-linecap="square"/>
        <path d="${brackets}" vector-effect="non-scaling-stroke" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/>
      </svg>
      <span>${label}</span><span>Кадр ${frame} · ${n===1?'лицо':'оборот'}</span>
      ${turn?`<small>${turn<0?'↶':'↷'} ${Math.abs(turn)}°</small>`:''}
    </div>
    <figcaption><strong>${title}</strong> ${description}</figcaption>
    <div class="vcp-actions">
      <label><input type="checkbox" aria-label="Увеличить фрагмент ${label}"><span>＋ Увеличить</span><span>− Уменьшить</span></label>
      <a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Открыть весь кадр ${frame} в новой вкладке">Открыть кадр ↗</a>
    </div>
  </figure>`
}
if(typeof module !== 'undefined' && module.exports) module.exports=vccPhotoEntries
