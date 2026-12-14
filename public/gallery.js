export const $ = s => document.querySelector(s)
export const all = s => [...document.querySelectorAll(s)]
const paths = {
  home:'M3 10 12 3l9 7v10H3Z M9 20v-7h6v7',
  chart:'M4 20v-7m5 7V8m5 12V4m5 16V9',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  info:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0M12 11v6m0-10v.4',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',down:'m6 9 6 6 6-6',close:'m6 6 12 12M6 18 18 6',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 0 0-14 0M15 15l6 6',
  gauge:'M3 18a10 10 0 1 1 18 0H3Zm9-4 5-6M5 12l1 .3M8 7l.6 1M12 5v1m7 6-1 .3',
  clock:'M4 14a8 8 0 1 0 16 0 8 8 0 0 0-16 0M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4',
  engine:'M6 8h3l2-2h6v3h2v3l3-2v8l-3-2v2h-9l-3-3H5V9ZM2 9v6m0-3h3m5-9h6m-3 0v3',
  car:'M2 16V12l2-2 2-5h12l2 5 2 2v6H2ZM4 10h16M5 14h3m8 0h3M4 18v2h2v-2m12 0v2h2v-2',
  layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  dollar:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 1 1 0 4H9m3-10v2m0 8v2'
}
export const icon = (name,size=19) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='chart'?2.4:1.65}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
all('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon))
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')

export const nameOf = c => c.make+' '+c.model
export const source = media => 'photos/'+media.id+'.webp'
const missing = new Set()
const perPage = 12
const featured = ['McLaren 600LT','Porsche 911 Turbo S','Ferrari SF90 Stradale','Lamborghini Huracan','Audi R8','Bugatti Chiron','Ford GT','Aston Martin DB11']
export const blank = () => {
  const box=document.createElement('div')
  box.className='unavailable'
  box.innerHTML=icon('car',36)+'<span>Foto belum tersedia</span>'
  return box
}

export function picture(car,media,lazy=false){
  const key=nameOf(car)
  if(!media || missing.has(key))return blank()
  const img=new Image()
  img.alt=key
  img.decoding='async'
  img.loading=lazy?'lazy':'eager'
  img.onerror=()=>{
    if(lazy && img.getAttribute('src').startsWith('thumbs/')){
      img.src=source(media)
      return
    }
    missing.add(key)
    img.replaceWith(blank())
  }
  img.src=lazy?'thumbs/'+media.id+'.webp':source(media)
  return img
}

export function credit(card){
  const p=document.createElement('p')
  p.className='caption'
  const link=(href,title)=>{
    const a=document.createElement('a')
    a.href=href
    a.textContent=title
    a.target='_blank'
    a.rel='noopener'
    return a
  }
  p.append(link(card.origin,card.title),' · '+card.artist+' · ',link(card.terms,card.license),' · WebP, ukuran disesuaikan')
  return p
}

export function paginate(el,page,total,size,label,change){
  el.hidden=!total
  el.replaceChildren()
  if(!total)return
  const last=Math.ceil(total/size)
  const start=Math.max(1,Math.min(last-4,page-2))
  el.innerHTML=`<span>${(page-1)*size+1}–${Math.min(total,page*size)} dari ${total} ${label}</span><div></div>`
  const prefix=label==='model'?'Halaman galeri ':'Halaman '
  function button(n,html,desc){
    const b=document.createElement('button')
    b.innerHTML=html
    b.setAttribute('aria-label',prefix+desc)
    if(n===page)b.setAttribute('aria-current','page')
    b.disabled=n<1||n>last
    b.onclick=()=>change(n)
    el.lastChild.append(b)
  }
  button(page-1,icon('left'),'sebelumnya')
  for(let i=start;i<=Math.min(start+4,last);i++)button(i,i,i)
  button(page+1,icon('right'),'berikutnya')
}

export function gallery(photos,detail,select){
  const stage=$('.stage'), viewer=$('#viewer'), scene=$('.scene')
  let picks=[],index=0,start,zoom=1,x=0,y=0,page=1,version=0
  const media=c=>photos[nameOf(c)]
  const priority=c=>{
    const rank=featured.indexOf(nameOf(c))
    return rank<0?999:rank
  }
  // Limit network use even in browsers that eagerly fetch nearby 'lazy' images.
  const observer = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting || !target.isConnected)continue
      observer.unobserve(target)
      const car=picks[Number(target.dataset.index)]?.[0]
      if(car)target.replaceChildren(picture(car,media(car),true))
    }
  },{rootMargin:'120px'})
  function cards(){
    observer.disconnect()
    const grid=$('#collection')
    grid.replaceChildren()
    $('#model-count').textContent=picks.length+' model'
    const offset=(page-1)*perPage
    for(const [i,group] of picks.slice(offset,offset+perPage).entries()){
      const c=group[0]
      const tile=document.createElement('article')
      tile.className='glass vehicle'
      const years=[...new Set(group.map(row=>row.year))].sort()
      const period=years.length===1?years[0]:years[0]+'–'+years.at(-1)
      tile.innerHTML=`<button class="cover" aria-label="Lihat ${nameOf(c)} di ringkasan"></button>
        <div class="identity"><small>${c.make} · ${period}</small><h3>${c.model}</h3></div>
        <div class="foot"><button class="entries">${group.length} entri ${icon('right',14)}</button>
        <button class="inspect">Detail ${icon('info',16)}</button></div>`
      const cover=tile.querySelector('.cover')
      cover.dataset.index=String(i+offset)
      observer.observe(cover)
      cover.onclick=()=>{
        index=i+offset
        show(0)
        $('#ringkasan').scrollIntoView()
        $('#featured').focus({preventScroll:true})
      }
      tile.querySelector('.entries').onclick=()=>select(c)
      tile.querySelector('.inspect').onclick=()=>detail(c)
      grid.append(tile)
    }
    paginate($('#gallery-pages'),page,picks.length,perPage,'model',n=>{
      page=n
      cards()
      $('#galeri').scrollIntoView()
      $('.cover')?.focus({preventScroll:true})
    })
  }
  function sort(){
    const current=picks[index]?.[0]
    const order=$('#order').value
    picks.sort(([a],[b])=>order==='featured'
      ? priority(a)-priority(b)||nameOf(a).localeCompare(nameOf(b))
      : (order==='az'?1:-1)*nameOf(a).localeCompare(nameOf(b)))
    index=Math.max(0,picks.findIndex(([c])=>c===current))
    page=1
    cards()
  }
  $('#order').onchange=()=>{sort();show(0)}
  function refresh(rows){
    const groups=new Map()
    for(const row of rows){
      if(!groups.has(nameOf(row)))groups.set(nameOf(row),[])
      groups.get(nameOf(row)).push(row)
    }
    picks=[...groups.values()]
    index=-1
    sort()
    stage.hidden=!picks.length
    if(picks.length)show(0)
  }
  const tick = Array.from({length:280},(_,i)=>{
    const a = Math.PI*(i+.5)/280
    const u = 600-599*Math.cos(a), v = 4+96*Math.sin(a)
    return 'M'+u+','+v+'l'+(3*Math.cos(a))+',-'+(i%5===0?10:5)
  }).join('')
  $('.arc').innerHTML=`<svg viewBox="0 0 1200 110" preserveAspectRatio="none"><path d="${tick}" opacity=".73" stroke="#e2f2ff" stroke-width="1"/></svg>`
  function scale(n){
    zoom=Math.max(1,Math.min(2.5,n))
    stage.style.setProperty('--scale',zoom)
    stage.style.touchAction=zoom>1?'none':'pan-y pinch-zoom'
    $('#minus').disabled=zoom===1
    $('#plus').disabled=zoom===2.5
    stage.style.setProperty('--dx','0px')
    stage.style.setProperty('--dy','0px')
  }

  function show(step){
    if(!picks.length)return
    const serial=++version
    index=(index+step+picks.length)%picks.length
    const car=picks[index][0], title=nameOf(car), card=media(car)
    scale(1)
    const label=$('.credit')
    const img=picture(car,card)
    const valid=img instanceof HTMLImageElement
    label.hidden=!valid
    if(valid){
      label.href=card.origin
      label.textContent=card.artist+' · '+card.license+' ↗'
    }
    function paint(ready){
      if(serial!==version)return
      scene.replaceChildren(ready?img:blank())
      label.hidden=!ready
      $('.zoom').hidden=!ready && !viewer.open
      $('#plus').disabled=!ready
      stage.style.setProperty('--photo',ready?'url("'+source(card)+'")':'none')
    }
    if(!valid)paint(false)
    else if(img.complete && img.naturalWidth)paint(true)
    else{
      scene.replaceChildren()
      stage.style.setProperty('--photo','none')
      img.decode().then(()=>paint(true),()=>paint(false))
    }
    $('.emblem').textContent=car.make
    $('h1').classList.toggle('long',car.model.length>15)
    $('#carname').innerHTML=car.model+' <span>'+car.year+'</span>'
    $('#featured').setAttribute('aria-label','Detail '+title+' '+car.year)
    const motor=car.engine?.endsWith(' L')?[car.engine.slice(0,-2).replace('.',','),'L']:[car.engine?.includes('Electric')?'Listrik':car.engine?.includes('Hybrid')?'Hybrid':'—','']
    $('#specs').innerHTML=[['gauge','Tenaga',car.hp,'HP'],['clock','0–60 mph',car.sprint.toLocaleString('id'),'dtk'],['engine','Mesin',...motor]].map(([ic,k,v,u])=>`<div><dt>${icon(ic,18)}${k}</dt><dd>${v} <small>${u}</small></dd></div>`).join('')
    $('#counter').innerHTML=String(index+1).padStart(2,'0')+'<i></i><span>'+picks.length+'</span>'
    $('#prev').disabled=$('#next').disabled=picks.length===1
  }
  $('#featured').onclick=()=>detail(picks[index][0])
  $('#prev').onclick=()=>show(-1)
  $('#next').onclick=()=>show(1)
  $('#plus').onclick=()=>scale(zoom+.25)
  $('#minus').onclick=()=>scale(zoom-.25)
  const full=$('#expand')
  full.onclick=()=>{
    if(viewer.open)return viewer.close()
    $('.mount').append(stage)
    viewer.showModal()
    full.innerHTML=icon('close')
    full.setAttribute('aria-label','Tutup layar penuh')
    full.focus()
  }
  viewer.onclose=()=>{
    $('#ringkasan').prepend(stage)
    full.innerHTML=icon('expand')
    full.setAttribute('aria-label','Layar penuh')
    show(0)
    if(!$('.zoom').hidden)full.focus({preventScroll:true})
  }
  document.addEventListener('keydown',e=>{
    if(stage.hidden || $('dialog[open]:not(#viewer)') || (!viewer.open && scrollY>200) || /INPUT|SELECT/.test(e.target.tagName))return
    if(e.key==='ArrowRight')show(1)
    if(e.key==='ArrowLeft')show(-1)
    if(e.key==='Escape')scale(1)
  })
  stage.onpointerdown=e=>{if(!e.target.closest('button'))start=[e.clientX,e.clientY]}
  stage.onpointercancel=()=>start=null
  stage.onpointerup=e=>{
    if(!start)return
    const dx=e.clientX-start[0]
    if(zoom===1 && Math.abs(dx)>55 && Math.abs(dx)>Math.abs(e.clientY-start[1]))show(dx<0?1:-1)
    start=null
  }
  stage.onpointermove=e=>{
    if(e.target.closest('button') || ((reduced.matches || e.pointerType==='touch') && zoom===1))return
    const box=stage.getBoundingClientRect()
    x=e.clientX/box.width-.5
    y=(e.clientY-box.top)/box.height-.5
    stage.style.setProperty('--x',50+x*100+'%')
    stage.style.setProperty('--y',50+y*100+'%')
    stage.style.setProperty('--dx',zoom===1?x*5+'px':-x*(zoom-1)*85+'vw')
    stage.style.setProperty('--dy',zoom===1?y*6+'px':-y*(zoom-1)*20+'vw')
  }
  stage.onpointerleave=()=>{if(zoom===1)scale(1)}
  function position(){
    $('header').classList.toggle('docked',scrollY>45)
    const current=['#katalog','#analitik','#galeri','#ringkasan'].find(id=>$(id).getBoundingClientRect().top<innerHeight*.35)
    all('nav a').forEach(a=>a.hash===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  position()
  addEventListener('scroll',position,{passive:true})
  return refresh
}
