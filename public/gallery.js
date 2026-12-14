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
export const slides = new Map([[5,'audi'],[745,'porsche'],[6,'mclaren']])
export const photo = id => 'assets/'+slides.get(id)+'.webp'

export function gallery(cars,detail) {
  const stage=$('.stage'), viewer=$('#viewer'), scene=$('.scene'), picks=[...slides.keys()].map(id=>cars.find(c=>c.id===id))
  let index=0, start, zoom=1, x=0, y=0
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
  function show(step) {
    index=(index+step+picks.length)%picks.length
    const car=picks[index], title=car.make+' '+car.model
    scale(1)
    if(step){
      const img = new Image()
      img.src=photo(car.id)
      img.alt='Ilustrasi '+title
      img.style.opacity=0
      scene.append(img)
      img.decode().then(()=>{
        if(img!==scene.lastElementChild)return
        img.style.opacity=1
        setTimeout(()=>{while(img.parentElement && img.previousElementSibling)img.previousElementSibling.remove()},450)
      }).catch(()=>{if(img===scene.lastElementChild)scene.replaceChildren(img)})
    }
    $('.emblem').innerHTML=index===0 ? '<svg width="66" height="24" viewBox="0 0 66 24" fill="none" stroke="currentColor" stroke-width="1.7">'+[11,26,41,56].map(cx=>'<circle cx="'+cx+'" cy="12" r="9"/>').join('')+'</svg>' : car.make
    $('h1').classList.toggle('long',title.length>10)
    $('#carname').innerHTML=title+' <span>'+car.year+'</span>'
    $('#featured').setAttribute('aria-label','Detail '+title+' '+car.year)
    $('#specs').innerHTML=[['gauge','Tenaga',car.hp,'HP'],['clock','0–60 mph',car.sprint.toLocaleString('id'),'dtk'],['engine','Mesin',car.engine.split(' ')[0].replace('.',','),'L']].map(([ic,k,v,u])=>`<div><dt>${icon(ic,18)}${k}</dt><dd>${v} <small>${u}</small></dd></div>`).join('')
    $('#counter').innerHTML='0'+(index+1)+'<i></i><span>03</span>'
  }
  show(0)
  $('#featured').onclick=()=>detail(picks[index])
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
    scale(1)
    full.focus({preventScroll:true})
  }
  document.addEventListener('keydown',e=>{
    if($('dialog[open]:not(#viewer)') || (!viewer.open && scrollY>200) || /INPUT|SELECT/.test(e.target.tagName))return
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
    const current=['#katalog','#analitik','#ringkasan'].find(id=>$(id).getBoundingClientRect().top<innerHeight*.35)
    all('nav a').forEach(a=>a.hash===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  position()
  addEventListener('scroll',position,{passive:true})
}
