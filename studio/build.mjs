import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
await build({entryPoints:['main.js'],outfile:'app.js',bundle:true,minify:true,format:'esm'})
const inline='<script>window.file="'+read('Solve-Master.glb').toString('base64')+'"</script><script type="module">'+read('app.js','utf8')+'</script>'
write('Solve-Wardrobe.html',read('index.html','utf8').replace('<script type="module" src="./app.js"></script>',()=>inline))
