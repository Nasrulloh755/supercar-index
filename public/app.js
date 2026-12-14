import { $, all, gallery, slides, photo, icon } from './gallery.js'
import { fmt, usd, visualize } from './charts.js'

const filters=$('#filters'), form=$('form'), query=$('#query'), detail=$('#details')
const size=10
let cars=[], rows=[], page=1, active={}
const defaults=()=>Object.fromEntries(new FormData(form))
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const keys={make:'Merek',year:'Tahun',low:'Harga min.',high:'Harga maks.',min:'HP min.',max:'HP maks.'}
const engine=c=>c.engine?.replace(/^(\d+)\.(\d+) L$/,'$1,$2 L')??'—'
const torque=c=>c.torque?fmt(c.torque)+' lb-ft':'—'
const name=c=>c.make+' '+c.model
function openDetail(c){
  const specs=[['Tahun model',c.year],['Mesin',engine(c)],['Tenaga',fmt(c.hp)+' HP'],['Torsi',torque(c)],['0–60 mph',fmt(c.sprint,2)+' detik'],['Harga',usd(c.price)+' USD']]
  $('#body').innerHTML=`<h2 id="detailTitle">${name(c)}</h2><p>Baris CSV ${c.id} · Kaggle</p>
    ${slides.has(c.id)?'<img alt="Ilustrasi '+name(c)+'" src="'+photo(c.id)+'">':''}
    <dl>${specs.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${!c.engine||!c.torque?'<p>— Data tidak tersedia di sumber.</p>':''}`
  detail.showModal()
}
$('#about').onclick=()=>{
  $('#body').innerHTML=`<h2 id="detailTitle">Tentang data</h2>
  <p>SUPERCAR INDEX merangkum Sports Car Prices dataset v2 karya Kiattisak Rattanaporn di <a href="${$('footer a').href}" target="_blank" rel="noopener">Kaggle ↗</a> (CC BY 4.0).</p>
  <p>Setiap entri mewakili kombinasi spesifikasi dan harga. Satu model dapat muncul beberapa kali. Dari 1.007 baris, 289 duplikat, enam batas bawah HP, dan satu nilai ekstrem 10.000 HP dikeluarkan.</p>
  <p>Harga dalam USD mengikuti dataset 2023. Sampel terkonsentrasi di tahun model 2021 dan 2022. Jarak titik grafik garis mengikuti urutan tahun yang tersedia.</p>
  <p>Filter dan pencarian berlaku untuk angka ringkasan, grafik, dan katalog. Galeri menampilkan tiga pilihan tetap dengan ilustrasi AI. Pilih nama mobil untuk melihat detail.</p>`
  detail.showModal()
}
all('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close())
for(const modal of [filters,detail]){
  modal.onclick=e=>{
    const r=modal.getBoundingClientRect()
    if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
  }
}
function selectRows(f){
  const q=normal(query.value)
  return cars.filter(c=>(!f.make||c.make===f.make)&&(!f.year||c.year===+f.year)&&
    (!f.low||c.price>=+f.low)&&(!f.high||c.price<=+f.high)&&
    (!f.min||c.hp>=+f.min)&&(!f.max||c.hp<=+f.max)&&(!q||normal(name(c)).includes(q)))
}
function preview(){
  const f=defaults()
  const invalid=(f.high && +f.high<+f.low)||(f.max && +f.max<+f.min)
  $('.primary').disabled=Boolean(invalid)
  $('#preview').textContent=invalid?'Batas maksimum harus sama atau lebih besar dari minimum.':selectRows(f).length+' kendaraan cocok'+(query.value?' dengan pencarian aktif':'')
}
all('[data-filter]').forEach(b=>b.onclick=()=>{
  for(const k in keys)form.elements[k].value=active[k]||''
  preview()
  filters.showModal()
})
form.oninput=preview
form.onreset=()=>queueMicrotask(preview)
form.onsubmit=e=>{
  e.preventDefault()
  active=defaults()
  filters.close()
  update()
}
function reset(){
  active={}
  query.value=''
  update()
}
function update(){
  rows=selectRows(active)
  page=1
  const entries=Object.entries(active).filter(([,v])=>v)
  all('[data-filter] b').forEach(b=>{
    b.hidden=!entries.length
    b.textContent=entries.length
  })
  for(const container of all('.selection')){
    container.replaceChildren()
    if(!rows.length)container.textContent='Tidak ada kendaraan yang cocok.'
    function chip(label,action){
      const btn=document.createElement('button')
      btn.className='glass'
      btn.textContent=label
      btn.onclick=action
      container.append(btn)
      return btn
    }
    function remove(label,k){
      const b=chip(label,()=>{if(k)active[k]='';else query.value='';update()})
      b.insertAdjacentHTML('beforeend',icon('close',15))
      b.setAttribute('aria-label','Hapus '+label)
    }
    for(const [k,v] of entries)remove(keys[k]+' '+(['low','high'].includes(k)?usd(+v):v),k)
    if(query.value)remove('“'+query.value+'”')
    if(entries.length||query.value)chip('Atur ulang',reset)
  }
  $('#total').textContent=rows.length+' entri'
  $('#status').hidden=Boolean(rows.length)
  if(!rows.length){
    $('#status').innerHTML='Tidak ada kendaraan yang cocok. <button class="glass filter">Atur ulang</button>'
    $('#status button').onclick=reset
  }
  visualize(rows)
  renderTable()
}
function renderTable(){
  $('.sheet').hidden=!rows.length
  if(!rows.length)return
  const sort=$('#sort').value, key=sort.replace('-',''), direction=sort.startsWith('-')?-1:1
  const sorted=[...rows].sort((a,b)=>direction*(key==='make'?name(a).localeCompare(name(b)):a[key]-b[key]))
  const start=(page-1)*size, last=Math.ceil(rows.length/size)
  const slice=sorted.slice(start,start+size)
  $('tbody').innerHTML=slice.map(c=>`<tr><td><button aria-label="Detail ${name(c)} ${c.year}, baris ${c.id}">${name(c)}</button></td>
    <td>${c.year}</td><td>${engine(c)}</td><td>${fmt(c.hp)} HP</td><td>${torque(c)}</td>
    <td data-label="0–60 mph · ">${fmt(c.sprint,2)} dtk</td><td>${usd(c.price)}</td><td>${icon('right',16)}</td></tr>`).join('')
  all('tbody tr').forEach((tr,i)=>tr.onclick=()=>openDetail(slice[i]))
  const first=Math.max(1,Math.min(last-4,page-2))
  $('.pages').innerHTML=`<span>${start+1}–${start+slice.length} dari ${rows.length} entri</span><div></div>`
  function pageButton(n,html,label){
    const btn=document.createElement('button')
    btn.innerHTML=html
    btn.setAttribute('aria-label',label)
    if(page===n)btn.setAttribute('aria-current','page')
    btn.disabled=n<1||n>last
    btn.onclick=()=>{
      page=n
      renderTable()
      $('#katalog').scrollIntoView()
      $('tbody button').focus({preventScroll:true})
    }
    $('.pages div').append(btn)
  }
  pageButton(page-1,icon('left'),'Halaman sebelumnya')
  for(let i=first;i<=Math.min(first+4,last);i++)pageButton(i,i,'Halaman '+i)
  pageButton(page+1,icon('right'),'Halaman berikutnya')
}
async function init(){
  try{
    const response=await fetch('cars.json')
    if(!response.ok)throw Error('Data HTTP '+response.status)
    cars=await response.json()
    if(!cars.length||!window.Chart)throw Error('Data atau grafik tidak tersedia')
    for(const k of ['make','year']){
      const options=[...new Set(cars.map(c=>c[k]))].sort()
      if(k==='year')options.reverse()
      for(const v of options)form.elements[k].add(new Option(v,v))
    }
    for(const [key,min,max] of [['price','low','high'],['hp','min','max']]){
      const nums=cars.map(c=>c[key])
      form.elements[min].placeholder='Min. '+fmt(Math.min(...nums))
      form.elements[max].placeholder='Maks. '+fmt(Math.max(...nums))
    }
    gallery(cars,openDetail)
    query.oninput=update
    $('#sort').onchange=()=>{page=1;renderTable()}
    $('#limit').onchange=()=>visualize(rows)
    update()
    if(['#katalog','#analitik'].includes(location.hash))$(location.hash).scrollIntoView({behavior:'instant'})
  }catch(error){
    console.error(error)
    $('#status').hidden=false
    $('#status').innerHTML='Data atau grafik gagal dimuat. <button class="glass filter">Muat ulang</button>'
    $('#status button').onclick=()=>location.reload()
    all('[data-filter]').forEach(b=>b.disabled=true)
    $('#analitik').hidden=$('#katalog').hidden=true
  }
}
init()
