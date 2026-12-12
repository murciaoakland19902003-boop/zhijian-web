const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
function initPage(signal){
 const listen=(name,fn,opts={})=>window.addEventListener(name,fn,{...opts,signal})
 const dark=()=>document.documentElement.classList.contains('dark')
const theme=()=>{
 $('#night').setAttribute('aria-pressed',dark())
 $('#night').title=dark()?'日间模式':'夜读模式'
}
theme()
$('#night').onclick=()=>{
 document.documentElement.classList.toggle('dark')
 try{localStorage.theme=dark()?'dark':'light'}catch{}
 theme()
}
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
function scrollState(){
 $('#top').hidden=scrollY<500
 if($('progress')) $('progress').value=scrollY/Math.max(1,$('.text').getBoundingClientRect().bottom+scrollY-innerHeight)
}
listen('scroll',scrollState,{passive:true})
listen('load',scrollState)
$('#top').onclick=()=>scrollTo(0,0)
if($('#scene')){
 const slides=[['summer','夏日，少女在电车上听歌望海'],['maple','红叶落下时'],['sea','海风与远山']]
 let i=0
 function slide(step){
  i=(i+step+slides.length)%slides.length
  $('#scene').src='images/'+slides[i][0]+'.webp'
  $('#scene').alt=slides[i][1]
  $('#counter').textContent='0'+(i+1)
  $('.track').style.setProperty('--step',i)
 }
 $('#prev').onclick=()=>slide(-1)
 $('#next').onclick=()=>slide(1)
}
const dialog=$('dialog')
dialog.onclick=()=>dialog.close()
all('figure img,article img').forEach(img=>{
 img.tabIndex=0
 img.setAttribute('role','button')
 img.onclick=()=>{
  $('dialog img').src=img.src
  $('dialog div').textContent=img.alt
  dialog.showModal()
 }
 img.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();img.click()}}
})
function buttons(parent,values,active,change){
 const box=document.createElement('div')
 box.className='buttons'
 parent.append(box)
 values.forEach(value=>{
  const b=document.createElement('button')
  b.textContent=value
  b.setAttribute('aria-pressed',value===active)
  box.append(b)
  b.onclick=()=>{
   for(const el of box.children)el.setAttribute('aria-pressed',el===b)
   change(value)
  }
 })
}
if($('#albums'))buttons($('#albums'),['全部','耳机里','屏幕内','生活切片'],'全部',v=>all('figure').forEach(f=>f.hidden=v!=='全部'&&v!==f.dataset.kind))
if($('#filters')){
 const filters=$('#filters'),results=$('#results'),params=new URLSearchParams(location.search)
 const archive=$('#archive')
 const counts=new Map()
 for(const p of entries)counts.set(p.cat,(counts.get(p.cat)||0)+1)
 const categories=[['',entries.length],...[...counts].sort((a,b)=>b[1]-a[1])]
 let cat=counts.has(params.get('cat'))?params.get('cat'):''
 let query=''
 if($('#search')){
  const input=document.createElement('input')
  input.type='search'
  input.placeholder='搜索标题、正文或分类…'
  input.setAttribute('aria-label','搜索札记')
  input.value=query=params.get('q')||''
  input.oninput=()=>{query=input.value;render()}
  filters.append(input)
  input.focus()
 }else{
  const select=document.createElement('select')
  select.setAttribute('aria-label','分类')
  for(const [key,n] of categories){
   const label=key||'全部分类'
   select.add(new Option(label+'　'+n+' 篇',key))
   if(archive){
    const a=document.createElement('a')
    a.href=key?'archive.html?cat='+encodeURIComponent(key):'archive.html'
    a.textContent=label
    const count=document.createElement('span')
    count.textContent=n
    a.append(count)
    if(cat===key)a.setAttribute('aria-current','true')
    filters.append(a)
   }
  }
  select.value=cat
  select.onchange=()=>{visit((archive?'archive':'notes')+'.html'+(select.value?'?cat='+encodeURIComponent(select.value):''))}
  filters.append(select)
 }
 function render(){
  const needle=query.trim().toLowerCase()
  const matches=entries.filter(p=>(!cat||p.cat===cat)&&(!needle||[p.title,p.cat,p.body].join(' ').toLowerCase().includes(needle)))
  $('#count').textContent=matches.length?(cat?cat+'　·　':'')+'共 '+matches.length+' 篇　·　按修改时间排列':'没有找到札记，试试其他关键词。'
  results.replaceChildren()
  let last='',box
  for(const p of matches){
   const y=p.date.slice(0,4)
   if(last!==y){
    last=y
    const h=document.createElement('h2');h.textContent=y;h.id="year-"+y
    box=document.createElement('div');box.className='rows'
    results.append(h,box)
   }
   const a=document.createElement('a')
   a.href='note-'+p.slug+'.html'
   for(const [el,t] of [['time',p.date.slice(5,10).replace('-','.')],['b',p.title],['small',p.cat]]){
    if(cat&&el==='small')continue
    const node=document.createElement(el);node.textContent=t;a.append(node)
   }
   if($('#notes')){
    const img=document.createElement('img');img.src='images/thumb-'+p.cover+'.webp';img.style.objectPosition='50% '+p.focus+'%';img.alt='';img.loading='lazy';a.prepend(img)
   }
   box.append(a)
  }
 }
 render()
 if(archive&&/^#year-\d{4}$/.test(location.hash))$(location.hash)?.scrollIntoView()
}


// Each article uses its own anonymous random key, never a browser-wide ID.
const heart=document.querySelector('[data-like]')
if(heart){
 const id=heart.dataset.like, key='paper.like.'+id
 const endpoint='https://zhijian-becoming.crafty-crab-2183.chatgpt.site/api/likes/'+id
 const local=location.protocol==='file:'
 const labelNode=$('#like-label'),countNode=$('#like-count')
 const statusNode=$('#like-status')
 signal.addEventListener("abort",()=>clearTimeout(retry))
 let busy=false, count=null, retry, state
 function read(){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
 }
 function fresh(){
  const a=crypto.getRandomValues(new Uint8Array(16))
  return {token:[...a].map(n=>n.toString(16).padStart(2,'0')).join(''),liked:false,pending:false}
 }
 state=read()||fresh()
 function save(){
  try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
 }
 function draw(message=''){
  heart.setAttribute('aria-pressed',String(state.liked))
  heart.title=state.liked?'取消点赞':'给这篇文章点赞'
  labelNode.textContent=state.liked?'已点赞':'点赞'
  countNode.textContent=count===null?'':String(count)
  statusNode.textContent=message
 }
 async function sync(){
  if(signal.aborted||busy||local)return
  clearTimeout(retry)
  busy=true
  const pending=state.pending, liked=state.liked
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  let success=false
  try{
   const response=await fetch(endpoint,{...(pending?{method:'POST',body:state.token+':'+Number(liked)}:{}),signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(!Number.isSafeInteger(data.count)||data.count<0)throw Error()
   success=true
   count=data.count
   if(pending&&liked===state.liked&&read()?.token===state.token){
    state.pending=false
    save()
   }
   draw(state.pending?'正在同步…':'')
  }catch{
   count=null
   draw(state.pending?'已保存在本机，待同步':'暂时无法获取点赞数')
  }finally{
   clearTimeout(timer)
   busy=false
   if(!signal.aborted&&state.pending)retry=setTimeout(sync,success?0:30000)
  }
 }
 heart.onclick=()=>{
  const old=state
  state={...state,liked:!state.liked,pending:!local}
  if(!save()){
   state=old
   draw('请允许浏览器存储后再点赞')
   return
  }
  if(count!==null)count=Math.max(0,count+(state.liked?1:-1))
  draw(local?'本地预览，仅保存在本机':'正在同步…')
  sync()
 }
 listen('storage',ev=>{
  if(ev.key===key){state=read()||fresh();draw();sync()}
 })
 listen('online',sync)
 listen('pageshow',ev=>{if(ev.persisted){state=read()||fresh();draw();sync()}})
 draw(local?'本地预览，仅保存在本机':'')
 sync()
}

 scrollState()
}
const audio=$('#soundtrack'), toggle=$('#music'), notice=$('#music-status')
const song='松本文紀 · 夢の歩みを見上げて'
let noticeTimer
function announce(text){
 clearTimeout(noticeTimer)
 notice.textContent=text
 noticeTimer=setTimeout(()=>notice.textContent='',3500)
}
function reflect(){
 toggle.setAttribute('aria-pressed',String(!audio.paused))
 toggle.title=(audio.paused?'播放':'暂停')+' · '+song
 toggle.setAttribute('aria-label',toggle.title)
}
audio.volume=.42
audio.onplay=reflect
audio.onpause=reflect
audio.onplaying=()=>announce(song)
function remember(){
 try{sessionStorage.setItem('paper.sound',JSON.stringify([audio.currentTime,!audio.paused]))}catch{}
}
async function play(){
 try{
  if(audio.error)audio.load()
  await audio.play()
 }catch(err){
  if(err.name!=='AbortError')announce(err.name==='NotAllowedError'?'点击音符继续播放':'音乐加载失败，点击重试')
  reflect()
 }
}
toggle.onclick=()=>{
 if(audio.paused)play()
 else{audio.pause();announce('音乐已暂停')}
}
addEventListener('pagehide',remember)
addEventListener('pageshow',()=>reflect())
reflect()
try{
 const [time,on]=JSON.parse(sessionStorage.getItem('paper.sound')||'[0,false]')
 if(time>0)audio.currentTime=time
 if(on)play()
}catch{}

// Keep the same audio element mounted while navigating between posts.
let lifecycle,transition,activePath=location.pathname+location.search
function mount(){
 lifecycle?.abort()
 lifecycle=new AbortController()
 initPage(lifecycle.signal)
}
mount()
async function visit(url,pop=false){
 if(location.protocol==='file:'){location.assign(url);return}
 transition?.abort()
 const request=transition=new AbortController()
 const timer=setTimeout(()=>request.abort(),12000)
 try{
  const result=await fetch(url,{signal:request.signal})
  if(!result.ok)throw Error()
  const doc=new DOMParser().parseFromString(await result.text(),'text/html')
  if(!doc.querySelector('#main')||!doc.querySelector('#soundtrack'))throw Error()
  if(doc.querySelector('#filters')&&typeof entries==='undefined'){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='entries.js';script.onload=resolve;script.onerror=reject
    document.head.append(script)
   })
  }
  if(request!==transition)return
  if(!pop){
   history.replaceState({y:scrollY},'',location.href)
   history.pushState({y:0},'',url)
  }
  activePath=location.pathname+location.search
  document.title=doc.title
  $('meta[name=description]').content=doc.querySelector('meta[name=description]').content
  $('dialog').close()
  for(const selector of ['header','#main'])$(selector).replaceWith(doc.querySelector(selector))
  mount()
  if(!$('#query')&&!$('#filters input'))$('#main').focus({preventScroll:true})
  const target=document.getElementById(new URL(url,location.href).hash.slice(1))
  if(target)target.scrollIntoView({behavior:'instant'})
  else scrollTo({top:pop?history.state?.y||0:0,behavior:'instant'})
 }catch{
  if(request===transition)location.assign(url)
 }finally{clearTimeout(timer)}
}
if(location.protocol!=='file:'){
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]')
  if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||a.target||a.hasAttribute('download'))return
  const u=new URL(a.href)
  if(u.origin!==location.origin||!u.pathname.endsWith('.html')||!u.pathname.startsWith(new URL('.',location.href).pathname))return
  if(u.hash&&u.pathname===location.pathname&&u.search===location.search)return
  e.preventDefault()
  visit(u.href)
 })
 addEventListener('popstate',()=>{if(activePath!==location.pathname+location.search)visit(location.href,true)})
}
