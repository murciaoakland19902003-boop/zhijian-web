const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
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
addEventListener('scroll',scrollState,{passive:true})
addEventListener('load',scrollState)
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
  select.onchange=()=>{location.href=(archive?'archive':'notes')+'.html'+(select.value?'?cat='+encodeURIComponent(select.value):'')}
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
