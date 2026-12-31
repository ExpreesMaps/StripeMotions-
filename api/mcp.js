// Server MCP StripeMotions untuk Vercel (tanpa database). Dibuat dari pembaca kode di index.html.
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const SIG={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,'C#':7,Cb:-7,'G#m':5,'D#m':6,'A#m':7,Bbm:-5,Ebm:-6,Abm:-7,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Gb:-6,Am:0,Em:1,Bm:2,'F#m':3,'C#m':4,Dm:-1,Gm:-2,Cm:-3,Fm:-4};
const TUP={duol:3/2,triol:2/3,kuartol:3/4,kuintol:4/5,sekstol:4/6,septol:4/7,sebotol:4/7};
const ACC={s:1,f:-1,n:0,ss:2,ff:-2};
const INS=['C(1/4)','D(1/8)','Tie','Rest(1/4)','Fs(1/4)','Bf(1/4)','Fn(1/4)','[Loop][1](2)','Curved[1](1)','Tuplet(Triol){ C(1/8) D(1/8) E(1/8) }'];
const PX=90,DEF='0000_JCLive_sf2_file';
let active=[DEF];
function respell(midi,kind){
  const acc={sharp:1,flat:-1,natural:0}[kind];
  for(const L in SEMI){
    if((SEMI[L]+acc+12)%12===midi%12){
      const oct=Math.floor((midi-acc)/12)-1;
      return L+(acc===1?'s':acc===-1?'f':'')+(oct===4?'':oct);
    }
  }
  return null;
}
// Reverse mundur, Proceed maju (melompati), versi loop kembali ke nada semula
function reorder(o){
  const r=[];
  for(let i=0;i<o.length;){
    const e=o[i].move;
    if(!e){r.push(o[i++]);continue;}
    let j=i,left=e.sec;
    while(j<o.length&&left>1e-9){left-=o[j].beats*60/o[j].bpm;j++;}
    const seg=o.slice(i,j).map(x=>({...x,tie:false})),rev=seg.slice().reverse();
    r.push(...(e.name==='reverse'?rev:e.name==='proceed'?[]:e.name==='reverseloop'?rev.concat(seg.slice(1)):seg.concat(rev.slice(1))));
    i=j;
  }
  return r;
}
let errAt=null;
const IW='Infin(?:i?te|ity)';
const INF=new RegExp('\\s*(?:'+IW+'(Loop|Curved|DS)|(Loop|Curved|DS)'+IW+')(?:\\s*[\\(\\[]\\s*(\\d*)\\s*(?:-\\s*(\\d+)\\s*)?[\\)\\]])?(?:\\s*[\\(\\[]\\s*[\\)\\]])?','y');
const INF2=new RegExp(IW+'(BPMRush|KeyRush|RhythmRush|Instru(?=\\()|Tuplets?)|(BPMRush|KeyRush|RhythmRush|Instru|Tuplets?)'+IW,'g');
// enharmonik: nama baru untuk nada yang sama, mis. Fs menjadi Gf
function respell(midi,kind){
  const acc={sharp:1,flat:-1,natural:0}[kind];
  for(const L in SEMI){
    if((SEMI[L]+acc+12)%12===midi%12){
      const oct=Math.floor((midi-acc)/12)-1;
      return L+(acc===1?'s':acc===-1?'f':'')+(oct===4?'':oct);
    }
  }
  return null;
}
// Reverse mundur, Proceed maju (melompati), versi loop kembali ke nada semula
function reorder(o){
  const r=[];
  for(let i=0;i<o.length;){
    const e=o[i].move;
    if(!e){r.push(o[i++]);continue;}
    let j=i,left=e.sec;
    while(j<o.length&&left>1e-9){left-=o[j].beats*60/o[j].bpm;j++;}
    const seg=o.slice(i,j).map(x=>({...x,tie:false})),rev=seg.slice().reverse();
    r.push(...(e.name==='reverse'?rev:e.name==='proceed'?[]:e.name==='reverseloop'?rev.concat(seg.slice(1)):seg.concat(rev.slice(1))));
    i=j;
  }
  return r;
}
function parseOne(src){
  errAt=[0,Math.max(1,(src+'\n').indexOf('\n'))];
  const h=src.match(/^\s*GetInstru::\(([^)]*)\)/i);
  const f=h&&h[1].match(/^\s*Key\s*:([^,]+),\s*BPM\s*:\s*(\d*\.?\d+)\s*,\s*RHYTHM\s*:\s*(\d+)\s*\/\s*(\d+)\s*$/i);
  if(!f) throw 'Awali kode dengan GetInstru::(Key: C G Am F, BPM: 120, RHYTHM: 4/4)';
  const rv=src.slice(h[0].length).match(/^\s*Reversal::\(\s*(Auto|Not Reversal|Forced deflection)\s*\)/i);
  if(!rv){errAt=[h[0].length,h[0].length+(src.slice(h[0].length).match(/^\s*\S*/)[0].length||1)];throw 'Setelah GetInstru wajib ada Reversal::(Auto), (Not Reversal), atau (Forced deflection)';}
  const beam=rv[1].toLowerCase(),group=+f[4]===8&&f[3]%3===0?1.5:1;
  let all=h[0]+rv[0];
  let waves=false,effects=false,rate=0;
  const SV=/\s*(?:GetService\(\s*:(WavesSound|Effects):\s*\)|SoundWave\s*:\s*\(\s*(\d*\.?\d+)\s*hz\s*\))/iy;
  for(let v;(SV.lastIndex=0,v=SV.exec(src.slice(all.length)));){
    if(v[2]) rate=+v[2]; else if(v[1].toLowerCase()==='effects') effects=true; else waves=true;
    all+=v[0];
  }
  if(!/\sEnd\s*$/.test(src)){errAt=[Math.max(0,src.trimEnd().length-1),src.trimEnd().length];throw 'Kode wajib diakhiri dengan End';}
  const [,keyText,bpm,top,bot]=f, bar=top*4/bot;
  if(!(bar>0&&isFinite(bar))) throw 'Angka RHYTHM harus lebih dari 0';
  const okBpm=v=>{if(!(v>0)) throw 'BPM harus lebih dari 0';return +v;};
  const keys=keyText.trim().split(/\s+/).map(k=>k[0].toUpperCase()+k.slice(1).toLowerCase());
  if(!keys[0]||keys.length>5) throw 'Key diisi 1 sampai 5, dipisah spasi';
  keys.forEach(k=>{if(!(k in SIG)) throw 'Key tidak dikenal: '+k;});
  const barAt_=[];
  let curKeys=keys;
  const lenOf=n=>barAt_.filter(c=>c.bar<=n).pop()?.len??bar;
  const startOf=n=>{if(n>10000) throw 'Nomor birama terlalu besar';let p=0;for(let i=1;i<n;i++) p+=lenOf(i);return p;};
  const barOf=p=>{let n=1,q=lenOf(1);while(p>=q-1e-9) q+=lenOf(++n);return n;};
  const altered=p=>{const n=SIG[curKeys[(barOf(p)-1)%curKeys.length]];return {n,list:(n>0?'FCGDAEB':'BEADGCF').slice(0,Math.abs(n))};};
  const re=/\s*(?:(Tuplets?\(\s*(\w+)\s*\)\s*\{)|(\})|(Tie)\b|(Segno)\b|(DS)\b(?!\()|BPMRush\(\s*(\d*)\s*\)\s*\[\s*(\d+)\s*\]|(Restp*|[A-G][A-Za-z#]*(?:[2-6][a-z]*)?)\((1\/(?:1|2|4|8|16|32|64))\)((?:\s*\[(?!\s*(?:[Ll]oop|Curved))[^\]]*\])*)|\[\s*[Ll]oop\s*\]\s*\[\s*(\d+)\s*(?:-\s*(\d+)\s*)?\]\s*\(\s*(\d+)\s*\)|\[?Curved\]?\s*\[\s*(\d+)\s*\]\s*\(\s*(\d*\.?\d+)\s*\)|Instru\(\s*([\d,\s]+)\)|(\S+))/gy;
  let body=src.slice(all.length).trimEnd().replace(INF2,(w,a,b)=>(a||b).padStart(w.length)), notes=[], rush=[{pos:0,bpm:okBpm(bpm)}];
  const enoch=[],EN=/\s*Enoch\s*\[\s*(\d*)\s*\]\s*\(([^)]*)\)/y;
  const ott=[],OT=/\s*Ottava\s*\[\s*(\d*)\s*\](?:\s*\(([^)]*)\))?/y;
  const GR=/\s*GetsRush::\(([^)]*)\)/y;
  // GetsRush: ubah Key, BPM, dan RHYTHM mulai dari posisi kode ini
  const change=(text,pos)=>{
    text.split(',').forEach(part=>{
      const kv=part.match(/^\s*(Key|BPM|RHYTHM)\s*:\s*(.*?)\s*$/i);
      if(!kv) throw 'GetsRush diisi Key, BPM, atau RHYTHM, contoh GetsRush::(Key: G, BPM: 90, RHYTHM: 3/4)';
      const name=kv[1].toUpperCase(),v=kv[2];
      if(name==='BPM'){
        if(!/^\d*\.?\d+$/.test(v)) throw 'BPM harus berupa angka';
        rush.push({pos,bpm:okBpm(v)});
      } else if(name==='RHYTHM'){
        const t=v.match(/^(\d+)\s*\/\s*(\d+)$/);
        if(!t||!(+t[1]>0&&+t[2]>0)) throw 'RHYTHM diisi tanda birama, contoh 3/4';
        const n=barOf(pos);
        barAt_.push({bar:startOf(n)>pos-1e-9?n:n+1,len:t[1]*4/t[2]});
        barAt_.sort((a,b)=>a.bar-b.bar);
      } else {
        const ks=v.split(/\s+/).map(k=>k.charAt(0).toUpperCase()+k.slice(1).toLowerCase());
        if(ks.length>5) throw 'Key diisi 1 sampai 5, dipisah spasi';
        ks.forEach(k=>{if(!(k in SIG)) throw 'Key tidak dikenal: '+(k||'(kosong)');});
        curKeys=ks;
      }
    });
  };
  const loops=[],curves=[];
  let tracks=[1];
  let m,mul=1,pos=0,segno=null,ds=false;
  body=body.replace(/(^|\s)End$/,'').trimEnd();
  const kicks=[],fxs=[];
  const KK=/\s*Kick::\(\s*(\d*\.?\d+)\s*\)\s*\(\s*(\d+)\s*\)/y,EF=/\s*Effect\.O((?:\s*(?:Reverseloop|ReverseLoop|Proceedloop|ProceedLoop|Reverse|Proceed|Curved|Chain|Wave)\s*=\s*\d*\.?\d+)+)/y;
  const AC=/\s*(Bass|Chord|Akor|Drum)::?\s*\(\s*(\d*\.?\d+)\s*\)\s*\[\s*([^\]]*?)\s*\]/y;
  const QUAL={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6],sus4:[0,5,7]};
  const pc=(L,a)=>(SEMI[L]+(a==='s'||a==='#'?1:a==='f'||a==='b'?-1:0)+12)%12;
  // GetsEb:(tempo awal)[birama awal]{birama tujuan}{tempo akhir}
  const EB=/\s*GetsEb::?\s*\(\s*(\d*\.?\d+)\s*\)\s*\[\s*(\d+)\s*\]\s*\{\s*(\d+)\s*\}\s*\{\s*(\d*\.?\d+)\s*\}/y,ramps=[];
  const CD=/\s*(ToCoda|Coda)\b/y;
  let coda=null,toCoda=null,root=null,inf=null;
  while(re.lastIndex<body.length){
    const from=re.lastIndex;
    AC.lastIndex=from;
    const ac_=AC.exec(body);
    if(ac_){
      errAt=[all.length+from+ac_[0].search(/\S/),all.length+AC.lastIndex];
      re.lastIndex=AC.lastIndex;
      const [,name,sec,val]=ac_,type=name==='Akor'?'Chord':name;
      if(!(+sec>0&&+sec<=60)) throw type+': isi () dengan detik 1 sampai 60';
      const k={i:notes.length,sec:+sec,type,n:1};
      if(type==='Chord'){
        const c=val.match(/^([A-G])([sf#b]?)(maj7|m7|dim|sus4|m|7)?$/);
        if(!c) throw 'Akor tidak dikenal: '+val+'. Contoh: C, Am, G7, Fmaj7';
        root=pc(c[1],c[2]);
        k.midis=QUAL[c[3]||''].map(v=>48+root+v);k.label=val;
      } else {
        k.n=+val;
        if(!(k.n>0&&k.n<=64&&Number.isInteger(k.n))) throw type+': isi [] dengan ketukan 1 sampai 64';
        if(type==='Bass'){
          const key=curKeys[0].match(/^([A-G])([#b]?)/);
          k.midis=[36+(root===null?pc(key[1],key[2]):root)];
        }
      }
      kicks.push(k);
      continue;
    }
    CD.lastIndex=from;
    const cd=CD.exec(body);
    if(cd){
      errAt=[all.length+from+cd[0].search(/\S/),all.length+CD.lastIndex];
      re.lastIndex=CD.lastIndex;
      if(cd[1]==='ToCoda'){
        if(toCoda!==null||segno===null||ds) throw 'ToCoda cukup satu, di antara Segno dan DS';
        toCoda=notes.length;
      } else {
        if(coda!==null||!ds||toCoda===null) throw 'Coda ditulis setelah DS, dan butuh ToCoda sebelumnya';
        coda=notes.length;
      }
      continue;
    }
    EB.lastIndex=from;
    const eb=EB.exec(body);
    if(eb){
      errAt=[all.length+from+eb[0].search(/\S/),all.length+EB.lastIndex];
      re.lastIndex=EB.lastIndex;
      const [t0,a,b,t1]=eb.slice(1).map(Number);
      okBpm(t0);okBpm(t1);
      if(a<1||b<=a) throw 'GetsEb: birama tujuan harus lebih besar dari birama awal';
      if(t1<=t0) throw 'GetsEb: tempo akhir harus lebih cepat dari tempo awal';
      if(ramps.some(r=>a<r.b&&r.a<b)) throw 'GetsEb tidak boleh bertumpuk';
      ramps.push({t0,a,b,t1,at:errAt});
      continue;
    }
    KK.lastIndex=EF.lastIndex=from;
    const kk=KK.exec(body),ef=kk?null:EF.exec(body);
    if(kk||ef){
      const end=kk?KK.lastIndex:EF.lastIndex;
      errAt=[all.length+from+(kk||ef)[0].search(/\S/),all.length+end];
      re.lastIndex=end;
      if(kk){
        if(!(+kk[1]>0&&+kk[1]<=60&&+kk[2]>0&&+kk[2]<=64)) throw 'Kick::(detik 1-60)(ketukan 1-64)';
        kicks.push({i:notes.length,sec:+kk[1],n:+kk[2]});
      } else {
        if(!effects) throw 'Effect.O butuh GetService(:Effects:) di awal kode';
        for(const [,name,v] of ef[1].matchAll(/(Reverseloop|ReverseLoop|Proceedloop|ProceedLoop|Reverse|Proceed|Curved|Chain|Wave)\s*=\s*([\d.]+)/g)){
          if(name==='Wave'&&!(waves&&rate>0)) throw 'Wave butuh SoundWave:(5hz) dan GetService(:WavesSound:) di awal kode';
          fxs.push({i:notes.length,name,sec:+v,at:errAt});
        }
      }
      continue;
    }
    EN.lastIndex=from;
    const en=EN.exec(body);
    if(en){
      errAt=[all.length+from+en[0].search(/\S/),all.length+EN.lastIndex];
      re.lastIndex=EN.lastIndex;
      const n=+en[1],kind=en[2].trim().toLowerCase();
      if(n<1) throw 'Enoch butuh nomor birama di [], contoh Enoch[2](Flat)';
      if(!['sharp','flat','natural'].includes(kind)) throw 'Isi () wajib bahasa Inggris: Sharp, Flat, atau Natural';
      if(enoch.some(e=>e.bar===n)) throw 'Enoch bertumpuk di birama '+n;
      enoch.push({bar:n,kind,at:errAt});
      continue;
    }
    OT.lastIndex=from;
    const ot=OT.exec(body);
    if(ot){
      errAt=[all.length+from+ot[0].search(/\S/),all.length+OT.lastIndex];
      re.lastIndex=OT.lastIndex;
      const n=+ot[1],dir=(ot[2]||'').trim().toLowerCase()||'up';
      if(n<1) throw 'Ottava butuh nomor birama, contoh Ottava[2]';
      if(!['up','down'].includes(dir)) throw 'Isi () dengan Up atau Down';
      if(ott.some(o=>o.bar===n)) throw 'Ottava bertumpuk di birama '+n;
      ott.push({bar:n,up:dir==='up'?12:-12,at:errAt});
      continue;
    }
    GR.lastIndex=from;
    const gr=GR.exec(body);
    if(gr){
      errAt=[all.length+from+gr[0].search(/\S/),all.length+GR.lastIndex];
      re.lastIndex=GR.lastIndex;
      change(gr[1],pos);
      continue;
    }
    INF.lastIndex=from;
    const im=INF.exec(body);
    if(im){
      errAt=[all.length+from+im[0].search(/\S/),all.length+INF.lastIndex];
      re.lastIndex=INF.lastIndex;
      const kind=im[1]||im[2],num=+im[3];
      if(kind==='Curved'){
        if(!num) throw 'CurvedInfinite butuh nomor birama, contoh CurvedInfinite(1)[]';
        curves.push({bar:num,sec:1e9,at:errAt});
      } else {
        if(inf) throw 'Infinite untuk mengulang cukup satu';
        if(kind==='DS'){if(segno===null) throw 'DS butuh Segno sebelumnya';ds=true;}
        inf={kind,from:num||0,to:+im[4]||num||0,at:errAt};
      }
      continue;
    }
    if(!(m=re.exec(body))) break;
    errAt=[all.length+from+m[0].search(/\S/),all.length+re.lastIndex];
    if(ds&&coda===null&&!(inf&&inf.kind==='DS')) throw 'DS harus berada di akhir lagu';
    const prev=notes[notes.length-1];
    if(m[1]){mul=TUP[m[2].toLowerCase()];if(!mul) throw 'Tuplet tidak dikenal: '+m[2];}
    else if(m[3]) mul=1;
    else if(m[4]){if(prev&&prev.midi===null) throw 'Tie tidak bisa dipakai pada Rest karena Rest adalah istirahat, bukan not';if(!prev||prev.tie) throw 'Tie harus berada di antara dua not';prev.tie=true;}
    else if(m[5]){if(segno!==null) throw 'Segno cukup satu';segno=notes.length;}
    else if(m[6]){if(segno===null) throw 'DS butuh Segno sebelumnya';ds=true;}
    else if(m[8]) throw 'BPMRush sudah diganti GetsRush::(BPM: '+m[8]+')';
    else if(m[12]){
      const from=+m[12],to=+(m[13]||m[12]),times=+m[14];
      if(from<1||to<from) throw 'Birama Loop tidak benar';
      if(times<1||times>50) throw 'Loop diulang 1 sampai 50 kali';
      loops.push({from,to,times,at:errAt});
    }
    else if(m[15]){
      if(+m[15]<1||!(+m[16]>0)) throw 'Curved butuh birama mulai 1 dan detik lebih dari 0';
      curves.push({bar:+m[15],sec:+m[16],at:errAt});
    }
    else if(m[17]){
      tracks=[...new Set(m[17].split(',').map(Number).filter(v=>v))];
      if(!tracks.length||tracks.some(v=>v>active.length)) throw 'Instru('+m[17].trim()+'): pilih dulu alat musiknya (terpilih '+active.length+')';
    }
    else if(m[9]){
      const rest=/^Rest/.test(m[9]);
      if(/[SFNPDGAR]/.test(m[9].slice(1))) throw 'Huruf tambahan harus kecil: '+m[9];
      const q=rest?['','',m[9].slice(4),'','']:m[9].slice(1).match(/^([A-Za-z#]*?)([pdgar]*)([2-6]?)([pdgar]*)$/);
      if(!q) throw 'Not salah: '+m[9];
      const mods=rest?q[2]:q[2]+q[4],dots=mods.split('p').length-1,fx=mods.replace(/p/g,'');
      if(fx.length>1) throw 'Huruf d, g, a, r tidak boleh bertumpuk: '+m[9];
      const name=rest?'Rest':m[9][0]+q[1]+q[3];
      let midi=null;
      if(m[11]) throw 'Tanda [ ] tidak dipakai lagi. Tulis langsung di not, contoh Fs(1/4)';
      if(name!=='Rest'){
        const [,L,acc,oct]=name.match(/^([A-G])([A-Za-z#]*)(\d?)$/)||[];
        if(!L) throw 'Not salah: '+name;
        if(/[pdgar]/.test(acc)) throw 'Huruf p, d, g, a, r ditulis setelah Sharp atau Flat: '+m[9];
        if(/[SFN]/.test(acc)) throw 'Huruf kromatik harus kecil (s, f, n): '+name;
        if(acc&&!(acc in ACC)){
          if(/^[sfn]+$/.test(acc)) throw 'Tanda kromatik bertumpuk pada '+name+'. Pakai satu tanda saja.';
          throw 'Tanda kromatik tidak dikenal pada '+name+'. Pakai s, f, atau n';
        }
        const sig=altered(pos), shift=acc?ACC[acc]:sig.list.includes(L)?Math.sign(sig.n):0;
        midi=12*(+(oct||4)+1)+SEMI[L]+shift;
      }
      if(prev&&prev.tie&&midi===null) throw 'Tie tidak bisa dipakai pada Rest karena Rest adalah istirahat, bukan not';
      const [a,b]=m[10].split('/'), beats=fx==='a'?0:a/b*4*mul*(2-1/2**dots);
      notes.push({midi,beats,pos,fx,label:name+'.'.repeat(dots)+fx,dots,tracks});
      pos+=beats;
    } else throw /^(KeyRush|RhythmRush)/.test(m[18])?'KeyRush dan RhythmRush sudah diganti GetsRush::(...)':'Kode salah: '+m[18]+' (contoh yang benar: C(1/4))';
  }
  errAt=null;
  if(!notes.length&&kicks.length) notes.push({midi:null,beats:0,pos:0,bpm:+bpm,label:'Rest',fx:'',dots:0,tracks:[1]});
  if(toCoda!==null&&coda===null) throw 'ToCoda butuh Coda setelah DS';
  if(coda===notes.length) throw 'Coda harus diikuti not';
  if(!notes.length) throw 'Belum ada not';
  if(notes[notes.length-1].tie) throw 'Tie di akhir harus diikuti not';
  if(segno===notes.length) throw 'Segno harus diikuti not';
  // keyframe: tempo dinaikkan sedikit demi sedikit tiap seperempat ketukan
  ramps.forEach(r=>{
    errAt=r.at;
    const from=startOf(r.a),to=startOf(r.b);
    if(to-from>4000) throw 'GetsEb: rentang birama terlalu panjang';
    for(let p=from;p<to-1e-9;p+=.25) rush.push({pos:p,bpm:r.t0+(r.t1-r.t0)*(p-from)/(to-from)});
    rush.push({pos:to,bpm:r.t1});
  });
  errAt=null;
  rush.sort((x,y)=>x.pos-y.pos);
  notes.forEach((x,i)=>{
    x.bpm=rush.filter(r=>r.pos<=x.pos+1e-9).pop().bpm;
    x.segno=i===segno;
  });
  enoch.forEach(e=>{
    errAt=e.at;
    const part=notes.filter(x=>x.pos>=startOf(e.bar)-1e-9&&x.pos<startOf(e.bar+1)-1e-9);
    if(!part.length) throw 'Enoch: birama '+e.bar+' tidak ada';
    part.forEach(x=>{const nama=x.midi===null?null:respell(x.midi,e.kind);if(nama) x.label=nama+'.'.repeat(x.dots)+x.fx;});
  });
  ott.forEach(o=>{
    errAt=o.at;
    const part=notes.filter(x=>x.pos>=startOf(o.bar)-1e-9&&x.pos<startOf(o.bar+1)-1e-9);
    if(!part.length) throw 'Ottava: birama '+o.bar+' tidak ada';
    part.forEach(x=>{if(x.midi!==null){x.midi+=o.up;x.label+=o.up>0?' 8va':' 8vb';}});
  });
  fxs.forEach(f=>{
    errAt=f.at;
    if(/^(reverse|proceed)/i.test(f.name)){
      const x=notes[f.i];
      if(!x||!(f.sec>0)) throw f.name+' butuh not sesudahnya dan detik lebih dari 0';
      if(x.move) throw 'Reverse dan Proceed tidak boleh bertumpuk';
      x.move={name:f.name.toLowerCase(),sec:f.sec};
      return;
    }
    let left=f.sec;
    for(let i=f.i;i<notes.length&&left>1e-9;i++){
      const x=notes[i],d=x.beats*60/x.bpm;
      if(f.name==='Curved'){if(x.curve) throw 'Curved bertumpuk pada not '+x.label;x.curve=Math.min(d,left);}
      else if(f.name==='Chain') x.chain=true;
      else x.wave=rate;
      left-=d;
    }
  });
  kicks.forEach(k=>{
    const x=notes[Math.min(k.i,notes.length-1)];
    (x.kicks=x.kicks||[]).push({...k,off:k.i<notes.length?0:x.beats*60/x.bpm});
  });
  curves.forEach(c=>{
    errAt=c.at;
    let left=c.sec;
    const from=notes.findIndex(x=>x.pos>=startOf(c.bar)-1e-9&&x.pos<startOf(c.bar+1)-1e-9);
    if(from<0) throw 'Curved: birama '+c.bar+' tidak ada';
    for(let i=from;i<notes.length&&left>1e-9;i++){
      const x=notes[i],dur=x.beats*60/x.bpm;
      if(x.curve) throw 'Curved bertumpuk pada not '+x.label+' di birama '+c.bar;
      if(x.midi!==null) x.curve=Math.min(dur,left);
      left-=dur;
    }
  });
  let ex=notes.slice();
  loops.forEach((l,i)=>{
    errAt=l.at;
    if(loops.slice(0,i).some(o=>l.from<=o.to&&o.from<=l.to)) throw 'Birama Loop tidak boleh bertumpuk';
    const part=notes.filter(x=>x.pos>=startOf(l.from)-1e-9&&x.pos<startOf(l.to+1)-1e-9);
    if(!part.length) throw 'Birama '+l.from+' tidak ada';
    const copy=[];
    for(let k=0;k<l.times;k++) part.forEach(x=>copy.push({...x,segno:false}));
    ex.splice(ex.indexOf(part[part.length-1])+1,0,...copy);
  });
  let order=ex,back=null,loopAt=null,loopTime=0;
  const list=[];
  if(inf&&inf.kind==='DS') back=ex.indexOf(notes[segno]);
  else if(inf){
    errAt=inf.at;
    const part=inf.from?notes.filter(x=>x.pos>=startOf(inf.from)-1e-9&&x.pos<startOf(inf.to+1)-1e-9):notes;
    if(!part.length) throw 'InfiniteLoop: birama '+inf.from+' tidak ada';
    back=ex.indexOf(part[0]);order=ex.slice(0,ex.lastIndexOf(part[part.length-1])+1);
  } else if(coda!==null){
    const end=ex.indexOf(notes[coda]),head_=ex.slice(0,end);
    order=head_.concat(head_.slice(ex.indexOf(notes[segno]),ex.indexOf(notes[toCoda])),ex.slice(end));
  } else if(ds) order=ex.concat(ex.slice(ex.indexOf(notes[segno])));
  errAt=null;
  let t=0,beats=0,joined=false,last=+bpm;
  if(back!==null){order=order.slice();order[back]={...order[back],loopStart:true};}
  order=reorder(order);
  if(!order.length) throw 'Belum ada not';
  order.forEach(x=>{
    if(x.loopStart&&loopAt===null){joined=false;loopAt=list.length;loopTime=t;}
    const dur=x.beats*60/x.bpm, p=list[list.length-1];
    if(joined&&p.midi===x.midi){p.dur+=dur;p.beats+=x.beats;}
    else{
      if(joined) p.legato=true;
      list.push({midi:x.midi,label:x.label,beat:beats,beats:x.beats,bpm:x.bpm,curve:x.curve,tracks:x.tracks,fx:x.fx,kicks:x.kicks,wave:x.wave,legato:x.chain,chain:x.chain,pos:x.pos,bar:barOf(x.pos),at:t,dur,segno:x.segno,rush:x.bpm!==last?x.bpm:0});
    }
    last=x.bpm;joined=x.tie;t+=dur;beats+=x.beats;
  });
  list.forEach((x,i)=>{
    const next=list[i+1];
    if(x.curve&&x.midi!==null&&next&&next.midi!==null&&next.midi!==x.midi) x.bend={pitch:next.midi,at:Math.min(x.curve,x.dur)};
  });
  list.forEach(x=>(x.kicks||[]).forEach(k=>{t=Math.max(t,x.at+k.off+k.sec);}));
const extra=[];
  list.forEach(x=>(x.kicks||[]).forEach(k=>{
    if(!k.midis) return;
    for(let j=0;j<k.n;j++){
      const at=x.at+k.off+j*k.sec/k.n,dur=k.sec/k.n*.95;
      k.midis.forEach((midi,c)=>extra.push({midi,at,dur,beat:x.beat+(at-x.at)*x.bpm/60,beats:dur*x.bpm/60,bpm:x.bpm,voice:3,tracks:[1],fx:'',pos:x.pos,bar:x.bar,label:k.type==='Bass'?'Bass':c?'':k.label}));
    }
  }));
  if(extra.length){
    list.push(...extra);list.sort((a,b)=>a.at-b.at);
    if(loopAt!==null) loopAt=list.findIndex(x=>x.at>=loopTime-1e-9);
  }
  return {list,beam,group,loopAt,loopTime,total:t,bars:barOf(Math.max(0,beats-1e-6))};
}

let lastS=null;

// "Bass::" memulai jalur kedua yang berbunyi bersamaan dengan melodi
function parse(src){
  const m=src.match(/^[ \t]*(Bass|Iringan)::[ \t]*$/m),h=src.match(/^[\s\S]*?Reversal::\([^)]*\)/i);
  if(!m||!h) return parseOne(src);
  const a=parseOne(src.slice(0,m.index).trimEnd()+'\nEnd');
  let b;
  try{b=parse(h[0]+'\n'+src.slice(m.index+m[0].length));}
  catch(e){if(errAt) errAt=errAt.map(v=>Math.max(0,v-h[0].length-1+m.index+m[0].length));throw e;}
  const list=a.list.concat(b.list.map(x=>({...x,voice:x.voice||(m[1]==='Bass'?2:4)}))).sort((x,y)=>x.at-y.at);
  const loopAt=a.loopAt===null?null:list.findIndex(x=>x.at>=a.loopTime-1e-9);
  return {...a,list,loopAt,total:Math.max(a.total,b.total),bars:Math.max(a.bars,b.bars)};
}
active=Array(32).fill(DEF);
const GUIDE="Stripes Codes Music (StripeMotions). Wajib: baris 1 GetInstru::(Key: C, BPM: 120, RHYTHM: 4/4), baris 2 Reversal::(Auto), baris terakhir End.\nNot: C D E F G A B + huruf kromatik (s kres, f mol, n natural) + oktaf 2-6 + durasi (1/1 sampai 1/64). Contoh Fs5(1/8), Bf(1/4). p = titik: Cp(1/4).\nRest(1/4). Tie: C(1/2) Tie C(1/4) (tidak boleh dengan Rest). Tuplet(Triol){ C(1/8) D(1/8) E(1/8) }.\nGetsRush::(Key: G, BPM: 90, RHYTHM: 3/4) mengubah di tengah lagu. [Loop][2](1) mengulang birama. Segno ... DS. Ottava[2].\nBaris Bass:: memulai jalur bass yang berbunyi bersamaan. Coda: Segno ... ToCoda ... DS Coda ... GetsEb:(60)[1]{5}{120} menaikkan tempo perlahan (tempo awal, birama awal, birama tujuan, tempo akhir). Chord:(2)[Am] akor, Bass:(2)[4] bass 4 ketukan, Drum:(2)[4] drum; () detik, berbunyi bersama not sesudahnya.";
const code={type:'object',properties:{kode:{type:'string',description:'Kode Stripes lengkap'}},required:['kode']};
const TOOLS=[
 {name:'panduan_stripes',description:'Aturan penulisan Stripes Codes Music. Baca sebelum menulis lagu.',inputSchema:{type:'object',properties:{}}},
 {name:'periksa_kode',description:'Memeriksa kode Stripes dan menunjukkan letak kesalahan.',inputSchema:code},
 {name:'buat_link',description:'Memeriksa kode lalu membuat link untuk membuka dan memutar lagu di StripeMotions.',inputSchema:code}
];
function check(src){
  try{const r=parse(src);return {ok:true,text:'Kode benar: '+r.list.length+' nada, '+r.total.toFixed(1)+' detik.'};}
  catch(e){return {ok:false,text:String(e)+(errAt?' Bagian: '+src.slice(errAt[0],errAt[1]):'')};}
}
function call(name,args,host){
  const say=(text,isError=false)=>({content:[{type:'text',text}],isError});
  if(name==='panduan_stripes') return say(GUIDE);
  const src=String((args&&args.kode)||'');
  if(src.length>20000) return say('Kode terlalu panjang',true);
  const r=check(src);
  if(name==='periksa_kode') return say(r.text,!r.ok);
  if(name==='buat_link') return r.ok?say(r.text+' Buka: https://'+host+'/#kode='+Buffer.from(src).toString('base64url')):say(r.text,true);
  return say('Alat tidak dikenal',true);
}
module.exports=(req,res)=>{
  // izinkan klien AI berbasis browser
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version');
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
  if(req.method!=='POST'){res.statusCode=405;res.setHeader('Allow','POST');return res.end();}
  const reply=(body,status=200)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body));};
  let m=req.body;
  try{if(typeof m==='string') m=JSON.parse(m);}catch(e){m=null;}
  if(!m||!m.method) return reply({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Permintaan tidak valid'}},400);
  if(m.id===undefined){res.statusCode=202;return res.end();}
  const ok=result=>reply({jsonrpc:'2.0',id:m.id,result});
  if(m.method==='initialize') return ok({protocolVersion:m.params?.protocolVersion||'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'stripemotions',version:'1.0.0'}});
  if(m.method==='ping') return ok({});
  if(m.method==='tools/list') return ok({tools:TOOLS});
  if(m.method==='tools/call') return ok(call(m.params?.name,m.params?.arguments,req.headers.host));
  reply({jsonrpc:'2.0',id:m.id,error:{code:-32601,message:'Metode tidak dikenal'}});
};

// dipakai oleh api/scm.js
module.exports.run=src=>{
  try{return {r:parse(src)};}
  catch(e){return {error:String(e),at:errAt};}
};
