let prefDraft,installEvent,desktop=false,clockBusy=false
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event})
function toggle(key,label,checked){
 return btn('toggle',`<span>${label}</span><span class="switch"></span>`,'setting','',''+key,`role="switch" aria-checked="${checked}"`)
}
const row=(a,name,icon)=>btn(a,ic(icon)+`<span>${name}</span>`+ic('ChevronRight',18),'setting')
function settings(){
 const p=state.prefs
 modal('设置',`<h3>想用哪些功能？</h3>
 ${toggle('daily','每日推荐',p.daily)+toggle('wish','人生清单',p.wish)}
 <small>至少保留一个模块。关闭后原有记录依然保留。</small>
 ${row('prefs','推荐偏好','SlidersHorizontal')+row('reminder','我的提醒','Bell')}
 <h3>阅读与显示</h3>${toggle('big','大号文字',p.big)+toggle('less','减少动效',p.less)}
 <h3>我的数据</h3><p class="muted">数据仅保存在这个浏览器里。更换设备、清除浏览器数据或切换版本之前，请导出备份。文件含私人内容，请妥善保管。</p>
 ${row('backup','导出完整备份','Download')+row('restore','导入备份','Upload')}<input id="restoreFile" type="file" accept="application/json,.json" hidden>
 ${installEvent?row('install','安装应用','ArrowDownToLine'):''}
 <p class="muted">今天有点不同 · 1.1</p>`)
 $('restoreFile').onchange=restoreBackup
}
function prefs(){
 const p=prefDraft
 modal('推荐偏好',`<p class="muted">选中想避开的内容，随时可以恢复。</p>
 <h3>不推荐这些类别</h3><div class="chips">${groups.map(([k])=>chip('ban',k,k,p.banned.includes(k))).join('')}</div>
 <h3>避开需要这些感官的小事</h3><div class="chips">${['听','看','触','味'].map((k,i)=>chip('sense',['听觉','视觉','触觉','嗅味觉'][i],k,p.senses.includes(k))).join('')}</div>
 <h3>已减少推荐</h3><div class="chips">${p.quiet.map(k=>btn('unmute','恢复'+k,'chip','RotateCcw',k)).join('')||'<small>暂无</small>'}</div>
 <h3>以前做过了</h3><div class="chips">${p.skip.map(k=>btn('unskip',e(findIdea(k)?.title),'chip','RotateCcw',k)).join('')||'<small>暂无</small>'}</div>
 <div class="actions">${btn('clearPrefs','恢复默认','soft')+btn('savePrefs','保存偏好','primary','Check')}</div>`)
}
function prefChange(prop,key){
 const p=prefDraft
 p[prop]=p[prop].includes(key)?p[prop].filter(x=>x!==key):[...p[prop],key]
 prefs()
}
function reminder(){
 const p=state.prefs
 modal('我的提醒',`<p>每天最多一条。收好小事或选择休息后，今天不再提醒。</p>
 <h3>每日小事</h3>
 ${p.daily?`<div class="chips">${['早晨','午休','下班后'].map((label,i)=>btn('presetTime',label,'chip','', ['08:00','12:30','18:30'][i])).join('')}</div>
 <label>自定时间<input id="alarmTime" type="time" value="${p.remind}"></label>
 <div class="actions">${btn('alarmOff','关闭每日提醒','soft')+btn('alarmSave','开启提醒','primary','Bell')}</div>`:'<p>在设置中开启每日推荐后可用。</p>'}
 ${p.wish?'<h3>心愿提醒</h3><p>在心愿的编辑页设置日期和时间。今天有心愿提醒时，优先提醒心愿。</p>'+state.wishes.filter(w=>w.remind&&w.status==='active').map(w=>btn('viewWish',e(w.name)+' · '+e(w.remind.replace('T',' ')),'setting','',w.id)).join(''):''}
 <p class="muted">${desktop?'保持托盘里的小太阳运行，关掉应用窗口后仍可提醒。退出托盘或关机后暂停。':'网页版需保持页面运行；页面休眠时可能延迟。未授予系统通知权限时仅在页面内提醒。'}</p>`)
}
async function requestReminder(){
 if(desktop)return
 if(window.Notification&&Notification.permission==='default'){
  try{await Notification.requestPermission()}catch{}
 }
 if(!window.Notification||Notification.permission!=='granted')toast('将只在页面内提醒')
}
function planForDay(d){
 const prefs=state.prefs
 if(state.notified===d.key||d.rest||d.done)return null
 const w=prefs.wish&&state.wishes.filter(w=>w.status==='active'&&w.remind?.startsWith(d.key)).sort((a,b)=>a.remind.localeCompare(b.remind))[0]
 if(w)return {at:w.remind,body:'想不想往前走一步？'+(w.steps.find(s=>!s.done)?.name||w.name)}
 const idea=prefs.daily&&ideaOrStep(d.current)
 if(!prefs.daily||!prefs.remind||!idea)return null
 return {at:d.key+'T'+prefs.remind,body:(idea.wish?idea.title:idea.desc.replace('|',''))}
}
async function syncDesktop(){
 if(!desktop||!ready||stale)return
 const today=planForDay(state.day),future=[]
 // Only upcoming times and reminder text are kept by the tray process, in memory.
 const original=state
 try{
  state={...original,history:[...original.history]}
  for(let n=1;n<=31;n++){
   startDay(shift(original.day.key,n))
   const next=planForDay(state.day)
   if(next)future.push(next)
  }
  if(original.prefs.wish)for(const w of original.wishes){
   if(w.status==='active'&&w.remind>shift(original.day.key,31)+'T23:59'){
    const plan=planForDay({key:w.remind.slice(0,10)})
    if(plan)future.push(plan)
   }
  }
 }finally{state=original}
 try{
  const r=await fetch('/schedule',{method:'POST',headers:{'X-Different':'1'},body:[today,...future].filter(Boolean).map(x=>x.at+' '+x.body.replace(/[\r\n]/g,' ')).join('\n')})
  if(!r.ok)throw Error()
 }catch{desktop=false;toast('托盘已断开，提醒暂时只在页面内生效')}
}
async function tick(){
 if(!ready||clockBusy||stale)return
 if(state.day.key!==dayStr()&&!panel.open){startDay();undo=null;month='';update()}
 if(desktop||state.day.key!==dayStr())return
 const p=planForDay(state.day)
 if(!p||new Date(p.at)>new Date())return
 clockBusy=true
 state.notified=dayStr()
 if(await save()){
  toast(p.body)
  if(window.Notification&&Notification.permission==='granted')try{
   const reg=await navigator.serviceWorker?.getRegistration()
   if(reg)await reg.showNotification('今天有点不同',{body:p.body,icon:'assets/icon192.png'})
   else new Notification('今天有点不同',{body:p.body})
  }catch{}
 }
 clockBusy=false
}
function backup(){
 download(new Blob([JSON.stringify(state)],{type:'application/json'}),'今天有点不同-'+dayStr()+'.json')
}
function validate(data){
 const str=x=>typeof x==='string'
 const key=x=>str(x)&&/^[a-zA-Z0-9-]{0,64}$/.test(x)
 const date=s=>str(s)&&/^\d{4}-\d\d-\d\d$/.test(s)&&dayStr(dateOf(s))===s
 const p=data.prefs,d=data.day
 const art=x=>['window','tea','walk','meadow'].includes(x)||isScene(x)
 if(data.v!==1||!date(d.key)||!key(d.current)||!key(d.done||'')||!(p.daily||p.wish)||!Array.isArray(data.history)||!data.history.every(x=>date(x.date)&&findIdea(x.id)))return false
 if(![p.skip,p.quiet,p.banned,p.senses,d.avoid,d.seen,data.bookmarks].every(x=>Array.isArray(x)&&x.every(str))||!d.filter||!str(d.filter.place)||!str(d.filter.pair))return false
 if(!p.quiet.concat(p.banned).every(cat=>groups.some(g=>g[0]===cat))||!data.bookmarks.concat(p.skip).every(k=>findIdea(k)))return false
 if(![p.wish,p.daily,p.asked,p.big,p.less].every(b=>typeof b==='boolean')||!str(p.remind)||p.remind&&!/^\d\d:\d\d$/.test(p.remind))return false
 if(!Array.isArray(data.entries)||!Array.isArray(data.wishes))return false
 if(!data.entries.every(r=>r.id&&key(r.id)&&key(r.idea)&&key(r.wish)&&art(r.art)&&date(r.date)&&[r.title,r.cat,r.note,r.audio,r.photo].every(str)&&(!r.photo||picture(r.photo))&&(!r.audio||/^data:audio\/[\w.-]+;base64,/.test(r.audio))))return false
 return data.wishes.every(w=>Array.isArray(w.steps)&&w.id&&key(w.id)&&str(w.name)&&Object.hasOwn(statusNames,w.status)&&(!w.date||date(w.date))&&str(w.remind)&&(!w.remind||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(w.remind))&&w.steps.every(s=>s.id&&key(s.id)&&str(s.name)))
}
async function restoreBackup(ev){
 const file=ev.target.files[0];if(!file)return
 try{
  const data=JSON.parse(await file.text())
  if(!validate(data))throw Error()
  ask('用备份替换本机数据？','文件中有 '+data.entries.length+' 条回忆、'+data.wishes.length+' 个心愿。现有数据将被覆盖。',()=>{
   data.rev=state.rev;state=data;startDay();correctCard();month='';archiveTab='all';go('today');update('已导入')
  },'确认替换')
 }catch{toast('无法读取，请选择本应用导出的完整备份')}
}
const settingsActions={
 settings,reminder,backup,reload:()=>location.reload(),restore:()=>$('restoreFile').click(),
 install:()=>{installEvent.prompt();installEvent=null;dismiss()},
 toggle:key=>{
  const p=state.prefs
  if(['daily','wish'].includes(key)){
   if(!p[key==='daily'?'wish':'daily']&&p[key])return toast('请先打开另一个模块')
   p.asked=true
  }
  p[key]=!p[key]
  undo=null;correctCard();update();settings()
 },
 prefs:()=>{prefDraft=structuredClone(state.prefs);prefs()},
 ban:k=>prefChange('banned',k),sense:k=>prefChange('senses',k),unmute:k=>prefChange('quiet',k),unskip:k=>prefChange('skip',k),
 clearPrefs:()=>{Object.assign(prefDraft,{skip:[],banned:[],quiet:[],senses:[]});prefs()},
 savePrefs:()=>{
  if(!ideas.some(x=>eligible(x,{filter:defaultFilter(),avoid:[]},prefDraft)))return toast('请至少保留一件日常可推荐的小事')
  state.prefs=prefDraft;undo=null;correctCard();dismiss();update('偏好已保存')
 },
 presetTime:k=>{$('alarmTime').value=k},
 alarmOff:()=>{state.prefs.remind='';dismiss();update('每日提醒已关闭')},
 alarmSave:()=>{
  if(!$('alarmTime').value)return toast('请先选择时间')
  state.prefs.remind=$('alarmTime').value
  dismiss();update('已开启每日提醒');requestReminder()
 }
}
