// NOTES=notes-comeback.json V=comeback node reel/render.cjs   the second reel
// V=gfs|ignite FROM=0 node reel/render.cjs   frames -> <work>/pic-<V>/  (then reel/mux.sh)
// node reel/render.cjs 0,40,60    test frames -> <work>/test-*.jpg
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),{execFileSync:x}=require('child_process');
const root=path.join(__dirname,'..'),work=process.env.WORK||path.join(root,'.work'),cfg=JSON.parse(fs.readFileSync(path.join(__dirname,process.env.NOTES||'notes.json')));
const only=process.argv[2]&&process.argv[2].split(',').map(Number);
for(const c of cfg.cards.filter(c=>c.bg.endsWith('.mp4'))){const d=path.join(work,'frames',c.bg.replace('.mp4',''));if(!fs.existsSync(d)){fs.mkdirSync(d,{recursive:true});x('ffmpeg',['-v','error','-i',path.join(root,'assets',c.bg),'-vf','scale=1080:1920:flags=lanczos,unsharp=5:5:0.5','-q:v','2',path.join(d,'%03d.jpg')])}}
const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u.startsWith('/frames/')?path.join(work,u):path.join(root,u);fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
  const total=cfg.fps*cfg.duration,list=only||[...Array(total).keys()].slice(+process.env.FROM||0),od=path.join(work,'pic-'+(process.env.V||'gfs'));fs.mkdirSync(od,{recursive:true});let nx=0;
  await Promise.all([...Array(Math.min(4,list.length))].map(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
    await p.goto(`http://localhost:${srv.address().port}/reel/index.html?v=${process.env.V||'gfs'}&n=${process.env.NOTES||'notes.json'}`);await p.waitForFunction('window.ready',{timeout:60000});
    while(nx<list.length){const f=list[nx++];const u=await p.evaluate(f=>frame(f),f);fs.writeFileSync(only?path.join(work,`test-${process.env.V||'gfs'}-${f}.jpg`):path.join(od,String(f).padStart(4,'0')+'.jpg'),Buffer.from(u.split(',')[1],'base64'))}
    await b.close()}));
  srv.close();
});
