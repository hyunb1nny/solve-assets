import {build} from 'esbuild'
import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs'
const dir=process.argv[2]||'assets/solve'
const bundle={tracks:JSON.parse(read(dir+'/tracks.json'))}
for(const f of readdirSync(dir)){
  if(!/^[a-z_]+\.(png|webm|mp4)$/.test(f))continue
  const mime=f.endsWith('.png')?'image/png':'video/'+f.split('.')[1]
  bundle[f]='data:'+mime+';base64,'+read(dir+'/'+f).toString('base64')
}
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife'})
const code='window.solveBundle='+JSON.stringify(bundle)+';'+result.outputFiles[0].text
writeFileSync('Solve-Video.html',read('index.html','utf8').replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+code+'</script>'))
