const benchState={ac:true,cn801:true,cn802:true,cn804:true,request:true,volts:230,load:60,fault:'record'}
let benchHandle,benchRestore
function benchLeave(){
  cancelAnimationFrame(benchHandle)
  if(!benchRestore)return
  const stage=$('#stage')
  $('.viewer').prepend(stage);stage.hidden=benchRestore.mode!=='3d'
  view?.harness(null)
  view?.resize();view?.reset()
  benchRestore=null
}
function benchPage(){
 const links={ac:['CN800S','Сетевой шнур'],cn801:['CN801','Основная плата'],cn802:['CN802','Логика PDP'],cn804:['CN804','Нагрузка панели']}
 const st=benchState
 const channels={A5V:['#41e5c3',6],B5V:['#61bbff',6],B15V:['#a5a4ff',18],VCC:['#ffba65',18],BUS:['#ff7b60',430],Vs:['#f59ada',230],Va:['#b9e771',65],PS_ON:['#aec6d4',1.2],VS_ON:['#c2c8d3',1.2]}
 const fmt=n=>Number.isFinite(n)?M.fmt(Number(n.toFixed(2))):'—'
 const app=$('#content')
 app.innerHTML=`<section class="station">
 <div class="benchHead"><div><div class="micro">ЛАБОРАТОРИЯ &nbsp; / &nbsp; BN44-00442C</div><h1>Виртуальный стенд</h1></div>
 <div class="presets"><button data-preset="record">Случай из протокола</button><button data-preset="healthy">Исправная модель</button><button data-preset="empty">Снять кабели</button></div></div>
 <div class="benchBody"><section class="benchColumn">
 <div class="rig viewerRig"><div class="micro">3D · МОДЕЛЬ ЖГУТОВ</div><div id="rigCanvas"></div><div class="hint">Вращайте плату или выберите разъём на модели</div></div>
 <div class="jacks">${Object.entries(links).map(([key,[id,title]])=>`<button data-link="${key}"><i></i><b>${id}</b><small>${title}</small></button>`).join('')}</div>
 <div class="benchBox"><div class="line"><label>Сценарий</label><button id="benchPower">⏻ Запрос ТВ</button></div>
 <select aria-label="Сценарий отказа" id="scenario">${options(labSolver.faults)}</select>
 <div class="line knobs"><label>Сеть <b id="vIn"></b><input type="range" min="100" max="240" id="volts" value="${st.volts}"></label><label>Нагрузка <b id="pLoad"></b><input type="range" min="0" max="150" id="load" value="${st.load}"></label></div>
 <p id="rigHelp" class="text"></p></div></section>
 <section class="scope"><div class="line"><h2>Диаграмма запуска</h2><button class="chip" id="replay">▷ Повтор</button></div>
 <div id="signalChain"></div>
 <div class="screen"><div class="scaleline"><span>КАНАЛ</span><span>0</span><span>300</span><span>600</span><span>900</span><span>1200 мс</span></div>
 <div id="wave"></div>
 <div class="line"><span class="text">Курсор</span><input type="range" id="scrub" min="0" max="1200" step="2" value="1200" aria-label="Курсор времени"><b id="cursorMs"></b></div></div>
 <div class="benchFacts" id="facts"></div><div class="summary"><div class="micro">РЕЗУЛЬТАТ МОДЕЛИ</div><h3 id="result"></h3><p id="assumption"></p></div>
 <div class="tools"><button class="chip" id="traceCSV">↓ Сигналы CSV</button><button class="chip" data-page="trace">Разбор VCC</button><button class="chip" data-page="case">Измерения</button><button class="chip" data-measure="bench">Щупы на стенде ↗</button></div>
 </section></div>
 <details class="benchBox" open><summary>События модели</summary><div id="events"></div></details>
 <details class="benchBox"><summary>Назначение кабелей и границы расчёта</summary><p>Это виртуальный стенд. Команды меняют только математическую модель. Цвета проводов и их изгибы условны. Не повторяйте комбинации на реальном оборудовании.</p>
 <p>CN801 передаёт питание основной плате и запрос запуска. CN802 соединяет блок с логикой панели. CN804 несёт Vs, Va и B15V. Снятая нагрузка не означает отсутствия напряжения на выходе. Шины показаны со стороны БП.</p>
 <p>Модель оценивает последовательность, а не качество реальных электрических сигналов. Для импульсных каскадов нужны принципиальная схема и осциллограммы. Данные на графиках не поступают с приборов. Для каждого ряда задан свой масштаб. Уровни PS_ON и VS_ON — логические флаги запроса, не вольты.</p>
 <div class="tools">${Object.values(links).map(([id])=>button(id)).join('')}</div></details></section>`
 if(view){
    benchRestore={mode};$('#rigCanvas').append($('#stage'));$('#stage').hidden=false
    view.resize();view.reset()
 }else $('#rigCanvas').innerHTML='<p class="pad">3D недоступно. Для подключения используйте четыре переключателя под этим полем.</p>'
 let res
 const readout=()=> {
    const t=Number($('#scrub').value)
    const sample=res.samples[Math.round((res.samples.length-1)*t/1200)]
    $('#cursorMs').textContent=t+' мс'
    for(const k in channels){
      $('#value'+k).textContent=fmt(sample[k])+(k.endsWith('_ON')||sample[k]==null?'':' В')
    }
    $('#wave').style.setProperty('--pos',t/12+'%')
 }
 function update(){
   cancelAnimationFrame(benchHandle)
   res=labSolver.run({...st});view?.harness(st)
   for(const k in links){
     const el=$('[data-link="'+k+'"]')
     el.classList.toggle('plugged',st[k]);el.setAttribute('aria-pressed',String(st[k]))
     el.title=(st[k]?'Отсоединить ':'Подключить ')+links[k][1]
   }
   const rec=st.fault==='record'
   $('#scenario').value=st.fault
   $('#volts').disabled=$('#load').disabled=rec
   $('#facts').innerHTML=['Нагрузка '+fmt(res.metrics.outputW)+' Вт','Пик '+fmt(res.metrics.peakW)+' Вт','BUS '+fmt(res.metrics.busJ)+' Дж'].map(v=>'<span>'+v+'</span>').join('')
   all('[data-preset]').forEach(el=>el.classList.toggle('active',el.dataset.preset===st.fault&&st.ac))

   $('#benchPower').classList.toggle('plugged',st.request)
   $('#benchPower').setAttribute('aria-pressed',String(st.request))
   $('#benchPower').textContent=st.request?'⏻ Запуск запрошен':'⏻ Запросить запуск'
   $('#vIn').textContent=rec?'—':st.volts+' В';$('#pLoad').textContent=rec?'—':st.load+' %'
   $('#rigHelp').textContent=rec?'Реконструкция по записям. Вход и нагрузка в протоколе не заданы. Условное время, без реальной осциллограммы.':'Числа и задержки условны. Нагрузка задаётся в процентах от модели. Кабели переключаются только виртуально.'
   $('#signalChain').innerHTML=Object.entries({ac:'AC',standby:'A5V',ps:'PS',relay:'Реле',pfc:'PFC',main:'B',vsOn:'VS_ON',panel:'PDP'}).map(([k,v])=>`<span class="${res.signals[k]?'live':''}">${v}</span>`).join('')
   const waves=Object.entries(channels).map(([k,[color,range]])=>{
      let prev=false
      const path=res.samples.map((s,i)=>{
        if(!Number.isFinite(s[k])){prev=false;return ''}
        const code=(prev?'L':'M')+(s.t/2).toFixed(1)+' '+(31-Math.max(0,Math.min(1,s[k]/range))*27).toFixed(2)
        prev=true;return code
      }).join('')
      return `<div class="waveLine" style="--channel:${color}"><label>${k}<b id="value${k}"></b></label><div class="plot">${path?`<svg viewBox="0 0 600 36" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`:'<span>Нет данных</span>'}</div></div>`
   }).join('')
   $('#wave').innerHTML=waves;$('#scrub').value=1200;readout()
   $('#result').textContent=res.verdict
   $('#assumption').textContent=typeof res.scope==='string'?res.scope:'Флаги PS_ON и VS_ON означают запрос. Время и уровни в симуляции условны.'
   $('#events').innerHTML=res.events.map(e=>`<button class="event" data-t="${e.t}"><b>${fmt(e.t)} мс</b> ${esc(e.text)}</button>`).join('')||'Запуск не запрошен'
   all('[data-t]').forEach(el=>el.onclick=()=>{cancelAnimationFrame(benchHandle);$('#scrub').value=el.dataset.t;readout()})
 }
 all('[data-link]').forEach(el=>el.onclick=()=>{const k=el.dataset.link;st[k]=!st[k];update()})
 all('[data-preset]').forEach(el=>el.onclick=()=>{
    const id=el.dataset.preset
    for(const k in links)st[k]=id!=='empty'
    st.request=id!=='empty';st.fault=id==='record'?'record':'healthy'
    st.load=60;st.volts=230;$('#load').value=60;$('#volts').value=230
    update()
 })
 for(const key of ['volts','load'])$('#'+key).oninput=e=>{st[key]=+e.target.value;update()}
 $('#scenario').onchange=e=>{st.fault=e.target.value;update()}
 $('#benchPower').onclick=()=>{st.request=!st.request;update()}
 $('#scrub').oninput=()=>{cancelAnimationFrame(benchHandle);readout()}
 $('#replay').onclick=()=>{
    cancelAnimationFrame(benchHandle)
    const start=performance.now()
    function step(t){
      if(page!=='bench')return
      const v=Math.min((t-start)*.4,1200);$('#scrub').value=v;readout()
      if(v<1200)benchHandle=requestAnimationFrame(step)
    }
    benchHandle=requestAnimationFrame(step)
 }
 $('#traceCSV').onclick=()=>{
   const keys=['t',...Object.keys(channels)]
   const rows=[keys,...res.samples.map(s=>keys.map(k=>s[k]??''))]
   saveFile('simulation-'+st.fault+'.csv',new Blob([rows.map(a=>a.join(',')).join('\r\n')],{type:'text/csv'}))
 }
 update()
}
