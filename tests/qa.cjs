// Run against a local server or the production site in a fresh, anonymous profile.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const data = require('../public/cars.json')
const url = process.argv[2] || 'http://127.0.0.1:4187'
const mean = (list,key) => list.reduce((sum,row)=>sum+row[key],0)/list.length
const errors = []
const local = url.includes('127.0.0.1')

async function run(browser,width,height) {
  const p = await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,150))})
  p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
  await p.addInitScript(()=>{
    window.metrics={cls:0,lcp:0,longestEvent:0}
    for(const type of ['largest-contentful-paint','layout-shift','event']){
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()){
          if(type==='largest-contentful-paint') metrics.lcp=e.startTime
          if(type==='layout-shift'&&!e.hadRecentInput) metrics.cls+=e.value
          if(type==='event')metrics.longestEvent=Math.max(metrics.longestEvent,e.duration)
        }
      }).observe({type,buffered:true,durationThreshold:16})
    }
  })
  const result=await p.goto(url)
  console.log(result.status(),p.url(),await p.title())
  assert.equal(result.status(),200)
  await p.waitForSelector('#stats strong').catch(async e=>{console.log(errors,(await p.innerText('body')).slice(0,180));throw e})
  await p.evaluate(()=>document.fonts.ready)
  const click=s=>p.locator(s).first().click()
  const esc=()=>p.keyboard.press('Escape')
  async function check(rows){
    const stats=await p.locator('#stats strong').allTextContents()
    assert.equal(stats[0],String(rows.length))
    assert.equal(stats[1],String(new Set(rows.map(r=>r.make)).size))
    assert.equal(stats[2],mean(rows,'hp').toLocaleString('id-ID',{maximumFractionDigits:1})+' HP')
    assert.equal(stats[3],'$'+Math.round(mean(rows,'price')).toLocaleString('id-ID'))
    const charts=await p.evaluate(()=>Object.fromEntries(['bar','line','pie','scatter'].map(id=>{
      const d=Chart.getChart(id).data
      return [id,{labels:d.labels,values:d.datasets[0].data.map(v=>v.car?.id||v)}]
    })))
    for(const [type,key] of [['bar','make'],['line','year']]){
      const c=charts[type]
      c.labels.forEach((v,i)=>assert.equal(c.values[i],mean(rows.filter(r=>r[key]===v),'hp')))
    }
    assert.equal(charts.pie.values.reduce((a,b)=>a+b,0),rows.length)
    assert.deepEqual(charts.scatter.values,rows.map(r=>r.id))
    assert.equal(await p.locator('tbody tr').count(),Math.min(10,rows.length))
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await check(data)
  console.log('Initial',width,await p.evaluate(()=>({...metrics,bytes:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0)})))
  await p.keyboard.press('Tab')
  assert(await p.evaluate(()=>document.activeElement.matches(':focus-visible')))
  for(const model of ['Porsche','McLaren','Audi']){
    await click('#next')
    assert((await p.innerText('#carname')).includes(model))
    await p.waitForFunction(()=>document.querySelector('.scene img:last-child').naturalWidth>0)
  }
  await click('#prev')
  await p.keyboard.press('ArrowRight')
  await click('#featured')
  assert((await p.innerText('#body')).includes('142.700'))
  await esc()
  await click('#plus')
  assert(await p.isEnabled('#minus'))
  await click('#minus')
  await click('#expand')
  assert(await p.isVisible('#viewer'))
  await esc()
  await p.waitForSelector('#ringkasan #expand')
  await click('#about')
  await click('#details .close')
  await click('nav a[href="#analitik"]')
  await p.selectOption('#limit','99')
  assert.equal(await p.evaluate(()=>Chart.getChart('bar').data.labels.length),38)
  await p.selectOption('#limit','8')
  for(const id of ['bar','line','scatter','pie']){
    const canvas=p.locator('#'+id)
    await canvas.scrollIntoViewIfNeeded()
    const pos=await canvas.evaluate(c=>Chart.getChart(c).getDatasetMeta(0).data[0].getCenterPoint())
    await canvas.hover({position:{x:Math.floor(pos.x),y:Math.floor(pos.y)},force:true})
    await p.waitForFunction(id=>Chart.getChart(id).tooltip.opacity>0,id)
  }
  await click('header [data-filter]')
  await p.selectOption('[name=make]','Audi')
  await p.selectOption('[name=year]','2022')
  for(const [key,value] of Object.entries({low:50000,high:250000,min:400,max:700}))await p.fill('[name='+key+']',String(value))
  await p.fill('[name=max]','300')
  assert(await p.isDisabled('.primary'))
  await p.fill('[name=max]','700')
  await click('.primary')
  await check(data.filter(r=>r.make==='Audi'&&r.year===2022&&r.hp>=400&&r.hp<=700&&r.price>=50000&&r.price<=250000))
  await click('#analitik .selection button:last-child')
  await click('nav a[href="#katalog"]')
  await p.fill('#query','Audi R8')
  await check(data.filter(r=>r.make==='Audi'&&r.model.startsWith('R8')))
  await p.fill('#query','no-such-model')
  assert(await p.isHidden('#plots'))
  await click('#katalog .selection button:last-child')
  await check(data)
  await p.selectOption('#sort','-price')
  assert((await p.innerText('tbody tr:first-child')).includes('5.200.000'))
  await click('[aria-label="Halaman berikutnya"]')
  assert((await p.innerText('.pages')).includes('11–20'))
  await click('[aria-label="Halaman sebelumnya"]')
  await p.fill('#query','Tesla Model S Plaid')
  await click('button[aria-label$="baris 644"]')
  assert((await p.innerText('#body')).includes('tidak tersedia'))
  await esc()
  await p.fill('#query','')
  await click('nav a[href="#ringkasan"]')
  if(local)await p.addScriptTag({content:require('axe-core').source}).catch(()=>{})
  if(local){
    const violations=await p.evaluate(async()=> (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa']})).violations.map(v=>[v.id,v.nodes.map(n=>n.target).slice(0,5)]))
    console.log('Axe',JSON.stringify(violations))
  }
  console.log('Finished',width,await p.evaluate(()=>metrics),errors)
  await p.close()
}

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    assert.equal(data.length,711)
    assert.equal(new Set(data.map(c=>c.make)).size,38)
    assert.equal(mean(data,'hp').toFixed(2),'624.19')
    assert.equal(mean(data,'price').toFixed(2),'388255.20')
    for(const [width,height] of [[1440,900],[390,844]])await run(browser,width,height)
    assert.deepEqual(errors,[])
    if(local){
      const p=await browser.newPage()
      await p.route('**/cars.json',r=>r.abort(),{times:1})
      await p.goto(url)
      await p.click('#status button')
      await p.waitForSelector('#stats strong')
      console.log('Error recovery OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

