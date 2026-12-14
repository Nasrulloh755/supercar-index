import {$, icon, reduced} from './gallery.js'
export const fmt=(v,digits=0)=>v.toLocaleString('id-ID',{maximumFractionDigits:digits})
export const usd=v=>'$'+fmt(v)
const avg=(rows,key)=>rows.reduce((s,r)=>s+r[key],0)/rows.length
const palette=['#abdfff','#719ded','#96dfd5','#e7d1aa','#b4a9ee','#7194aa','#577396']
const charts={}
const grid={color:'#c2daf01a'}
const group=(rows,key)=> {
  const map=new Map()
  for(const row of rows){
    if(!map.has(row[key]))map.set(row[key],[])
    map.get(row[key]).push(row)
  }
  return [...map].map(([label,values])=>({label,n:values.length,hp:avg(values,'hp')}))
}

function miniature(index,rows,brands){
  if(!rows.length)return ''
  let shape='',desc=''
  if(index===0){
    desc='Jumlah entri per rentang 100 HP, dari 0 hingga 2.000 HP'
    const bins=Array(20).fill(0)
    rows.forEach(r=>bins[Math.min(19,Math.floor(r.hp/100))]++)
    shape=bins.map((n,i)=>{
      const h=n/Math.max(...bins)*43
      return `<rect x="${i*5}" y="${48-h}" width="2" height="${h||1.5}" rx="1" opacity="${n ? .9 : .35}"/>`
    }).join('')
  }else if(index===1){
    desc='Proporsi lima merek terbanyak dan sisanya'
    let offset=0
    const slices=brands.slice(0,5).map(b=>b.n)
    slices.push(rows.length-slices.reduce((a,b)=>a+b,0))
    shape=slices.map((n,i)=>{
      const a=n/rows.length*100
      offset+=a
      return n?`<circle cx="72" cy="25" r="20" pathLength="100" stroke="${palette[i]}" stroke-dasharray="${Math.max(.1,a-.9)} 100" stroke-dashoffset="${a-offset}" stroke-width="6" fill="none" transform="rotate(-90 72 25)"/>`:''
    }).join('')
  }else if(index===2){
    desc='Tenaga rata-rata pada skala 0–2.000 HP'
    const p=avg(rows,'hp')/2000
    shape=Array.from({length:29},(_,i)=>`<path d="M58 3v${i%7?7:11}" transform="rotate(${i/28*180-90} 58 44)" stroke="currentColor" stroke-width="2" opacity="${i/28<=p?1:.32}"/>`).join('')+`<path d="M55 44L58 13L61 44Z" transform="rotate(${p*180-90} 58 44)"/><circle cx="58" cy="44" r="4"/>`
  }else{
    desc='Persentil harga dari minimum ke maksimum, skala log'
    const prices=rows.map(r=>Math.log(r.price)).sort((a,b)=>a-b)
    const d=Array.from({length:41},(_,i)=>i*2.5+','+(45-40*(prices[Math.round(i/40*(rows.length-1))]-prices[0])/((prices.at(-1)-prices[0])||1))).join(' L')
    shape=`<path d="M${d} V50H0Z" fill="url(#fade)"/><path d="M${d}" fill="none" stroke="currentColor" stroke-width="2"/>`
  }
  return `<svg class="mini" role="img" aria-label="${desc}" viewBox="0 0 100 50" fill="currentColor"><title>${desc}</title>${index===3?'<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#bfdefe" stop-opacity=".48"/><stop offset="1" stop-color="#bfdefe" stop-opacity="0"/></linearGradient></defs>':''}${shape}</svg>`
}
export function visualize(rows){
  const brands=group(rows,'make').sort((a,b)=>b.n-a.n || a.label.localeCompare(b.label))
  const stats=[['car','Total Kendaraan',fmt(rows.length)],['layers','Total Merek',brands.length],['gauge','Rata-rata Tenaga',rows.length?fmt(avg(rows,'hp'),1)+' <small>HP</small>':'—'],['dollar','Rata-rata Harga',rows.length?usd(avg(rows,'price')):'—']]
  $('#stats').innerHTML=stats.map(([ic,name,value],i)=>`<div class="glass stat${(i===2 && avg(rows,'hp')>=1000)||(i===3 && avg(rows,'price')>=1000000)?' wide':''}"><div class="stat-label"><i>${icon(ic,20)}</i>${name}</div><strong>${value}</strong>${miniature(i,rows,brands)}</div>`).join('')
  for(const el of $('#stats').children)el.onpointermove=e=>{
    const {left,top}=el.getBoundingClientRect()
    el.style.setProperty('--x',e.clientX-left+'px')
    el.style.setProperty('--y',e.clientY-top+'px')
  }
  for(const key of Object.keys(charts)){
    charts[key].destroy()
    delete charts[key]
  }
  $('.bars').scrollTop=0
  $('#plots').hidden=!rows.length
  if(!rows.length)return
  Chart.defaults.font.family='Inter, sans-serif'
  Chart.defaults.color='#c4d5e7'
  const years=group(rows,'year').sort((a,b)=>a.label-b.label)
  const top=[...brands].sort((a,b)=>b.hp-a.hp).slice(0,+$('#limit').value)
  const shares=brands.slice(0,brands.length>7?6:7)
  if(brands.length>7)shares.push({label:'Lainnya',n:brands.slice(6).reduce((s,r)=>s+r.n,0)})
  function draw(type,labels,dataset,axes,tooltip,extra={}){
    charts[type]=new Chart($('#'+type),{
      type,data:{labels,datasets:[dataset]},
      options:{locale:'id-ID',responsive:true,maintainAspectRatio:false,animation:reduced.matches?false:{duration:480,easing:'easeOutQuart'},
        interaction:{intersect:type==='pie',mode:'nearest'},
        plugins:{legend:{display:false},tooltip:{backgroundColor:'#081727f5',padding:12,cornerRadius:12,displayColors:false,filter:(_,i)=>i===0,callbacks:tooltip}},
        scales:axes,...extra}
    })
  }
  const axis=(text,options={})=>({grid,title:{display:true,text,color:'#d4e3f4'},...options})
  const hpTip=groups=>({label:({dataIndex:i})=>fmt(groups[i].hp,2)+' HP · '+groups[i].n+' entri'})
  $('#bar').parentElement.style.height=Math.max(285,top.length*33)+'px'
  draw('bar',top.map(r=>r.label),{label:'HP',data:top.map(r=>r.hp),borderRadius:6,backgroundColor:'#93c7ef',hoverBackgroundColor:'#effaff',maxBarThickness:22},
    {x:axis('Tenaga (HP)',{beginAtZero:true,ticks:{maxTicksLimit:5}}),y:{grid:{display:false},ticks:{autoSkip:false}}},hpTip(top),{indexAxis:'y'})
  draw('line',years.map(r=>r.label),{label:'HP',data:years.map(r=>r.hp),borderColor:'#b4e1ff',pointBackgroundColor:'#d8eeff',pointRadius:4,pointHoverRadius:7,borderWidth:2.5,fill:true,backgroundColor:'#91ceff15'},
    {x:axis('Tahun model',{grid:{display:false}}),y:axis('Tenaga (HP)',{beginAtZero:true})},hpTip(years))
  const pct=n=>fmt(n*100/rows.length,1)+'%'
  $('#legend').innerHTML=shares.map((s,i)=>`<div><i style="background:${palette[i]}"></i>${s.label}<span>${pct(s.n)}</span></div>`).join('')
  draw('pie',shares.map(r=>r.label),{data:shares.map(r=>r.n),backgroundColor:palette,borderColor:'#182d43',borderWidth:2,hoverOffset:6},{},
    {label:({raw})=>raw+' entri · '+pct(raw)},{layout:{padding:7}})
  const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
  draw('scatter',[],{data:rows.map(r=>({x:r.hp,y:r.price,car:r})),backgroundColor:'#99dcff8f',borderColor:'#dbf3ff9c',pointRadius:3.8,pointHoverRadius:7},
    {x:axis('Tenaga (HP)',{ticks:{maxTicksLimit:6}}),y:axis('Harga (USD)',{type:'logarithmic',ticks:{callback:v=>/^[125]0*$/.test(String(v))?'$'+compact.format(v):'',autoSkip:false}})},
    {title:items=>{const c=items[0].raw.car;return c.make+' '+c.model+' · '+c.year},label:({raw})=>fmt(raw.x)+' HP · '+usd(raw.y)})
}
