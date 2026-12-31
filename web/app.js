
let observations={...C.observations},stage=3,fault='none',journal=[]
try{journal=JSON.parse(localStorage.getItem('pcb-lab-v1')||'[]')}catch{}
const article=$('#content')
const headline=(k,title,lead)=>`<div class="head"><div class="micro">КОНТУР &nbsp; / &nbsp; ${k}</div><h1>${title}</h1><p>${lead}</p></div>`
function navigate(to,id){
 if(page==='bench')benchLeave()

 page=to
 if(location.hash!=='#'+to)history.replaceState(null,'','#'+to)
 $('#map').hidden=to!=='map';article.hidden=to==='map';window.scrollTo(0,0)
 all('nav button').forEach(a=>a.classList.toggle('on',a.dataset.page===to))
 const active=$('nav button.on')
 if(active)active.closest('nav').scrollLeft=active.offsetLeft-(active.closest('nav').clientWidth-active.clientWidth)/2
 if((to==='map'||to==='bench')&&!view&&mode==='3d')setMode('3d')
 if(to==='map'){view?.resize();return}
 if(to==='meter'){meterPage()
   if(id==='bench'){const e=$('#dmm-state');e.value='bench';e.dispatchEvent(new Event('change',{bubbles:true}))}
   if(['A5V','B5V','B15V'].includes(id)){
     const e=$('#dmm-state');e.value='record';e.dispatchEvent(new Event('change',{bubbles:true}))
     article.querySelector('[data-meter-rail="'+id+'"]').click()
     if(!$('#dmm-ref-toggle').hidden)$('#dmm-ref-toggle').click()
     history.replaceState(null,'','#meter/'+id)
   }
   if(id==='CN802')article.querySelector('[data-meter-job="CN802"]')?.click()
 }
 if(to==='bench')benchPage()
 if(to==='panorama')panoramaPage(id)
 if(to==='copper')copperPage()
 if(to==='schematic')schematicPage(id)
 if(to==='trace')tracePage()
 if(to==='logic')logic()
 if(to==='case')diagnosis()
 if(to==='log')logbook()
 if(to==='info')info()
}
function diagnosis(){
 article.innerHTML=headline('01 · ПРОТОКОЛ','Не включается после выключения',C.summary)+`
 <div class="layout"><section>
 <div class="card"><div class="line"><h2>Питание контроллера PFC</h2>${button('B-022','UCC28061')}</div>
 <div class="meter"><strong>0,6 В</strong><span>VCC · вывод 12<br>реле включено</span><div class="bar"></div><div class="line text"><span>0 В</span><span>Порог старта 11,5–13,5 В</span><span>16 В</span></div></div>
 <p>Записанное значение ниже порога запуска. Мультиметр мог пропустить короткий импульс. Пока неизвестно, отсутствует ли подача питания или линия проседает под нагрузкой.</p>
 <div class="tools"><button class="primary" data-page="trace">Разобрать цепь VCC ↗</button><button class="chip" data-measure="B5V">B5V на мультиметре ↗</button><a href="docs/BN44-00442C-service.pdf" download>Заявка мастеру · PDF ↓</a></div><div class="path"><span>Связи</span>${button('DM807')}<b>┄?</b>${button('JP814')}<b>→</b>${button('RP839')}<b>→</b>${button('B-022','VCC · 12')}</div>
 <p>От JP814 через RP839 до VCC есть данные прозвонки. Связь катода DM807 с JP814 видна предположительно на кадрах 20 и 37. Данные по соседнему диоду сюда не относятся.</p></div>
 <div class="card"><h2>Что проверять в сервисе</h2>
 <ol><li>После подтверждения безопасного состояния восстановить обе стороны DM807, узел JP814 и цепи CP815 по плате. Отделить обрыв подачи от утечки по VCC.</li><li>Восстановить связь CM806, PCM802S и QM801 с питанием контроллера. Не переносить топологию с BN44-00508B.</li><li>Разделить команды включения B5V и B15V и запуск PFC. Сопоставить во времени VCC, разрешение и управление ключами. Общая блокировка пока гипотеза.</li><li>До подмены БП проверить жгуты и нагрузки основной платы, X/Y и адресации. Затем сравнить со штатным эквивалентом. Прежняя перегрузка возможна, текущий сбой повторился и без плат ТВ.</li></ol>
 <div class="tools">${['CM806','PCM802S','QM801','CM869','QM858','CP815'].map(id=>button(id)).join('')}</div></div>
 </section><section class="card"><div class="line"><h2>Разбор запуска</h2><button class="chip" id="restore">Из протокола</button></div><p class="text">Смените наблюдение, чтобы проверить другую версию. Исходные записи сохраняются.</p>
 ${Object.entries(B.questions).map(([k,v])=>`<label class="row">${v[0]}<select data-obs="${k}">${options(v.slice(1))}</select></label>`).join('')}
 <div id="verdict"></div></section></div>
 <div class="card"><h2>Все записи протокола</h2><p>${C.source}</p><div class="scroll"><table><thead><tr><th>Узел</th><th>Режим</th><th>Записано</th><th>Трактовка</th></tr></thead><tbody>${C.measurements.map(([id,key,state,val,why])=>`<tr><td>${button(id,key)}</td><td>${state}</td><td class="mono">${val}</td><td>${why}</td></tr>`).join('')}</tbody></table></div></div>`
 const refresh=()=>{
   const v=M.diagnose(observations)
   $('#verdict').innerHTML=`<div class="block"><div class="kicker">По выбранным наблюдениям</div><h2>${v.title}</h2><p>${v.detail}</p><p>${v.next}</p>${button(v.id)}</div>`
 }
 all('[data-obs]').forEach(el=>{el.value=observations[el.dataset.obs]||0;el.onchange=()=>{observations[el.dataset.obs]=+el.value;refresh()}})
 $('#restore').onclick=()=>{observations={...C.observations};diagnosis()};refresh()
}
function logic(){
 article.innerHTML=headline('02 · СИМУЛЯТОР','Последовательность запуска','Упрощённая модель по родственным блокам и подписям контактов. Времена и блокировки этого экземпляра требуют подтверждения.')+`
 <div class="card"><div class="layout"><label>Этап запуска<select id="stageSelect">${options(B.stages)}</select></label><label>Модель отказа<select id="faultSelect">${options(B.faults)}</select></label></div>
 <div id="flow"></div><div id="outputs"></div><p id="simInfo"></p></div>
 <div class="layout"><section class="card"><h2>Проверка гипотезы PFC</h2><p>У UCC28061 включение и отключение происходят при разных напряжениях. Измените VCC, чтобы увидеть неопределённость между порогами.</p><input aria-label="VCC" type="range" min="0" max="21" step="0.1" value="0.6" id="vcc"><h2 id="threshold"></h2><p>Порог включения 11,5 / 12,6 / 13,5 В. Отключение 9,5 / 10,35 / 11,5 В. Прохождение порога не гарантирует генерацию.</p><a href="${C.ti}#page=4">Texas Instruments · стр. 4 ↗</a></section>
 <section class="card"><h2>Энергия накопителей</h2><p>Фото 37 согласуется с параллельным соединением CP805S и CP806S по 100 мкФ. При такой схеме E = ½ × 200 мкФ × U². Это оценка, не индикатор безопасного состояния.</p><input aria-label="Напряжение шины" id="bus" type="range" min="0" max="450" value="316"><h2 id="energy"></h2><p>500 В на корпусе — предел компонента. Фактический заряд здесь не измеряется.</p>${button('CP805S')} ${button('CP806S')}</section></div>`
 const update=()=>{
   const r=M.simulate(stage,fault)
   $('#flow').innerHTML=Object.entries({ac:'Сеть',standby:'A5V',ps:'PS_ON',main:'B5V + B15V',vsOn:'VS_ON',panel:'Vs + Va'}).map(([k,v],i)=>`<div class="node ${r.state[k]?'lit':''}"><small>0${i+1}</small>${v}</div>`).join('')
   $('#outputs').innerHTML=M.rails.map(k=>`<button class="rail" data-rail="${k}">${k}<strong>${r.lines[k]}</strong>${B.rails[k].port}</button>`).join('')
   $('#simInfo').textContent=r.scope+' «Не задано» означает, что модель не предсказывает напряжение для этого состояния.'
 }
 $('#stageSelect').value=stage;$('#faultSelect').value=fault
 $('#stageSelect').onchange=e=>{stage=+e.target.value;update()};$('#faultSelect').onchange=e=>{fault=e.target.value;update()}
 $('#vcc').oninput=e=>{const u=+e.target.value;$('#threshold').textContent=M.fmt(u)+' В · '+(u<9.5?'ниже порога удержания':u<11.5?'зона отключения':u<=13.5?'зона возможного пуска':'выше порога пуска')}
 $('#bus').oninput=e=>$('#energy').textContent=e.target.value+' В · '+M.fmt((e.target.value**2*.0001).toFixed(2))+' Дж'
 for(const el of [$('#vcc'),$('#bus')])el.dispatchEvent(new Event('input'))
 update()
}
function logbook(){
 article.innerHTML=headline('03 · РЕАЛЬНАЯ ПЛАТА','Журнал экземпляра','Вносите данные из сервисных протоколов. Новые записи остаются в этом браузере. Выгрузите их перед сменой устройства.')+`
 <div class="layout"><form class="card" id="entry"><h2>Новая запись</h2>
 <label>Позиция<select name="part">${options(Object.fromEntries(parts.map(a=>[a.id,a.id])))}</select></label>
 <label>Режим и нагрузка<input name="mode" required maxlength="160" placeholder="Например, дежурный режим"></label>
 <label>Выводы и точка отсчёта<input name="ref" required maxlength="160" placeholder="Указать обе точки"></label>
 <label>Результат с единицей<input name="value" required maxlength="100" placeholder="В, Ом, мкФ или текст наблюдения"></label>
 <label>Источник и комментарий<textarea name="info" maxlength="1000" required></textarea></label><button class="primary">Сохранить запись</button></form>
 <section class="card"><h2>Данные и передача</h2><div class="tools"><button id="export" class="chip">↓ Протокол JSON</button><button id="bom" class="chip">↓ Реестр CSV</button></div><p id="storageMsg"></p><div id="entries"></div></section></div>`
 $('#entry').elements.part.value=current.id
 function list(){
 $('#entries').innerHTML=journal.slice().reverse().map(a=>`<div class="block">${button(a.part)} · ${esc(a.time)}<h3>${esc(a.value)}</h3><p>${esc(a.mode)} · ${esc(a.ref)}</p><p>${esc(a.info)}</p></div>`).join('')||'<p>Дополнительных записей пока нет. Первичные замеры находятся в разделе «Диагностика».</p>'
 }
 $('#entry').onsubmit=e=>{e.preventDefault();journal.push({time:new Date().toISOString(),...Object.fromEntries(new FormData(e.target))});try{localStorage.setItem('pcb-lab-v1',JSON.stringify(journal))}catch{$('#storageMsg').textContent='Хранилище недоступно. Сохраните JSON до закрытия.'}list();e.target.reset();e.target.elements.part.value=current.id}
 $('#export').onclick=()=>saveFile('PB4-DYI.session.json',new Blob([JSON.stringify({board:B.board,protocol:C,observations,journal},null,2)],{type:'application/json'}))
 $('#bom').onclick=()=>{const keys=Object.keys(parts[0]);saveFile('PB4-DYI.csv',new Blob(['\ufeff'+[keys,...parts.map(p=>keys.map(k=>p[k]))].map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))}
 list()
}
function info(){
 article.innerHTML=headline('04 · ДОКАЗАТЕЛЬСТВА','Откуда взялись данные','Samsung BN44-00442C · PB4-DYI · PCB REV 1.2. Плата предназначена для плазменного телевизора. На сайте доступны 5 снимков лицевой стороны и 23 снимка оборота. Полный архив хранится в закрытом проекте.')+`<div class="layout">
 <section class="card"><h2>Границы реконструкции</h2><p>39 кадров, 37 уникальных. На 06 и 12 виден код блока, на 16 отмечено исполнение C. На основной плате в кадре 03 — PS43D450A2XXV. В протоколе указан A2W, поэтому точную модификацию ТВ нужно подтвердить.</p>
 <p>В каталоге ${parts.length} позиций. Включены перемычки и площадки. Коды B- и F- присвоены в проекте. Цвет точки относится к читаемости маркировки. Функции и сети могут оставаться предположительными.</p><p><span class="read">● Читается</span> · <span class="partial">● Частично</span> · ● Неясно</p>
 <p>3D показывает обе стороны и слои меди, пайки и компонентов. Отдельные участки оборота не попали в кадр. Оборот совмещён в панораму, исходные ракурсы открываются отдельно. Геометрия по фото, без масштаба, размеры и скрытые цепи не подтверждены.</p>
 <p>Номиналы выходов взяты из первой колонки на 37–39. Верхняя граница Va читается предположительно. Vs и Va для настройки задаёт этикетка панели. Токи относятся к линиям целиком. Числа на дашборде не являются телеметрией.</p></section>
 <section class="card"><h2>Документация</h2><p><a href="manual.html">Руководство мастера и передача в сервис ↗</a></p><p><a href="https://www.samsung.com/vn/support/model/PS43D450A2XXV/">Samsung · PS43D450A2XXV, руководства для владельца ↗</a></p><p>Указание на блок в перечне P001A руководства F82A относится к BN44-00442B. Для исполнения C проверены обозначения на самой плате. Полную заводскую схему C в доступной документации найти не удалось.</p><div class="tools"><button class="chip" data-photo="16">Исполнение · 16 ↗</button><button class="chip" data-photo="1">CN801 · 01 ↗</button><button class="chip" data-photo="37">Выходы · 37 ↗</button><button class="chip" data-photo="20">Контроллер · 20 ↗</button></div><p><a href="${C.ti}">TI UCC28061 · SLUS837A, стр. 3–8 ↗</a></p><p><a href="https://www.aosmd.com/sites/default/files/res/datasheets/AOI4184.pdf">AOS · AOD4184, характеристики кандидата для QM858 ↗</a></p><p><a href="https://www.electronica-pt.com/esquema/tv/samsung-esquemas-tv/samsung-d490-d450-training-pn43d450-pn51d450-22914/">D450 и D490 · обзор модулей семейства ↗</a></p><p><a href="https://www.scribd.com/document/783432861/Samsung-ps43d450a2w">F82A, аналог B · разделы 4 и 5 ↗</a></p><p><a href="https://www.scribd.com/document/536784470/PN43D450A2DXZA-Troubleshooting-Manual">Fast Track, аналог A · стр. 1–2 ↗</a></p><p>В F82A на с. 5-4 для CN801.7 указано D5.3V. CN801.7 на нашем фото 01 обозначен B5V, а на с. 4-7 при проверке звука встречается 15 В. В модели принято 5,3 В по надписи B5V и таблице выходов именно этой платы.</p><p><a href="https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.333">Безопасность · остаточная энергия ↗</a></p><p class="warn">${B.safety}</p></section></div>`
}

