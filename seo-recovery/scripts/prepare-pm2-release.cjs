// Run on the VPS. Reads a private `pm2 jlist` snapshot; never prints environment values.
const fs=require('node:fs'); const path=require('node:path');
const [snapshot,release,evidence,frontendName,backendName,frontendPort,backendPort]=process.argv.slice(2);
if(!snapshot||!release||!evidence||!frontendName||!backendName||frontendName===backendName) throw new Error('Provide snapshot, release, evidence, frontend name, backend name, frontend port, backend port');
for(const p of [frontendPort,backendPort]) if(!/^\d+$/.test(p)||Number(p)<1||Number(p)>65535) throw new Error('Invalid port');
const processes=JSON.parse(fs.readFileSync(snapshot,'utf8'));
const old=[]; const next=[];
for(const [name,folder,port] of [[backendName,'backend-next',backendPort],[frontendName,'frontend-next',frontendPort]]){
  const matches=processes.filter(p=>p.name===name);
  if(matches.length!==1) throw new Error(`Expected exactly one PM2 instance named ${name}; cluster deployments require a tailored release plan`);
  const e=matches[0].pm2_env;
  if(e.exec_mode && e.exec_mode!=='fork_mode' && e.exec_mode!=='fork') throw new Error('Cluster mode requires a tailored release plan');
  if(!e.pm_cwd||!path.isAbsolute(e.pm_cwd)||!path.isAbsolute(e.pm_exec_path)) throw new Error('Unknown old PM2 startup paths');
  if(!fs.existsSync(e.pm_exec_path)) throw new Error('Old process executable is missing');
  const prior={name,script:e.pm_exec_path,cwd:e.pm_cwd,args:e.args||[],env:e.env||{},interpreter:e.exec_interpreter||process.execPath,
    exec_mode:'fork',instances:1,autorestart:e.autorestart!==false,watch:false,node_args:e.node_args||[],kill_timeout:e.kill_timeout||5000};
  old.push(prior);
  const cwd=path.resolve(release,folder);
  const script=folder==='frontend-next'?path.join(cwd,'node_modules/next/dist/bin/next'):path.join(cwd,'server.js');
  if(!fs.existsSync(script)) throw new Error(`New executable missing: ${script}`);
  if(folder==='frontend-next') for(const f of ['BUILD_ID','prerender-manifest.json','build-manifest.json','routes-manifest.json']){
    if(!fs.existsSync(path.join(cwd,'.next',f))) throw new Error(`Build incomplete: ${f}`);
  }
  next.push({...prior,cwd,script,interpreter:process.execPath,args:folder==='frontend-next'?['start','--port',port]:[],
    env:{...prior.env,PORT:port,...(folder==='frontend-next'?{BACKEND_URL:`http://127.0.0.1:${backendPort}`}:{})}});
}
for(const [filename,apps] of [['rollback.config.json',old],['release.config.json',next]])
  fs.writeFileSync(path.join(evidence,filename),JSON.stringify({apps},null,2),{mode:0o600,flag:'wx'});
console.log('Prepared private release and rollback PM2 configurations; no processes changed.');
