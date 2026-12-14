const {chromium}=require('playwright')
const url=process.argv[2]||'http://127.0.0.1:4187'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const [width,height] of [[1440,900],[390,844],[768,1024],[375,812],[320,700],[1280,720]]){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500})
 page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')console.log(msg.text().slice(0,200))})
 page.on('pageerror',err=>console.log(err))
 page.on('response',res=>{if(res.status()>=400)console.log(res.status(),res.url())})
 await page.goto(url)
 await page.waitForSelector('#stats strong')
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(800)
 const file='screenshots/'+width+'.png'
 await page.screenshot({path:file,fullPage:true})
 const actual=await page.evaluate(()=>document.documentElement.scrollWidth)
 console.log({width,actual})
 if(actual>width)throw Error('Horizontal overflow at '+width)
 if(width===320||width===1280||width===768)await page.screenshot({path:'screenshots/head'+width+'.png'});if(width===1440||width===390)await page.screenshot({path:'screenshots/'+(width===1440?'desktop':'smartphone')+'.png'})
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
