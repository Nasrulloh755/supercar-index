const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const media=require('../public/photos.json')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{const p=await b.newPage()
const url=process.argv[2]||'http://127.0.0.1:4187/'
await p.goto(url)
const names=Object.entries(media).flatMap(([n,m])=>[[n,{...m,dir:'photos'}],[n,{...m,dir:'thumbs'}]])
let n=0
for(let i=0;i<names.length;i+=4){
 const statuses=await p.evaluate(async entries=>await Promise.all(entries.map(async ([title,m])=>{
   const img=new Image()
   img.src=m.dir+'/'+m.id+'.webp'
   try{await img.decode();return (m.dir==='thumbs'?img.naturalWidth>0&&img.naturalWidth<=420:img.naturalWidth===m.width&&img.naturalHeight===m.height)?true:title}
   catch{return title}
 })),names.slice(i,i+4))
 for(const status of statuses){assert.equal(status,true);n++}
}
console.log(n,'decoded images',url)
}finally{await b.close()}
})()
