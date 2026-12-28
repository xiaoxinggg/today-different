const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const dayStr=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const dateOf=key=>new Date(key+'T12:00:00')
function shift(key,days=0,months=0){
 const d=dateOf(key),num=d.getDate()
 d.setDate(1)
 d.setMonth(d.getMonth()+months)
 d.setDate(Math.min(num,new Date(d.getFullYear(),d.getMonth()+1,0).getDate())+days)
 return dayStr(d)
}
const pretty=key=>key?+key.slice(5,7)+'月'+ +key.slice(-2)+'日':'不限期'
const id=()=>crypto.randomUUID()
const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const unique=a=>[...new Set(a)]
const mediaPath=name=>'assets/'+name+'.webp'
const findIdea=key=>ideas.find(i=>i.id===key)
// Resolve historical and imported records through the stable idea ID.
const recordArt=r=>findIdea(r.idea)?.art||r.art
const isScene=key=>/^scene(?:[1-9]|[1-9]\d|1[01]\d)$/.test(key)
const getWish=key=>state.wishes.find(w=>w.id===key)
const ideaOrStep=key=>{
 let w=state.wishes.find(w=>w.steps.some(s=>s.id===key))
 return w?{id:key,title:w.steps.find(s=>s.id===key).name,desc:w.name,cat:'人生清单',art:'walk',wish:w.id}:findIdea(key)
}
const defaultFilter=()=>({place:'',time:5,pair:'',easy:false})
const initial=()=>({
 v:1,rev:0,prefs:{daily:true,wish:false,asked:false,big:false,less:false,banned:[],senses:[],quiet:[],skip:[],remind:'',wishTime:'18:00'},
 history:[],bookmarks:[],entries:[],wishes:[],day:null,notified:''
})
let state,db,ready=false,stale=false
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('a-little-different',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('local')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{db=req.result;const r=db.transaction('local').objectStore('local').get('state')
   r.onerror=()=>reject(r.error)
   r.onsuccess=()=>resolve(r.result||initial())
  }
 })
}
let saveQueue=Promise.resolve(),channel
function save(){
 if(!db)return Promise.resolve(false)
 const prev=state.rev++
 const snapshot=structuredClone(state)
 saveQueue=saveQueue.then(()=>new Promise(resolve=>{
  if(stale)return resolve(false)
  const tx=db.transaction('local','readwrite'),table=tx.objectStore('local'),r=table.get('state')
  r.onsuccess=()=>{
   if((r.result?.rev||0)!==prev){stale=true;tx.abort();return}
   table.put(snapshot,'state')
  }
  tx.onabort=()=>{stale=true;storageWarning();resolve(false)}
  tx.oncomplete=()=>{channel?.postMessage(snapshot.rev);syncDesktop();resolve(true)}
 }))
 return saveQueue
}
function storageWarning(){
 $('storageError')?.remove()
 const warn=document.createElement('div')
 warn.id='storageError'
 warn.innerHTML='本页未能继续保存，可能有其他窗口改动或存储空间不足。请先导出，再重新打开。 <button data-a="backup">导出当前数据</button> <button data-a="reload">重新载入</button>'
 document.body.prepend(warn)
}
function startDay(key=dayStr()){
 if(state.day?.key===key)return false
 state.day={key,filter:defaultFilter(),current:'',seen:[],avoid:[],rest:false,done:false,swaps:0}
 state.history=state.history.filter(h=>h.date>=shift(key,-30))
 if(state.prefs.daily)pick()
 return true
}
const placeNames={家:'在家',工:'工作中',车:'坐车时',外:'在户外'}
const condition=x=>x.pair?'互动':x.place==='*'?x.cat:x.place
function eligible(x,d=state.day,p=state.prefs){
 const f=d.filter
 return !p.banned.includes(x.cat)&&!p.skip.includes(x.id)&&!p.senses.includes(x.sense)
 &&!d.avoid.includes(condition(x))&&(x.place==='*'||x.place.includes(f.place||'_'))
 &&x.min<=f.time&&(!x.pair||f.pair==='一起')&&(!f.easy||x.min===1&&!x.pair&&x.place==='*')
}
function pick(exclude=''){
 const d=state.day
 const pool=ideas.filter(x=>eligible(x)&&x.id!==exclude)
 if(!pool.length)return false
 const recent=new Set(state.history.filter(h=>h.date>=shift(d.key,-7)).map(h=>h.cat))
 const old=new Set(state.history.map(h=>h.id))
 const previous=ideaOrStep(exclude)
 let seed=Number(d.key.replaceAll('-',''))+d.seen.length*713
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const score=x=>(d.seen.includes(x.id)?-500:0)+(old.has(x.id)?-100:0)
  +(recent.has(x.cat)?-10:0)+(x.series===previous?.series?-6:0)+(state.prefs.quiet.includes(x.cat)?-30:0)
  +(d.filter.place&&x.place!=='*'?16:0)+(x.pair?25:0)+random()*4
 const chosen=!state.history.length&&!state.entries.length&&pool.includes(ideas[0])&&!d.filter.place&&!d.filter.pair?ideas[0]:pool.map(x=>[score(x),x]).sort((a,b)=>b[0]-a[0])[0][1]
 setIdea(chosen.id)
 return true
}
function setIdea(key){
 const d=state.day,x=ideaOrStep(key)
 d.current=key
 d.seen=unique([...d.seen,key])
 if(!x.wish&&!state.history.some(h=>h.id===key&&h.date===d.key))state.history.push({id:key,date:d.key,cat:x.cat})
}
function correctCard(){
 const d=state.day,x=ideaOrStep(d.current)
 if(!state.prefs.daily||d.done)return
 if(!x||(!x.wish&&!eligible(x))||(x.wish&&(!state.prefs.wish||getWish(x.wish).status!=='active'||getWish(x.wish).steps.find(s=>s.id===x.id).done))){
  d.current=''
  pick()
 }
}
function dateLabel(key){
 return key?key.slice(0,4)+'年'+pretty(key):'不设期限'
}
