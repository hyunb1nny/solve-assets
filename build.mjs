import {build} from 'esbuild'
import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs'
import {characters,validCharacter} from './src/characters.js'
const id=process.argv[2]||'solve'
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife'})
const packs={}
function add(key,dir){
  const pack=packs[key]={}
  if(key==='solve')pack.tracks=JSON.parse(read(dir+'/tracks.json'))
  for(const f of readdirSync(dir)){
    if(!/^[a-z_]+\.(png|webm|mp4)$/.test(f))continue
    const mime=f.endsWith('.png')?'image/png':'video/'+f.split('.')[1]
    pack[f]='data:'+mime+';base64,'+read(dir+'/'+f).toString('base64')
  }
}
let init,output
if(id==='--online'){
  init="window.solveBase='https://raw.githubusercontent.com/hyunb1nny/solve-assets/main/assets/solve/';"
  output='Solve-Collection.html'
}else{
  if(id==='--all')for(const key in characters)add(key,'assets/'+key)
  else if(validCharacter(id))add(id,'assets/'+id)
  else add('solve',id)
  init='window.solveBundle='+JSON.stringify(packs)+';'
  output=id==='--all'?'Solve-All.html':id!=='solve'&&validCharacter(id)?'Solve-'+id+'.html':'Solve-Video.html'
}
const code=init+result.outputFiles[0].text
writeFileSync(output,read('index.html','utf8').replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+code+'</script>'))
