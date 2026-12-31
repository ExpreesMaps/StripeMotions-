// API publik Stripes Codes Music: CORS terbuka, API key tanpa database
const crypto=require('crypto');
const {run}=require('./mcp.js');
const SECRET=process.env.SCM_SECRET||'ganti-di-vercel';
const sign=id=>crypto.createHmac('sha256',SECRET).update(id).digest('hex').slice(0,4).toUpperCase();
const makeKey=()=>{const id=crypto.randomBytes(2).toString('hex').toUpperCase();return 'SCMDoubles-'+id+sign(id);};
const valid=k=>{const m=/^SCMDoubles-([0-9A-F]{4})([0-9A-F]{4})$/.exec(k||'');return !!m&&sign(m[1])===m[2];};
module.exports=(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, x-api-key');
  res.setHeader('Cache-Control','no-store');
  const send=(status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body));};
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
  if(req.method==='GET'){
    if(/[?&]new=1\b/.test(req.url||'')) return send(200,{ok:true,key:makeKey()});
    return send(200,{ok:true,service:'Stripes Codes Music API',use:'POST {"code":"..."} dengan header x-api-key'});
  }
  if(req.method!=='POST') return send(405,{ok:false,error:'Gunakan POST'});
  if(!valid(req.headers['x-api-key'])) return send(401,{ok:false,error:'API key tidak valid'});
  let body=req.body;
  try{if(typeof body==='string') body=JSON.parse(body);}catch(e){body=null;}
  const code=body&&body.code;
  if(typeof code!=='string'||!code||code.length>20000) return send(400,{ok:false,error:'Kirim JSON {"code":"..."} maksimal 20000 karakter'});
  const {r,error,at}=run(code);
  if(error){
    const before=at?code.slice(0,at[0]).split('\n'):null;
    return send(422,{ok:false,error,line:before&&before.length,column:before&&before[before.length-1].length+1});
  }
  const num=v=>Math.round(v*1000)/1000;
  send(200,{ok:true,duration:num(r.total),loopFrom:r.loopAt===null?null:num(r.loopTime),
    notes:r.list.filter(x=>x.midi!==null).map(x=>({note:x.label,midi:x.midi,time:num(x.at),duration:num(x.dur),bpm:num(x.bpm)}))});
};
