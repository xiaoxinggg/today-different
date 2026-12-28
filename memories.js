let archiveTab='all',month='',focusDate='',draft,rec,stream,timer,posterEntries=[],busy=false
const recordBy=k=>state.entries.find(r=>r.id===k)
const recordImage=r=>r.photo||mediaPath(recordArt(r))
const picture=file=>file&&typeof file==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(file)
function media(r){
 return `${r.photo?`<img class="photo" src="${e(r.photo)}" alt="这条回忆的照片">`:''}${r.audio?`<audio controls preload="metadata" src="${e(r.audio)}"></audio>`:''}`
}
function stopMedia(){
 clearInterval(timer)
 if(rec?.state==='recording')rec.stop()
 stream?.getTracks().forEach(t=>t.stop())
 stream=rec=null
}
function compose(x=null,r=null){
 const item=draft=r?{...r}:{id:id(),date:dayStr(),title:x?.title||'',note:'',idea:x?.id||'',wish:x?.wish||'',art:x?.art||'window',cat:x?.cat||'我的点子',photo:'',audio:''}
 const custom=!item.idea
 const prompt=x?.id==='i0'?'刚才听到了什么？':x?'有什么想留在今天？':r?'编辑回忆':'我有自己的点子'
 busy=false
 modal(prompt,`${custom?`<label>小事的名字<input id="recordTitle" maxlength="80" value="${e(item.title)}" placeholder="例如，第一次给自己买了束花"></label>`:`<p class="caption">${ic('Leaf',17)}${e(item.title)}</p>`}
 <textarea aria-label="记录当下" maxlength="2000" id="note" placeholder="${x?.id==='i0'?'楼下有人在练同一句笛子…':'随便写几句，或只留下一张照片…'}">${e(item.note)}</textarea>
 <div id="attachment"></div><input hidden id="upload" type="file" accept="image/*">
 <div class="chips">${btn('upload','照片','chip','ImagePlus')+btn('audio','录音','chip','Mic','', 'id="audio"')}</div>
 <div class="actions">${!custom&&!r?btn('storeSimple','直接收好','soft'):''}${btn('storeRecord',r?'保存修改':'留在今天','primary','Check')}</div>`,()=>{stopMedia();draft=null})
 refreshMedia()
 $('upload').onchange=async ev=>{
  const file=ev.target.files[0]
  if(!file)return
  busy=true
  try{
   const img=await createImageBitmap(file)
   const s=Math.min(1,1440/Math.max(img.width,img.height))
   const c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s
   const ctx=c.getContext('2d')
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
   ctx.drawImage(img,0,0,c.width,c.height);img.close()
   if(item===draft){item.photo=c.toDataURL('image/jpeg',.84);refreshMedia()}
  }catch{toast('照片无法打开，请试试 JPG 或 PNG 图片')}finally{busy=false}
 }
}
function refreshMedia(){
 $('attachment').innerHTML=media(draft)+`<div class="chips">${draft.photo?btn('removeFile','移除照片','link','X','photo'):''}${draft.audio?btn('removeFile','移除录音','link','X','audio'):''}</div>`
}
async function audio(){
 if(rec?.state==='recording'){rec.stop();return}
 if(busy)return
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('当前环境无法录音，请使用本机浏览器或 HTTPS')
 const target=draft
 try{
  $('audio').disabled=true
  const mic=await navigator.mediaDevices.getUserMedia({audio:true})
  if(target!==draft){mic.getTracks().forEach(t=>t.stop());return}
  stream=mic
  const parts=[],r=rec=new MediaRecorder(stream)
  r.ondataavailable=event=>{if(event.data.size)parts.push(event.data)}
  r.onstop=()=>{
   if(target!==draft)return
   busy=true
   stopMedia()
   const reader=new FileReader()
   reader.onload=()=>{if(target===draft){target.audio=reader.result;refreshMedia();$('audio').innerHTML=ic('Mic')+'重新录音'}busy=false}
   reader.readAsDataURL(new Blob(parts,{type:r.mimeType.split(';')[0]}))
  }
  let seconds=0
  r.start()
  $('audio').innerHTML=ic('Pause')+'停止录音 0s'
  timer=setInterval(()=>{
   $('audio').textContent='停止录音 '+ ++seconds+'s'
   if(seconds>=60&&r.state==='recording')r.stop()
  },1000)
 }catch{stopMedia();toast('无法使用麦克风，请检查设备和录音权限')}
 finally{if(target===draft)$('audio').disabled=false}
}
async function storeRecord(simple=false){
 if(rec||busy)return toast('请先停止录音，等待附件处理完毕')
 const r=draft
 r.note=$('note').value.trim()
 if(!r.idea){
  r.title=$('recordTitle').value.trim()
  if(!r.title&&!r.note&&!r.audio&&!r.photo)return toast('写点什么，或留一张照片、一段声音吧')
  r.title=r.title||'今天的小发现'
 }
 if(simple&&(r.note||r.photo||r.audio))simple=false
 const index=state.entries.findIndex(x=>x.id===r.id)
 if(index!==-1)state.entries[index]=r
 else{
  state.entries.unshift(r)
  if(r.date===state.day.key){state.day.done=r.id;state.day.rest=false}
  const step=getWish(r.wish)?.steps.find(s=>s.id===r.idea)
  if(step)step.done=true
 }
 undo=null
 dismiss()
 render()
 if(!await save())return
 if(index<0&&!state.prefs.asked&&!state.prefs.wish)invite()
 else toast(index===-1?'今天收好了':'回忆已更新')
}
function viewRecord(key){
 const r=recordBy(key)
 if(!r)return
 const w=getWish(r.wish)
 modal(r.title,`<p class="muted">${dateLabel(r.date)} · ${e(w?.name||r.cat)}</p>
 ${findIdea(r.idea)?artButton(findIdea(r.idea),'artBanner '+(isScene(recordArt(r))?'':'oldArt')):!r.photo?`<img class="banner" src="${mediaPath(r.art)}" alt="">`:''}
 <p class="prose">${e(r.note)}</p>${media(r)}
 <div class="actions">${round('deleteRecord','删除回忆','Trash2',key)+btn('editRecord','编辑','soft','Pencil',key)+btn('onePoster','做成卡片','primary','Share2',key)}</div>`)
}
function entryList(entries){
 let last=''
 return entries.map(r=>{
  const date=(last!==r.date?`<h3 class="entryDate">${pretty(r.date)} · 星期${'日一二三四五六'[dateOf(r.date).getDay()]}</h3>`:'')
  last=r.date
  return date+btn('viewRecord',`<img class="thumb" alt="" src="${e(recordImage(r))}"><span><b>${e(r.title)}</b><small>${r.audio?ic('AudioLines',16):''}${e(r.note||r.cat)}</small></span>${ic('ChevronRight')}`,'entry', '',r.id)
 }).join('')
}
function thisMonth(){
 return state.entries.filter(r=>r.date.startsWith(month))
}
function week(){
 const from=shift(dayStr(),-6)
 return state.entries.filter(r=>r.date>=from&&r.date<=dayStr())
}
function calendarRow(list){
 const days=unique(list.map(r=>r.date))
 if(!days.includes(focusDate))focusDate=''
 if(days.length<2){focusDate='';return ''}
 return `<div class="dateStrip" aria-label="本月有回忆的日子">${chip('focusDate','全部','',!focusDate)}${days.map(key=>chip('focusDate',`<span>周${'日一二三四五六'[dateOf(key).getDay()]}<b>${+key.slice(-2)}</b></span>`,key,key===focusDate)).join('')}</div>`
}
function archive(){
 month=month||dayStr().slice(0,7)
 const saved=archiveTab==='saved',list=thisMonth()
 return `<div class="heading"><h1>回忆</h1>${btn('own','记一件小事','primary compact','Plus')}</div>
 <div class="split">${options('archiveTab',[['all','时间线'],['saved','收藏的小事']],archiveTab)}
 ${saved?'':`<div class="month">${round('prevMonth','上个月','ChevronLeft')}<label>${+month.slice(0,4)} 年 ${+month.slice(5)} 月<input type="month" aria-label="选择月份" value="${month}" max="${dayStr().slice(0,7)}" id="month"></label>${round('nextMonth','下个月','ChevronRight','','next')}</div>`}</div>
 ${saved?state.bookmarks.map(findIdea).filter(Boolean).map(x=>`<div class="entry"><img class="thumb" alt="" src="${mediaPath(x.art)}"><button data-a="openSaved" data-k="${x.id}"><b>${e(x.title)}</b><small>${e(x.desc.replace('|',''))}</small></button>${round('bookmark','取消收藏','Heart',x.id,'liked')}</div>`).join('')||empty('还没有收藏的小事','点小事右上角的爱心，留着以后试。','write'):
 `<div class="recaps">${btn('weekly',ic('BookOpen')+'这周的小事'+ic('ChevronRight'),'recap')+btn('poster',ic('Images')+'制作月度明信片'+ic('ChevronRight'),'recap')}</div>
 ${calendarRow(list)}${entryList(focusDate?list.filter(r=>r.date===focusDate):list)||empty('这里，等着你的小故事','这个月还没有回忆，随时可以留下一个瞬间。','write')}`}`
}
function empty(title,body,sk='light'){
 return `<div class="empty">${artIcon(sk)}<h2>${title}</h2><p>${body}</p></div>`
}
function poster(items){
 if(!items.length)return toast('这个月还没有可制作的回忆')
 posterEntries=items
 modal('回忆明信片',`<p class="muted">选择 1 到 6 件小事。长文只取开头，录音不会包含在图片里。</p>
 <div class="selectList">${items.map((r,i)=>`<label><input type="checkbox" class="include" value="${i}" ${i<3?'checked':''}>${pretty(r.date)}　${e(r.title)}</label>`).join('')}</div>
 <div class="chips"><label><input type="checkbox" id="dates" checked>显示日期</label><label><input type="checkbox" id="photos" checked>显示照片</label></div>
 <canvas id="preview" width="900" height="540"></canvas>
 <div class="actions">${btn('downloadCard','保存图片','soft','Download')+btn('shareCard','分享','primary','Share2')}</div>`)
 panel.querySelectorAll('input').forEach(el=>el.onchange=()=>{
  if(panel.querySelectorAll('.include:checked').length>6){el.checked=false;toast('一张卡片最多放六件小事')}
  drawCard()
 })
 drawCard()
}
let cardVersion=0
async function drawCard(){
 const n=++cardVersion,c=$('preview'),ctx=c.getContext('2d'),photo=$('photos').checked,dates=$('dates').checked
 const rows=Array.from(panel.querySelectorAll('.include:checked'),el=>posterEntries[+el.value])
 c.height=270+rows.length*210
 c.dataset.ready=''
 ctx.fillStyle='#fff8e7';ctx.fillRect(0,0,900,c.height)
 ctx.fillStyle='#433124';ctx.font='bold 46px sans-serif'
 ctx.fillText(rows.length===1?'今天有点不同':'这个月我想记住的事',60,96)
 for(const [i,r] of rows.entries()){
  const y=148+i*210
  const art=findIdea(r.idea)?.art
  const source=(photo&&r.photo)||(art&&mediaPath(art))
  const hasPhoto=source&&(location.protocol!=='file:'||source.startsWith('data:'))
  ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(45,y,810,188,20);ctx.fill()
  if(hasPhoto){
   const im=new Image();im.src=source;await im.decode().catch(()=>{})
   if(cardVersion!==n)return
   const s=Math.min(im.width,im.height)
   if(s)ctx.drawImage(im,(im.width-s)*(source!==r.photo&&art==='meadow'?.88:.5),(im.height-s)/2,s,s,677,y+15,158,158)
  }
  const width=hasPhoto?578:748
  ctx.fillStyle='#b04d20';ctx.font='bold 29px sans-serif'
  const line=(str,y)=>{
   const chars=Array.from(str)
   while(chars.length&&ctx.measureText(chars.join('')+'…').width>width)chars.pop()
   const rest=str.slice(chars.join('').length)
   ctx.fillText(chars.join('')+(rest?'…':''),76,y)
   return rest
  }
  line((dates?pretty(r.date)+' · ':'')+r.title,y+52)
  ctx.fillStyle='#47392e';ctx.font='30px sans-serif'
  const rest=line(r.note.replace(/\s+/g,' '),y+108)
  if(rest)line(rest,y+152)
 }
 ctx.fillStyle='#896c54';ctx.font='26px sans-serif';ctx.fillText('给日常添点新鲜，让回忆自然发生。',60,c.height-48)
 c.dataset.ready=rows.length?'yes':''
}
function download(data,name){
 const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function sendCard(share=false){
 const c=$('preview')
 if(!c.dataset.ready)return toast('请选好小事，等预览完成')
 c.toBlob(async blob=>{
  const file=new File([blob],'回忆明信片.png',{type:'image/png'})
  if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return}catch(err){if(err.name==='AbortError')return}
  }
  download(blob,file.name)
  if(share)toast('当前环境不支持直接分享，已保存图片')
 })
}
const memoryActions={
 upload:()=>$('upload').click(),audio,removeFile:k=>{draft[k]='';refreshMedia()},
 storeSimple:()=>storeRecord(true),storeRecord:()=>storeRecord(),viewRecord,
 editRecord:k=>compose(null,recordBy(k)),
 deleteRecord:k=>ask('删除这条回忆？','文字、照片和声音将一起删除，无法恢复。',()=>{
  state.entries=state.entries.filter(x=>x.id!==k)
  if(state.day.done===k)state.day.done=state.entries.find(x=>x.date===state.day.key)?.id||false
  correctCard();update('已删除')
 }),
 focusDate:k=>{focusDate=k;render();document.querySelector('.dateStrip .selected')?.scrollIntoView({block:'nearest',inline:'center'})},
 archiveTab:k=>{archiveTab=k;render()},
 prevMonth:()=>{month=shift(month+'-01',0,-1).slice(0,7);render()},
 nextMonth:()=>{if(month<dayStr().slice(0,7)){month=shift(month+'-01',0,1).slice(0,7);render()}},
 openSaved:k=>{const x=findIdea(k);modal(x.title,`<p>${e(x.desc.replace('|',''))}</p><div class="actions">${btn('savedTry','我试了','primary','Check',k)}</div>`)},
 savedTry:k=>compose(findIdea(k)),
 weekly:()=>{
  const rows=week(),list=unique(rows.map(x=>x.date)).slice(0,3).map(date=>rows.find(r=>r.date===date&&r.note)||rows.find(r=>r.date===date))
  const title=list.length>1&&list.every(x=>x.cat===list[0].cat)?'这周的'+list[0].cat:'这周的小事'
  modal(title,`<p class="muted">最近七天 · ${list.some(x=>x.note)?'翻翻这些瞬间':'你试过的小事'}</p>`+(entryList(list)||empty('这周还没有记录','等你想写的时候再来。')))
 },
 poster:()=>poster(thisMonth()),onePoster:key=>poster([recordBy(key)]),downloadCard:()=>sendCard(),shareCard:()=>sendCard(true)
}
document.addEventListener('change',ev=>{if(ev.target.id==='month'&&ev.target.value&&ev.target.validity.valid){month=ev.target.value;render()}})
