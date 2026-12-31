// The links depict evidence classes, not an asserted production netlist.
function tracePage(){
 const stages=[
  ['CM806','24 В','Вспомогательная линия. В протоколе есть связь плюса CM806 с выводом 4 оптопары. Режим замера 24 В не уточнён. Это не норма VCC.'],
  ['PCM802S','4 ↔ +','По протоколу от вывода 3 до предполагаемой базы QM801 около 470 Ом. Состояние оптического канала при запуске не установлено.'],
  ['QM801','470 Ом*','* Сопротивление участка до предполагаемой базы. До входа RP839 от трёх выводов получены мегомы. Прямой проводник к RP839 не подтверждён.'],
  ['DM807','A / K','На фото 20, 36 и 37 катод выглядит соединённым с JP814. Цепь анода частично скрыта. Диод возле маркировки 392 — другой элемент.'],
  ['JP814','≈ 0 Ом','Проводимость перемычки зарегистрирована. Сходство цвета медного поля ещё не подтверждает электрическое соединение с DM807.'],
  ['RP839','2,2 Ом','На корпусе 2R20. С разных концов до VCC получены 2,2 и 0 Ом. В протоколе нет признаков обрыва этого участка.'],
  ['B-022','0,6 В','Контроллер UCC28061. Если показание устойчиво относительно его первичного общего провода, напряжение ниже даже минимального порога отключения 9,5 В. Причина пока не установлена.'],
  ['CP815','0,6 В','На фото одна площадка, вероятно, находится со стороны JP814 до RP839. Совпадение с показанием VCC не доказывает, что это одна точка.']
 ]
 article.innerHTML=headline('05 · РАЗБОР ОТКАЗА','Куда пропало питание PFC','По протоколу на выводе 12 контроллера — 0,6 В. Для устойчивого запуска этого недостаточно. Выберите узел цепи или вывод микросхемы, чтобы увидеть доказательства и ограничения.')+`
 <div class="card diagram"><div class="line"><h2>Участки цепи VCC</h2><button class="primary" data-page="vcc">Ввести замеры VCC →</button></div>
 <div class="legend"><span>Связь из протокола</span><span>По рисунку меди</span><span>Путь неизвестен</span></div>
 <div class="network">${stages.map(([id,val],i)=>`<button type="button" class="term t${i}" data-node="${i}"><small>${i===6?'VCC · 12':i===7?'ОТВЕТВЛЕНИЕ':('0'+(i+1))}</small><b>${i===6?'UCC28061':id}</b><em>${val}</em></button>`).join('')}</div>
 <div class="traceEvidence" aria-live="polite"></div></div>
 <div class="layout"><section class="card"><div class="line"><h2>UCC28061</h2><span class="micro">SOIC · ВИД СВЕРХУ</span></div>
 <div class="package"><div class="bodyIC"><i></i><span>UCC28061</span></div>${DB.pins.map(([pin,name])=>`<button data-leg="${pin}" class="leg ${pin>8?'right':''}" style="grid-row:${pin>8?17-pin:pin};grid-column:${pin>8?3:1}"><b>${name}</b><span>${pin}</span></button>`).join('')}</div>
 <p class="text">Условная ориентация по ключу микросхемы. Номера по паспорту TI, без совмещения с поворотом фотографии.</p></section>
 <section class="card"><div class="kicker">Из паспорта · SLUS837A</div><div id="pinInfo"></div><div class="block"><h2>Что может объяснить отказ</h2><p>Проверяются отсутствие подачи VCC, перегрузка этой линии и отсутствие команды разрешения. Краткий пуск мог не отразиться на показании мультиметра.</p><p>Вывод 9 PWMCNTL может участвовать в разрешении следующего каскада. Его связь с ключами B5V и B15V на исполнении C не доказана.</p><p class="warn">Первичная сторона опасна. Общий провод CN801 не является опорой для VCC. Все работы внутри телевизора — только в сервисе.</p></div>
 <div class="tools"><button class="chip" data-page="logic">Проверить пороги</button><button class="chip" data-page="case">Протокол</button></div></section></div>`
 const pickNode=n=>{
   const [id,val,detail]=stages[n]
   all('[data-node]').forEach(el=>el.classList.toggle('active',+el.dataset.node===n))
   $('.traceEvidence').innerHTML=`<div>${button(id,id==='B-022'?'Контроллер':id)}</div><p>${detail}</p>`
 }
 const pickLeg=n=>{
   const [pin,name,condition,pg]=DB.pins[n-1]
   all('[data-leg]').forEach(el=>el.classList.toggle('active',+el.dataset.leg===n))
   $('#pinInfo').innerHTML=`<h1>${pin} · ${name}</h1><p>${esc(condition)}</p><p>${n===12?'В протоколе 0,6 В при включённом реле. Показание не задаёт норму.':'Для этого вывода показание экземпляра не предоставлено.'}</p><a target="_blank" rel="noopener" href="${C.ti}#page=${parseInt(pg)}">TI · стр. ${pg} ↗</a>`
 }
 all('[data-node]').forEach(el=>el.onclick=()=>pickNode(+el.dataset.node))
 all('[data-leg]').forEach(el=>el.onclick=()=>pickLeg(+el.dataset.leg))
 pickNode(6);pickLeg(12)
}
