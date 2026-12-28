const panel=$('panel')
let page='today',undo=null,toastTimer,confirmAction,closeAction
function ic(n,size=20){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[n]||''}</svg>`
}
const btn=(a,text,cl='',icon='',key='',attr='')=>`<button type="button" class="${cl}" data-a="${a}" data-k="${e(key)}" ${attr}>${icon?ic(icon):''}${text}</button>`
const round=(a,label,icon,key='',cl='')=>btn(a,'','round '+cl,icon,key,`aria-label="${label}" title="${label}"`)
const chip=(a,label,key,on)=>btn(a,label,'chip'+(on?' selected':''),'',key,`aria-pressed="${!!on}"`)
const options=(a,items,current)=>`<div class="chips">${items.map(([k,v])=>chip(a,v,k,k===current)).join('')}</div>`
function toast(message){
 clearTimeout(toastTimer)
 const el=$('toast')
 ;(panel.open?panel:document.body).append(el)
 el.textContent=message
 el.classList.add('show')
 toastTimer=setTimeout(()=>el.classList.remove('show'),2800)
}
function dismiss(){
 if(panel.contains($('toast')))document.body.append($('toast'))
 closeAction?.()
 closeAction=null
 panel.close()
 panel.innerHTML=''
}
function modal(title,content,onClose){
 const active=panel.open
 if(panel.contains($('toast')))document.body.append($('toast'))
 closeAction?.()
 closeAction=onClose
 panel.innerHTML=`<div class="modalbar"><h2 id="panelTitle">${e(title)}</h2>${round('close','关闭','X')}</div><section class="sheet">${content}</section>`
 if(!active)panel.showModal()
 panel.scrollTop=0
 panel.querySelector('.round').focus({preventScroll:true})
}
function ask(title,message,fn,label='确认删除'){
 confirmAction=fn
 modal(title,`<p>${e(message)}</p><div class="actions">${btn('close','取消','soft')+btn('confirm',label,'primary')}</div>`)
}
function render(){
 const p=state.prefs
 if(page==='today'&&!p.daily)page='wishes'
 if(page==='wishes'&&p.asked&&!p.wish)page='today'
 document.documentElement.className=(p.big?'large ':'')+(p.less?'less':'')
 const tabs=[...(p.daily?[['today','今天','Sun']]:[]),...(p.wish||!p.asked?[['wishes','人生清单','Flag']]:[]),['archive','回忆','BookHeart']]
 $('top').innerHTML=`<button class="brand" data-a="home"><img src="assets/sun.svg" alt="">今天有点不同</button>
 <nav aria-label="主导航">${tabs.map(([k,s,i])=>btn('nav',s,page===k?'active':'',i,k,page===k?'aria-current="page"':'')).join('')}</nav>
 <div class="tools">${round('reminder','提醒','Bell','',p.remind?'on':'')+round('settings','设置','Settings')}</div>`
 $('main').innerHTML=page==='today'?today():page==='wishes'?wishPage():archive()
}
function go(to){
 dismiss()
 undo=null
 if(to==='archive'&&page!=='archive')focusDate=''
 page=to
 render()
 window.scrollTo(0,0)
}
function update(msg=''){
 save()
 render()
 if(msg)toast(msg)
}
function today(){
 const d=state.day,x=ideaOrStep(d.current),entry=state.entries.find(r=>r.id===d.done)
 const off=d.rest||d.done,tag=d.rest?'休息一下':d.done?'今日回忆':x?.wish?'心愿的一步':'今日小事'
 const name=d.rest?'今天，慢慢来':d.done?'今天收好了':x?.title||'换个条件试试'
 const desc=d.rest?'不安排什么，也很好。|明天再来看看新点子吧。':d.done?(entry?.note||entry?.title||'明天再见。'):x?.desc||'当前没有合适的小事，可以放宽推荐条件。'
 const f=d.filter,filterOn=f.easy||f.place||f.pair||f.time!==5
 const fav=state.bookmarks.includes(d.current)
 const cover=d.rest?'tea':entry?recordArt(entry):x?.art||'window'
 const illustrated=findIdea(entry?.idea||(!d.rest&&!d.done?d.current:''))
 const detail=x&&!x.wish?[[ 'Clock3',x.min===1?'1 分钟内':x.min+' 分钟'],['MapPin',x.place==='*'?'随时随地':placeNames[f.place]||placeNames[x.place[0]]],[x.pair?'MessagesSquare':'UserRound',x.pair?'一起互动':'一个人']]:[]
 return `<div class="dateRow"><div class="date">${ic('CalendarDays',22)}${pretty(d.key)}<span>星期${'日一二三四五六'[dateOf(d.key).getDay()]}</span></div>
 ${off?btn('archive','我的回忆','link','BookOpen'):btn('filter',filterOn?'已筛选':'调整推荐','link'+(filterOn?' accent':''),'SlidersHorizontal')}</div>
 <section class="hero ${isScene(cover)?'panorama':''}" style="--art:url('${mediaPath(cover)}')">
 ${illustrated?artButton(illustrated,'scene'):'<div class="scene"></div>'}
 ${x&&!off&&!x.wish?round('bookmark',fav?'取消收藏':'收藏这件小事','Heart',x.id,'favorite '+(fav?'liked':'')):''}
 <div class="copy"><div class="tag">${ic('Sparkles',18)}${tag}</div>
 <h1 class="${name.length>8?'longTitle':''}">${e(name)}</h1>
 <div class="description">${e(desc).replace('|','<br>')}</div>
 ${off?'':`<div class="meta">${detail.map(([i,v])=>`<span>${ic(i,17)}${v}</span>`).join('')}</div>`}
 <div class="actions">${d.rest?btn('resume','看看今天的小事','primary','Sun'):d.done?btn('viewRecord','翻开回忆','primary','BookOpen',d.done):x?btn('try','我试了','primary','Check')+btn('swap','换一件','secondary','Shuffle'):btn('filter','调整推荐','primary','SlidersHorizontal')+btn('prefs','推荐偏好','secondary')}</div></div>
 </section>
 ${!off&&undo?feedback():''}
 <div class="shortcuts">
 ${(off?[['bookmarkPage','收藏的小事','看看心动过的点子','light']]:[['easy','想轻松一点','来件一分钟的小事','light']]).concat([['own','我有自己的点子','留住此刻的小发现','write'],off?['archive','翻翻回忆','再看一眼那些瞬间','rest']:['rest','今天就歇歇','给自己放个小假','rest']]).map(([a,title,sub,sk])=>btn(a,`${artIcon(sk)}<span><b>${title}</b><small>${sub}</small></span>${ic('ChevronRight',18)}`,'tile '+sk)).join('')}
 </div>`
}
function feedback(){
 const d=state.day
 return `<aside class="feedback"><div class="chips"><span>刚才那件</span>${undo.x?.wish?'':[['skip','以前做过了'],['avoid','今天不方便'],['quiet','不喜欢这类']].map(([k,label])=>chip('reason',label,k,k===undo.reason)).join('')}${btn('undo','撤销','link','Undo2')+round('hide','收起','X')}</div>
 ${d.swaps>=3?`<div class="chips">此刻想试试${['在家','通勤中','只有一分钟','想和人聊聊'].map((s,i)=>chip('quick',s,i,false)).join('')}</div>`:''}</aside>`
}
function swap(){
 const d=state.day
 const before={day:structuredClone(d),history:state.history.slice(),x:ideaOrStep(d.current),reason:'',prefs:structuredClone(state.prefs)}
 if(!pick(d.current)){toast('暂时没有其他符合条件的点子，试试调整推荐');return}
 undo=before
 d.swaps++
 update()
}
function reason(k){
 const x=undo.x,d=state.day
 if(undo.reason===k)k=''
 for(const prop of ['skip','quiet'])state.prefs[prop]=undo.prefs[prop].slice()
 d.avoid=undo.day.avoid.slice()
 if(k==='skip')state.prefs.skip=unique([...state.prefs.skip,x.id])
 if(k==='quiet')state.prefs.quiet=unique([...state.prefs.quiet,x.cat])
 if(k==='avoid')d.avoid=unique([...d.avoid,condition(x)])
 undo.reason=k
 correctCard()
 update(({skip:'以后不再推荐这一件',quiet:'以后少推荐「'+x.cat+'」',avoid:'今天避开类似的小事'})[k]||'已取消反馈')
}
let filterDraft
function filters(f){
 filterDraft=f
 modal('调整今天的推荐',`<p class="muted">想选哪项都可以，明天自动恢复。</p>
 <h3>我现在…</h3>${options('place',[['','不限'],...Object.entries(placeNames)],f.place)}
 <h3>想花多少时间？</h3>${options('time',[[1,'一分钟内'],[3,'三分钟内'],[5,'五分钟内']],f.time)}
 <h3>现在的精力</h3>${options('energy',[[0,'都可以'],[1,'想轻松点']],+f.easy)}
 <h3>和谁一起？</h3>${options('pair',[['','自己就好'],['一起','想和人聊聊']],f.pair)}
 <div class="actions">${btn('resetFilter','重置','soft')+btn('applyFilter','给我一个点子','primary','Sparkles')}</div>`)
}
function applyFilter(f){
 const d=state.day,pre=structuredClone(d)
 d.filter=f;d.avoid=[]
 if(!pick(d.current)&&!pick()){
  state.day=pre;toast('没有符合条件的小事，试试其他选择');return
 }
 undo=null
 dismiss()
 update()
}
function bookmark(key){
 const b=state.bookmarks,found=b.includes(key)
 state.bookmarks=found?b.filter(k=>k!==key):[key,...b]
 update(found?'已取消收藏':'已收进「回忆 · 收藏」')
}
function artButton(idea,kind){
 const style=kind==='scene'?'':' style="--art:url(\''+mediaPath(idea.art)+'\')"'
 return btn('inspectArt','','illustrated '+kind,'',idea.id,'aria-label="查看完整插画 · '+e(idea.title)+'" title="查看完整插画"'+style)
}
function inspectArt(key){
 const x=findIdea(key)
 if(!x)return
 const frame=document.createElement('dialog')
 frame.className='artFrame'
 frame.setAttribute('aria-label',x.title)
 frame.innerHTML=`<div class="fullArt ${isScene(x.art)?'':'original'}"><img src="${mediaPath(x.art)}" alt="${e(x.title)}"></div>
 <div class="artText"><small>${e(x.cat)} · 今日小事</small><h2>${e(x.title)}</h2><p>${e(x.desc.replace('|',''))}</p></div>`
 const close=document.createElement('button')
 close.className='round'
 close.innerHTML=ic('X')
 close.setAttribute('aria-label','关闭插画')
 close.onclick=()=>frame.close()
 frame.append(close)
 frame.addEventListener('click',ev=>{if(ev.target===frame)frame.close()})
 frame.onclose=()=>frame.remove()
 document.body.append(frame)
 frame.showModal()
}
const actions={
 inspectArt,
 close:dismiss,confirm:()=>{dismiss();confirmAction()},home:()=>go(state.prefs.daily?'today':'wishes'),nav:go,
 archive:()=>{archiveTab='all';focusDate='';go('archive')},bookmarkPage:()=>{archiveTab='saved';go('archive')},
 try:()=>compose(ideaOrStep(state.day.current)),own:()=>compose(),bookmark,swap,reason,
 undo:()=>{
  for(const prop of ['skip','quiet'])state.prefs[prop]=undo.prefs[prop]
  state.day=undo.day;state.history=undo.history;undo=null;update()
 },
 hide:()=>{undo=null;render()},
 rest:()=>{undo=null;state.day.rest=true;update('今天不会再提醒你了')},
 resume:()=>{state.day.rest=false;update()},
 filter:()=>filters({...state.day.filter}),
 place:k=>filters({...filterDraft,place:k,easy:false}),time:k=>filters({...filterDraft,time:+k,easy:false}),
 energy:k=>filters({...filterDraft,easy:!!+k,...(+k?{time:1,pair:'',place:''}:{})}),
 pair:k=>filters({...filterDraft,pair:k,...(k?{easy:false,time:5}:{})}),
 resetFilter:()=>filters(defaultFilter()),applyFilter:()=>applyFilter(filterDraft),
 easy:()=>applyFilter({...defaultFilter(),easy:true,time:1}),
 quick:k=>applyFilter({...defaultFilter(),...[{place:'家'},{place:'车'},{time:1},{pair:'一起'}][+k]}),
 ...memoryActions,...wishActions,...settingsActions
}
document.addEventListener('click',event=>{
 const t=event.target.closest('button[data-a]')
 if(!t||t.disabled)return
 if(!panel.open&&state.day.key!==dayStr()){startDay();undo=null;month='';update('新的一天开始了');return}
 const fn=actions[t.dataset.a]
 if(fn)fn(t.dataset.k,t)
})
panel.addEventListener('cancel',ev=>{ev.preventDefault();dismiss()})
panel.addEventListener('click',ev=>{
 if(ev.target===panel){const r=panel.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dismiss()}
})
async function init(){
 try{state=await openDB()}catch{state=initial();storageWarning()}
 if(window.BroadcastChannel){
  channel=new BroadcastChannel('different-local')
  channel.onmessage=({data})=>{
   if(data<=state.rev)return
   if(panel.open){stale=true;storageWarning()}else location.reload()
  }
 }
 if(startDay())save()
 render()
 ready=true
 desktop=window.hasTray===true
 if(desktop)syncDesktop()
 if(location.protocol!=='file:'&&navigator.serviceWorker)navigator.serviceWorker.register('./sw.js').catch(()=>{})
 tick()
 setInterval(tick,20000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
}
init()
