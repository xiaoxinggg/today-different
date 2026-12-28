let wishDraft
const statusNames={active:'进行中',paused:'暂停中',achieved:'已实现',released:'已放下'}
function invite(){
 state.prefs.asked=true;save();render()
 modal('今天收好了',`<img class="banner" src="${mediaPath('walk')}" alt=""><h3>还有件一直想做的事？</h3><p>给它一个月、半年，或者不设期限。随时能在设置里开启「人生清单」。</p>${!state.prefs.remind?btn('reminder','想要每天提醒我','link accent','Bell'):''}<div class="actions">${btn('close','先这样就好','soft')+btn('enableWishes','开启人生清单','primary')}</div>`)
}
function wishPage(){
 const enabled=state.prefs.wish
 const active=state.wishes.filter(w=>w.status==='active'),others=state.wishes.filter(w=>w.status!=='active')
 return `<div class="heading"><h1>人生清单</h1>${enabled?btn('newWish','添加心愿','primary compact','Plus'):btn('decline','只用每日推荐','link')}</div>`+
 (!enabled||!state.wishes.length?`<section class="hero intro" style="--art:url('${mediaPath('walk')}')"><div class="scene"></div><div class="copy"><div class="tag">${ic('Flag',17)}慢慢实现</div><h1>有件一直想做的事？</h1><p>可以是一次独自的旅行，或认识一位新朋友。<br>先从一个小小的下一步开始。</p><div class="actions">${btn(enabled?'newWish':'enableWishes',enabled?'写下第一个心愿':'开启人生清单','primary','Plus')}</div></div></section>`:'')+
 (enabled?`<div class="wishGrid">${[...active,...others].map(w=>{
 const next=w.steps.find(s=>!s.done)
 return btn('viewWish',`<span class="caption">${ic(w.status==='achieved'?'Check':'Flag',17)}${statusNames[w.status]} · ${dateLabel(w.date)}</span><h2>${e(w.name)}</h2><p>${w.status==='active'&&w.date&&w.date<=dayStr()?'约好的日子到了，想怎样继续？':next?'下一步 · '+e(next.name):w.steps.length?'小步骤都走完了':'愿望先放在这里'}</p>`,'wish','',w.id)
 }).join('')}</div>`:'')
}
function suggestions(name){
 const candidates=[
 [/旅|去|城|山|海|出发|游|徒步/,['挑两个想去的地方','选一个空闲的周末，看看交通和预算','定下路线，收拾行囊','出发，留下一件路上遇到的小事']],
 [/认识|交友|朋友|社交|见面/,['找一个自己喜欢的兴趣活动','参加一次，和身边的人聊聊','如果彼此愿意，约好下次见面']],
 [/读|看书|阅读/,['挑一本感兴趣的书','找个舒服的角落，读五分钟','留下最喜欢的一句话']],
 [/跑|运动|游泳|瑜伽|健身/,['选一处方便又舒适的场地','安排一次轻松的尝试','看看哪段时间最适合坚持']],
 [/学|弹|练|画|烘焙|做饭|拍摄/,['选一个想完成的小作品','找一份适合自己的入门教程','抽十分钟试一次','独立完成一次，留个纪念']],
 [/家人|爸|妈|陪伴/,['问问对方有什么想做的事','一起选个空闲的日子','留出一段专心相处的时间']]
 ]
 return (candidates.find(([re])=>re.test(name))?.[1]||['想一想「'+name.slice(0,16)+'」最吸引我的地方','选出一件十分钟能开始的小事','挑个有空的日子，试一试']).map(name=>({id:id(),name,done:false}))
}
function wishForm(w){
 wishDraft=w?structuredClone(w):{id:id(),name:'',date:'',steps:[],status:'active',remind:''}
 modal(w?'编辑心愿':'写下一个心愿',`<label>我想…<input id="wishName" maxlength="60" placeholder="比如，独自去一座小城旅行" value="${e(w?.name)}"></label>
 <h3>给自己多久？</h3><div class="chips">${['一个月','三个月','半年','一年','不限期'].map((t,i)=>btn('deadline',t,'chip','',[1,3,6,12,0][i])).join('')}</div>
 <input aria-label="自定期限" type="date" id="deadline" value="${e(w?.date)}">
 <div class="split"><h3>拆成小步骤（可选）</h3>${btn('suggest','帮我想想','link accent','WandSparkles')}</div>
 <div id="steps"></div>${btn('addStep','添加一步','link','Plus')}
 <label>哪天提醒我（可选）<input type="datetime-local" id="wishReminder" value="${e(w?.remind)}"></label>
 <small>提醒规则和运行条件见右上角的小铃铛。</small>
 <div class="actions">${btn('saveWish','收好心愿','primary','Check')}</div>`)
 stepEditor()
}
function stepEditor(){
 $('steps').innerHTML=wishDraft.steps.map((s,i)=>`<div class="stepEdit"><input aria-label="第${i+1}步" maxlength="80" value="${e(s.name)}" placeholder="写下一件小事">${round('removeStep','移除这一步','X',i)}</div>`).join('')
 $('steps').querySelectorAll('input').forEach((el,i)=>el.oninput=()=>wishDraft.steps[i].name=el.value)
}
function viewWish(k){
 const w=getWish(k),next=w.steps.find(s=>!s.done),active=w.status==='active',p=state.prefs
 const records=state.entries.filter(x=>x.wish===k)
 modal(w.name,`<p class="caption">${statusNames[w.status]} · ${dateLabel(w.date)}</p>
 ${w.remind?`<small>提醒 · ${e(w.remind.replace('T',' '))}</small>`:''}
 ${active&&w.date&&w.date<=dayStr()?'<h3>约好的日子到了，想怎样继续？</h3>':''}
 ${w.steps.map(s=>btn('toggleStep',e(s.name),'step '+(s.done?'checked':''),s.done?'CircleCheck':'Circle',s.id)).join('')}
 ${active&&next?`<div class="nextStep"><small>下一步</small><b>${e(next.name)}</b><div class="chips">${p.daily&&!state.day.done?btn('useStep','作为今日小事','chip','Sun',next.id):''}${btn('stepRecord','做完了，留个回忆','chip','Check',next.id)}</div></div>`:''}
 <div class="chips status">${active?btn('achieved','实现了','chip','Check',k)+btn('pause','暂停','chip','Pause',k)+btn('extend','再等等','chip','Clock',k)+btn('released','放下','chip','Leaf',k):btn('restart','重新开始','chip','Play',k)}
 ${btn('editWish','编辑','chip','Pencil',k)+round('deleteWish','删除心愿','Trash2',k)}</div>
 ${records.length?'<h3>沿途的回忆</h3>'+entryList(records):''}`)
}
function changeStatus(k,status){
 const w=getWish(k)
 w.status=status
 correctCard();undo=null
 update()
 viewWish(k)
}
const wishActions={
 enableWishes:()=>{state.prefs.wish=state.prefs.asked=true;save();go('wishes')},
 decline:()=>{state.prefs.asked=true;save();go('today')},
 newWish:()=>wishForm(),editWish:k=>wishForm(getWish(k)),viewWish,
 deadline:k=>{$('deadline').value=+k?shift(dayStr(),0,+k):''},
 addStep:()=>{wishDraft.steps.push({id:id(),name:'',done:false});stepEditor();$('steps').lastElementChild.firstChild.focus()},
 suggest:()=>{
  const name=$('wishName').value.trim()
  if(!name)return toast('先写下想做的事吧')
  const hints=suggestions(name)
  const before=wishDraft.steps.length
  wishDraft.steps.push(...hints.filter(s=>!wishDraft.steps.some(old=>old.name===s.name)))
  stepEditor()
  if(before===wishDraft.steps.length)toast('这些建议已经在清单里了')
 },
 removeStep:i=>{wishDraft.steps.splice(+i,1);stepEditor()},
 saveWish:()=>{
  const w=wishDraft
  w.name=$('wishName').value.trim()
  if(!w.name)return toast('还没写下你的心愿')
  w.date=$('deadline').value
  w.remind=$('wishReminder').value
  if(w.remind&&w.remind!==getWish(w.id)?.remind&&new Date(w.remind)<=new Date())return toast('请选择将来的提醒时间')
  w.steps=w.steps.filter(s=>s.name.trim())
  state.wishes=[w,...state.wishes.filter(x=>x.id!==w.id)]
  if(w.remind)requestReminder()
  undo=null;correctCard();dismiss();update();viewWish(w.id)
 },
 toggleStep:k=>{
  const step=state.wishes.flatMap(w=>w.steps).find(s=>s.id===k)
  step.done=!step.done
  const owner=ideaOrStep(k).wish
  correctCard();undo=null;update();viewWish(owner)
 },
 useStep:k=>{setIdea(k);state.day.rest=false;save();go('today')},
 stepRecord:k=>compose(ideaOrStep(k)),
 pause:k=>changeStatus(k,'paused'),achieved:k=>changeStatus(k,'achieved'),released:k=>changeStatus(k,'released'),restart:k=>changeStatus(k,'active'),
 extend:k=>{wishForm(getWish(k));$('deadline').focus()},
 deleteWish:k=>ask('删除这个心愿？','已留下的回忆会继续保留。',()=>{
  state.wishes=state.wishes.filter(w=>w.id!==k);undo=null;correctCard();update('心愿已删除')
 })
}
