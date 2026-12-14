// Generate gallery previews locally. No runtime dependencies.
const fs = require('node:fs')
const sharp = require('sharp')
const dir = 'public/thumbs'
fs.mkdirSync(dir, {recursive:true})
async function generate(){
  for(const {id} of Object.values(require('../public/photos.json'))){
    await sharp('public/photos/'+id+'.webp')
      .resize(420,280,{fit:'inside',withoutEnlargement:true})
      .webp({quality:75,effort:5}).toFile(dir+'/'+id+'.webp')
  }
}
generate().catch(error=>{ console.error(error); process.exitCode=1 })
