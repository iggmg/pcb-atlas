'use strict'
// One immutable path through the decision tree. Re-evaluate every step on import.
const vccRecord = (() => {
 const engine=typeof module==='undefined'?vccEngine:require('./vcc-engine.js')
 const fields=Object.fromEntries(engine.fields.map(f=>[f.key,f]))
 const setups={unknown:'Условия не указаны',tv:'В телевизоре',bench:'Отдельный БП',test:'Эталонная нагрузка'}
 const fresh=(setup='unknown',load='')=>({format:'BN44-00442C/VCC/1',kind:'service',created:new Date().toISOString(),setup,load,rows:[]})
 const values=run=>Object.fromEntries(run.rows.map(r=>[r.key,r.value]))
 const evaluate=run=>engine.evaluate(values(run))
 const pretty=row=>{
  const f=fields[row.key]
  return f.options?f.options[row.value]:String(row.value).replace('.',',')+' '+f.unit
 }
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.split(' ').sort().join('|')&&keys.split(' ').every(k=>Object.hasOwn(o,k))
 const clean=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s)
 const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s
 function number(raw){
  const x=String(raw).trim()
  if(!/^(?:\d+(?:[,.]\d+)?|[.,]\d+)$/.test(x)||x.length>16)throw Error('Введите неотрицательное число с запятой или точкой, без единицы измерения.')
  const v=Number(x.replace(',','.'))
  if(!Number.isFinite(v)||v>Number.MAX_SAFE_INTEGER)throw Error('Проверьте число и единицу измерения.')
  return v
 }
 function add(run,row){
  if(!exact(row,'key value when note')||!stamp(row.when)||!clean(row.note,240)||!Object.hasOwn(fields,row.key))throw Error('Неверный формат записи.')
  const {next}=evaluate(run)
  const ol=(next==='rp839'&&row.key==='rpCheck')||(next==='jp814'&&row.key==='jpCheck')
  if(next!==row.key&&!ol)throw Error('Нарушен порядок замеров. Проверьте версию и условия запуска.')
  const f=fields[row.key]
  if(f.options?typeof row.value!=='string'||!Object.hasOwn(f.options,row.value):!Number.isFinite(row.value)||row.value<0||row.value>Number.MAX_SAFE_INTEGER)throw Error('Недопустимое показание.')
  const rows=run.rows.slice()
  const i=rows.findIndex(r=>r.key===row.key)
  if(i>=0)rows.splice(i)
  const prev=evaluate({...run,rows}).next
  const fromOL=(prev==='rp839'&&row.key==='rpCheck')||(prev==='jp814'&&row.key==='jpCheck')
  if(fromOL&&!/^OL\s*·/i.test(row.note))throw Error('При отсутствии числового замера отметьте OL.')
  if((row.value==='bad'||fromOL&&row.value==='good')&&row.note.replace(/^OL\s*·\s*/i,'').trim().length<4)throw Error('Для подтверждения запишите метод и результат проверки отдельной детали.')
  rows.push(row)
  return {...run,rows}
 }
 function parse(s){
  if(typeof s!=='string'||s.length>65536)throw Error('Проверьте размер файла.')
  let run
  try{run=JSON.parse(s)}catch{throw Error('Файл не читается как JSON.')}
  if(!exact(run,'format kind created setup load rows')||run.format!==fresh().format||run.kind!=='service'||!stamp(run.created)||
     typeof run.setup!=='string'||!Object.hasOwn(setups,run.setup)||!clean(run.load,100)||!Array.isArray(run.rows)||run.rows.length>engine.fields.length)
    throw Error('Нужен JSON одной попытки из «Замеры VCC» для BN44-00442C.')
  const checked=run.rows.reduce(add,{...run,rows:[]})
  if(checked.rows.length!==run.rows.length)throw Error('В файле повторяется ответ. Проверьте журнал.')
  return checked
 }
 return Object.freeze({fields,setups,fresh,values,evaluate,pretty,parse,add,number})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=vccRecord
