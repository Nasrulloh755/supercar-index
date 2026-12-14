const {chromium}=require('playwright')
const url=process.argv[2]||'http://127.0.0.1:4187'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const [width,height] of [[1440,900],[390,844],[768,1024],[375,812],[320,700],[1280,720]]){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500})
 page.setDefaultTimeout(60000)
 page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')console.log(msg.text().slice(0,200))})
 page.on('pageerror',err=>console.log(err))
 page.on('response',res=>{if(res.status()>=400)console.log(res.status(),res.url())})
 await page.goto(url,{timeout:60000})
 await page.waitForSelector('#stats strong')
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForSelector('.scene img')
 await page.waitForTimeout(900)
 const screen=width===1440?'desktop':width===390?'smartphone':String(width)
 if(width===1440||width===390)await page.screenshot({path:'screenshots/'+screen+'.png'})
 await page.evaluate(()=>document.querySelector('#galeri').scrollIntoView({behavior:'instant'}))
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('.cover')).slice(0,2).every(el=>el.querySelector('img')?.naturalWidth))
 await page.waitForFunction(()=>[...document.querySelectorAll('.cover')].filter(el=>el.getBoundingClientRect().top<innerHeight).every(el=>el.querySelector('img')?.naturalWidth))
 await page.waitForTimeout(650)
 if(width===1440||width===390)await page.screenshot({path:'screenshots/galeri-'+screen+'.png'})
 await page.evaluate(async()=>{
   for(const tile of document.querySelectorAll('.cover')){
     tile.scrollIntoView({block:'center',behavior:'instant'})
     if(!tile.querySelector('img'))await new Promise(resolve=>setTimeout(resolve,110))
   }
 })
 await page.waitForFunction(()=>document.querySelectorAll('.cover img').length===12&&[...document.querySelectorAll('.cover img')].every(el=>el.naturalWidth))
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 await page.waitForTimeout(500)
 const file='screenshots/'+width+'.png'
 await page.screenshot({path:file,fullPage:true})
 const actual=await page.evaluate(()=>document.documentElement.scrollWidth)
 console.log({width,actual})
 if(actual>width)throw Error('Horizontal overflow at '+width)
 if(width===320||width===1280||width===768)await page.screenshot({path:'screenshots/head'+width+'.png'})
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
