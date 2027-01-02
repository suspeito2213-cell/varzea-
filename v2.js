"use strict";
/* ---------- regras, clubes múltiplos, valor de mercado ---------- */
const clubs=p=>[p.teamId,...(p.also||[])].filter(Boolean);
const inClub=(p,t)=>clubs(p).includes(t);
movesOf=function(p){const rec=p.moves||[],out=[...rec],h=playedBy(p.id),now=clubs(p),both=(a,b)=>now.includes(a)&&now.includes(b);
 for(let i=1;i<h.length;i++){const from=h[i-1].stats[p.id].t,to=h[i].stats[p.id].t;if(from!==to&&!both(from,to)&&!rec.some(x=>x.from===from&&x.to===to))out.push({d:h[i].date,from,to})}
 const last=h.length?h[h.length-1].stats[p.id].t:"";if(last&&!now.includes(last)&&!out.some(x=>x.from===last))out.push({d:"",from:last,to:p.teamId||""});return out};
formerClubs=function(p){const C={},now=clubs(p);for(const m of playedBy(p.id)){const s=m.stats[p.id];if(now.includes(s.t))continue;const c=C[s.t]||(C[s.t]={t:s.t,j:0,g:0,a:0,y:new Set()});c.j++;c.g+=int(s.g);c.a+=int(s.a);c.y.add(String(m.date).slice(0,4))}return Object.values(C)};
const stars=n=>`<span style="color:#e2a100" aria-label="Importância ${n||3} de 5">${"★".repeat(n||3)}${"☆".repeat(5-(n||3))}</span>`;
const money=v=>v>=1e6?"R$ "+(v/1e6).toFixed(1).replace(".",",")+" mi":v>=1e3?"R$ "+Math.round(v/1e3)+" mil":"R$ "+Math.round(v);
function allTime(fn){const old=season;season="all";try{return fn()}finally{season=old}}
function market(p){if(p.value)return{v:p.value,why:["Definido pelo dono"]};
 return allTime(()=>{const t=totals(p.id),h=history(p.id),o=ovr(p)||50,a=parseInt(age(p))||25;
  const base=Math.pow(o/100,4)*200000,fa=a<=17?1.1:a<=23?1.25:a<=28?1.15:a<=31?.9:a<=35?.65:.45,
  fn=t.n?Math.max(.6,1+(t.avg-6.5)*.2*Math.min(1,t.n/5)):1;
  let pts=0;for(const m of h){const s=m.stats[p.id],w=(compDoc(m.comp)?.imp||2)/3;pts+=(int(s.g)+int(s.a)*.7+(motm(m)===p.id?1:0))*w}
  const fp=1+Math.min(.8,pts/Math.max(t.j,3)*.4),fs=1+(p.skills?.length||0)*.02;
  return{v:Math.round(base*fa*fn*fp*fs/500)*500,why:[`Geral ${o}`,`Idade ×${fa}`,`Notas ×${fn.toFixed(2)}`,`Gols, assist. e craques ×${fp.toFixed(2)}`,`Habilidades ×${fs.toFixed(2)}`]}})}
const squad=id=>all("players").filter(p=>inClub(p,id)).sort((a,b)=>GRP(a.pos)-GRP(b.pos)||int(a.num)-int(b.num));
const squadValue=id=>squad(id).reduce((n,p)=>n+market(p).v,0);

/* ---------- campeões e troféus ---------- */
function podium(c){return allTime(()=>{const ms=compMatches(c.name),fmt=c.format||"liga";let first="",second="";
 if(fmt==="liga"){const n=(c.teams||[]).length,need=n*(n-1)/2*(c.legs||1);
  if(ms.length&&ms.length>=need&&ms.every(m=>m.status==="encerrado")){const t=table(c.name);first=t[0]?.id||"";second=t[1]?.id||""}}
 else{const f=ties(ms.filter(m=>m.fase==="Final"))[0];if(f?.win){first=f.win;second=f.win===f.a?f.b:f.a}}
 if(c.champ){if(c.champ!==first)second=first&&first!==c.champ?first:second===c.champ?"":second;first=c.champ}
 return{first,second}})}
function trophies(id){const list=all("comps").map(c=>({c,p:podium(c)})).sort((a,b)=>(b.c.imp||3)-(a.c.imp||3)||String(b.c.year).localeCompare(String(a.c.year)));
 return{won:list.filter(x=>x.p.first===id),vice:list.filter(x=>x.p.second===id),old:String(D.teams.get(id)?.old||"").split("\n").map(x=>x.trim()).filter(Boolean)}}
const openComp=(name,label,cls="chip")=>`<a class="${cls}" href="#liga-ver" data-comp-open="${esc(name)}">${label}</a>`;
document.addEventListener("click",e=>{const a=e.target.closest("[data-comp-open]");if(!a)return;comp=a.dataset.compOpen;season="all";if(location.hash==="#liga-ver")render()});
const ligaDetail=V.liga;
V.liga=id=>{if(id==="ver")return `<a class="chip" href="#liga" style="display:inline-block;margin-bottom:10px">‹ Todos os torneios</a>`+ligaDetail();
 const docs=all("comps").filter(c=>season==="all"||String(c.year)===season).sort((a,b)=>String(b.year).localeCompare(String(a.year))||(b.imp||3)-(a.imp||3));
 const loose=comps().filter(n=>!compDoc(n));
 return (canEdit()?'<button class="btn" data-edit="comp" style="width:100%;margin-bottom:10px">🏆 + Criar campeonato</button>':"")+seasonSel()+
 (docs.map(c=>{const p=podium(c),n=compMatches(c.name).length;return openComp(c.name,`<div class="row"><div class="big">🏆</div><div class="grow"><b>${esc(c.name)}</b> <span class="mut">${esc(c.year)}</span><div>${stars(c.imp)}</div><div class="mut">${FMT[c.format||"liga"]} ${c.size?" · "+c.size+"x"+c.size:""} · ${c.mins||90} min · ${(c.teams||[]).length} times · ${n} jogos</div>${p.first?`<div><b>Campeão: ${esc(tname(p.first))}</b></div>`:""}</div><span>›</span></div>`,"card").replace('class="card"','class="card" style="display:block"')}).join("")||empty("Nenhum torneio ainda."))+
 (loose.length?`<div class="card"><h3>Outros jogos</h3><div class="tabs">${loose.map(n=>openComp(n,esc(n))).join("")}</div></div>`:"")};

/* ---------- time: elenco, troféus e história ---------- */
function teamStats(id,ms){const r={j:0,V:0,E:0,D:0,gp:0,gc:0,cs:0};for(const m of ms||matches().filter(inSeason)){if(m.status!=="encerrado"||(m.home!==id&&m.away!==id))continue;
 const[f,g]=m.home===id?[int(m.hs),int(m.as)]:[int(m.as),int(m.hs)];r.j++;r.gp+=f;r.gc+=g;if(!g)r.cs++;r[f>g?"V":f<g?"D":"E"]++}return r}
const aprov=r=>r.j?Math.round((r.V*3+r.E)/(r.j*3)*100):0;
function clubTop(id){const T={};for(const m of matches().filter(inSeason)){if(m.status==="agendado")continue;for(const[pid,s]of Object.entries(m.stats||{})){if(s.t!==id||!D.players.has(pid))continue;const t=T[pid]||(T[pid]={p:D.players.get(pid),j:0,g:0,a:0});t.j++;t.g+=int(s.g);t.a+=int(s.a)}}return Object.values(T)}
function historyHtml(t){return allTime(()=>{const ms=matches().filter(m=>m.status==="encerrado"&&(m.home===t.id||m.away===t.id));
 const years={};ms.forEach(m=>(years[String(m.date).slice(0,4)]??=[]).push(m));const tr=trophies(t.id),top=clubTop(t.id);
 const diff=m=>(int(m.hs)-int(m.as))*(m.home===t.id?1:-1);const win=[...ms].sort((a,b)=>diff(b)-diff(a))[0];
 const rank=(k,l)=>{const r=top.filter(x=>x[k]).sort((a,b)=>b[k]-a[k]).slice(0,5);return r.length?`<div class="card"><h3>${l}</h3>${r.map(x=>prow(x.p,`<b>${x[k]}</b>`)).join("")}</div>`:""};
 return `<div class="card"><h3>📜 Nossa história</h3><p class="mut">${t.year?"Fundado em "+esc(t.year):""}${t.city?" · "+esc(t.city):""}</p><p style="white-space:pre-wrap;margin-top:6px">${esc(t.history||"A história deste clube ainda não foi escrita.")}</p></div>`+
 (Object.keys(years).length?`<div class="card"><h3>Temporada a temporada</h3>${Object.entries(years).sort().reverse().map(([y,l])=>{const r=teamStats(t.id,l),won=tr.won.filter(x=>String(x.c.year)===y);return `<div style="border-top:1px solid var(--line);padding:8px 0"><b>${esc(y)}</b> <span class="mut">${r.j} jogos · ${r.V}V ${r.E}E ${r.D}D · ${r.gp}:${r.gc} · ${aprov(r)}%</span>${won.map(x=>`<div>🏆 ${esc(x.c.name)}</div>`).join("")}</div>`}).join("")}</div>`:"")+
 (ms.length?`<div class="card"><h3>Primeiro jogo</h3>${mrow(ms[0])}</div>`:"")+(win&&diff(win)>0?`<div class="card"><h3>Maior vitória</h3>${mrow(win)}</div>`:"")+rank("g","⚽ Maiores artilheiros")+rank("j","👕 Quem mais jogou")+rank("a","👟 Líderes em assistências")})}
function trophyHtml(id){const t=trophies(id),item=(x,icon)=>openComp(x.c.name,`<div class="big">${icon}</div><div class="grow"><b>${esc(x.c.name)}</b><div class="mut">${esc(x.c.year)}</div>${stars(x.c.imp)}</div>`,"match");
 return `<div class="card"><h3>🏆 Sala de troféus (${t.won.length+t.old.length})</h3>${t.won.map(x=>item(x,"🏆")).join("")}${t.old.map(x=>`<div class="match"><div class="big">🏆</div><b>${esc(x)}</b></div>`).join("")}${t.won.length+t.old.length?"":'<span class="mut">A estante ainda está esperando o primeiro título.</span>'}</div>`+(t.vice.length?`<div class="card"><h3>🥈 Vice-campeonatos</h3>${t.vice.map(x=>item(x,"🥈")).join("")}</div>`:"")}
V.time=id=>{const t=D.teams.get(id);if(!t)return empty("Time não encontrado.");const ps=squad(id),r=teamStats(id),ms=matches().filter(m=>inSeason(m)&&(m.home===id||m.away===id));
 if(!["elenco","jogos","trofeus","hist"].includes(tab))tab="elenco";
 const coaches=all("coaches").filter(c=>c.teamId===id);
 const body=tab==="trofeus"?trophyHtml(id):tab==="hist"?historyHtml(t):tab==="jogos"?`<div class="card">${[...ms].reverse().map(mrow).join("")||'<span class="mut">Sem jogos.</span>'}</div>`:
 (coaches.length?`<div class="card"><h3>Comissão técnica</h3>${coaches.map(coachRow).join("")}</div>`:"")+`<div class="card">${ps.map(p=>prow(p,rt(totals(p.id).avg),`#${int(p.num)} · ${POS[p.pos]} · ${money(market(p).v)}${p.teamId!==id?" · também "+tname(p.teamId):""}`)).join("")||'<span class="mut">Sem jogadores.</span>'}</div>`;
 return editBar("team",id)+`<div class="card row">${av(t,true)}<div class="grow"><h3 style="margin:0">${esc(t.name)}</h3><div class="mut">${esc([t.city,t.field,!coaches.length&&t.coach&&"Técnico: "+t.coach,t.year&&"Desde "+t.year].filter(Boolean).join(" · "))}</div><div><b>Elenco: ${money(squadValue(id))}</b></div></div></div>`+
 chips([["elenco","Elenco"],["jogos","Jogos"],["trofeus","Troféus"],["hist","História"]],tab,"tab")+(tab==="elenco"||tab==="jogos"?seasonSel()+`<div class="card stats"><div><b>${r.V}</b>Vitórias</div><div><b>${r.E}</b>Empates</div><div><b>${r.D}</b>Derrotas</div><div><b>${r.gp}</b>Gols pró</div><div><b>${r.gc}</b>Gols contra</div><div><b>${aprov(r)}%</b>Aproveit.</div></div>`:"")+body};

/* ---------- comparação de times ---------- */
let vs=["",""];
V.vs=()=>{const ts=all("teams").sort((a,b)=>a.name.localeCompare(b.name));
 const pickT=i=>`<label>Time ${i+1}<select data-vs="${i}"><option value="">Escolha…</option>${ts.map(t=>`<option value="${esc(t.id)}"${t.id===vs[i]?" selected":""}>${esc(t.name)}</option>`).join("")}</select></label>`;
 const[a,b]=vs.map(i=>D.teams.get(i));let body="";
 if(a&&b){const data=t=>{const r=teamStats(t.id),s=squad(t.id),avg=f=>s.length?Math.round(s.reduce((n,p)=>n+f(p),0)/s.length):0;return[s.length,avg(ovr),squadValue(t.id),trophies(t.id).won.length+trophies(t.id).old.length,r.j,r.V,r.E,r.D,r.gp,r.gc,aprov(r),r.cs]};
  const x=data(a),y=data(b);const direct=matches().filter(m=>inSeason(m)&&m.status==="encerrado"&&[m.home,m.away].includes(a.id)&&[m.home,m.away].includes(b.id)&&a.id!==b.id);const d=teamStats(a.id,direct);
  body=`<div class="card hero">${[a,null,b].map(t=>t?`<a href="#time-${esc(t.id)}">${av(t,true)}${esc(t.name)}</a>`:"<b>×</b>").join("")}</div><div class="card">${["Jogadores","Geral médio","Valor do elenco","Títulos","Jogos","Vitórias","Empates","Derrotas","Gols pró","Gols contra","Aproveitamento %","Sem sofrer gol"].map((l,i)=>`<div class="row"><b>${i===2?money(x[i]):x[i]}</b><span class="grow mut" style="text-align:center">${l}</span><b>${i===2?money(y[i]):y[i]}</b></div><div class="bar"><i style="flex:${x[i]||.01}"></i><i style="flex:${y[i]||.01};background:#3a50e0"></i></div>`).join("")}</div><div class="card"><h3>Confronto direto</h3><div class="stats"><div><b>${d.V}</b><span class="mut">${esc(a.name)}</span></div><div><b>${d.E}</b><span class="mut">Empates</span></div><div><b>${d.D}</b><span class="mut">${esc(b.name)}</span></div></div>${direct.reverse().map(mrow).join("")}</div>`}
 return seasonSel()+`<div class="card f2">${pickT(0)}${pickT(1)}</div>${body}`};
document.addEventListener("change",e=>{if(e.target.dataset.vs!==undefined){vs[+e.target.dataset.vs]=e.target.value;render()}});

/* ---------- técnicos ---------- */
const STYLES=["Equilibrado","Ofensivo","Defensivo","Contra-ataque","Posse de bola","Pressão alta","Bola longa","Jogo pelas pontas"];
function coachOf(t,date){return all("coaches").find(c=>c.teamId===t&&(!c.since||!date||date>=c.since))?.id||""}
const coachOpts=()=>[["","—"],...all("coaches").map(c=>[c.id,c.name])];
function coachGames(c){return matches().filter(m=>m.status==="encerrado").map(m=>{const h=m.ch||coachOf(m.home,m.date),a=m.ca||coachOf(m.away,m.date);return h===c.id?{m,t:m.home}:a===c.id?{m,t:m.away}:null}).filter(Boolean)}
const coachRow=c=>`<a class="match" href="#tecnico-${esc(c.id)}">${av(c,false,D.teams.get(c.teamId)?.color)}<div class="grow"><b>${esc(c.name)}</b><div class="mut">${esc(c.style||"")} · ${esc(tname(c.teamId))}</div></div><span>›</span></a>`;
V.tecnicos=()=>{const l=all("coaches").sort((a,b)=>a.name.localeCompare(b.name));return (canEdit()?'<button class="btn" data-edit="coach" style="width:100%;margin-bottom:10px">+ Novo técnico</button>':"")+(l.length?`<div class="card">${l.map(coachRow).join("")}</div>`:empty("Nenhum técnico cadastrado."))};
V.tecnico=id=>{const c=D.coaches.get(id);if(!c)return empty("Técnico não encontrado.");const g=coachGames(c),r={V:0,E:0,D:0,gp:0,gc:0};const titles=[];
 for(const{m,t}of g){const s=teamStats(t,[m]);for(const k in r)r[k]+=s[k]}
 for(const x of all("comps")){const champ=podium(x).first;if(champ&&g.some(y=>y.t===champ&&y.m.comp===x.name))titles.push(x)}
 const manual=String(c.titles||"").split("\n").map(x=>x.trim()).filter(Boolean),j=g.length;
 return editBar("coach",id)+`<div class="card row">${av(c,false,D.teams.get(c.teamId)?.color)}<div class="grow"><h3 style="margin:0">${esc(c.name)}</h3><a class="mut" href="#time-${esc(c.teamId)}">${esc(tname(c.teamId))}</a></div></div><div class="card grid"><div><small>Estilo de jogo</small><b>${esc(c.style||"—")}</b></div><div><small>Formação favorita</small><b>${esc(c.formation||"—")}</b></div><div><small>Idade</small><b>${age(c)}</b></div><div><small>Aproveitamento</small><b>${j?Math.round((r.V*3+r.E)/(j*3)*100)+"%":"—"}</b></div></div>`+(c.bio?`<div class="card" style="white-space:pre-wrap">${esc(c.bio)}</div>`:"")+
 `<div class="card stats"><div><b>${j}</b>Jogos</div><div><b>${r.V}</b>Vitórias</div><div><b>${r.E}</b>Empates</div><div><b>${r.D}</b>Derrotas</div><div><b>${r.gp}</b>Gols pró</div><div><b>${r.gc}</b>Gols contra</div></div><div class="card"><h3>🏆 Conquistas</h3>${titles.map(x=>`<div class="match">🏆<div class="grow"><b>${esc(x.name)}</b><div class="mut">${esc(x.year)}</div></div>${stars(x.imp)}</div>`).join("")}${manual.map(x=>`<div class="match">🏆<b>${esc(x)}</b></div>`).join("")}${titles.length||manual.length?"":'<span class="mut">Nenhum título ainda.</span>'}</div>`+(j?`<div class="card"><h3>Últimos jogos</h3>${g.slice(-8).reverse().map(x=>mrow(x.m)).join("")}</div>`:"")};
F.coach=id=>{const c=D.coaches.get(id)||{};open(id?"Editar técnico":"Novo técnico",inp("name","Nome",c.name,"required")+fileInp("Foto")+sel("teamId","Time",[["","Sem time"],...teamOpts()],c.teamId||"")+`<div class="f2">${inp("birth","Nascimento",c.birth,'type="date"')}${inp("since","No time desde",c.since,'type="date"')}</div><div class="f2">${sel("style","Estilo de jogo",STYLES.map(x=>[x,x]),c.style)}${sel("formation","Formação favorita",[...new Set(Object.values(FORMS).flat())].map(x=>[x,x]),c.formation||"4-4-2")}</div><label>Sobre<textarea name="bio" rows="3">${esc(c.bio||"")}</textarea></label><label>Conquistas anteriores (uma por linha)<textarea name="titles" rows="3">${esc(c.titles||"")}</textarea></label>`,
 async f=>{const o=Object.fromEntries(["name","teamId","birth","since","style","formation","bio","titles"].map(k=>[k,String(f.get(k)).trim()]));o.img=await upload(f.get("file"),c.img);await ref("coaches",id).set(o)})};

/* ---------- campinho e formações ---------- */
const FORMS={5:["2-2","1-2-1","3-1"],6:["2-2-1","3-2","2-3","1-3-1"],7:["2-3-1","3-2-1","2-2-2"],8:["3-3-1","2-4-1","3-2-2"],9:["3-3-2","3-4-1","4-3-1"],10:["4-3-2","3-4-2","4-4-1"],11:["4-4-2","4-3-3","4-2-3-1","3-5-2","5-3-2","4-1-4-1"]};
const sizeOf=m=>{const n=m.size||compDoc(m.comp)?.size;if(n)return n;const c={};Object.values(m.stats||{}).forEach(s=>{if(!s.sub)c[s.t]=(c[s.t]||0)+1});return Math.min(11,Math.max(5,...Object.values(c),5))};
function slots(f){const rows=f.split("-").map(Number),out=[{x:50,y:5,g:0}];rows.forEach((n,i)=>{const y=rows.length>1?26+i*66/(rows.length-1):60;for(let j=0;j<n;j++)out.push({x:n===1?50:n===2?30+j*40:n===3?20+j*30:12+j*76/(n-1),y,g:i===0?1:i===rows.length-1?3:2})});return out}
/* coloca cada titular na vaga mais parecida com a posição dele; o gol é sempre ocupado primeiro */
function place(players,f){const free=players.map(x=>x),out=new Map();
 const cost=(p,s)=>{const all=[p.pos,...(p.pos2||[])];const g=Math.abs(GRP(p.pos)-s.g)*100-(all.some(k=>GRP(k)===s.g)?60:0);return g+Math.abs((SIDE[p.pos]??2)*25-s.x)/2};
 const list=slots(f);let gk=free.findIndex(x=>x.p.pos==="GOL");if(gk<0)gk=free.findIndex(x=>x.p.pos2?.includes("GOL"));
 if(free.length){const i=gk>=0?gk:free.reduce((b,x,k)=>GRP(x.p.pos)<GRP(free[b].p.pos)?k:b,0);out.set(free.splice(i,1)[0].p.id,list[0])}
 const rest=list.slice(1);while(free.length&&rest.length){let best=null;free.forEach((x,i)=>rest.forEach((s,k)=>{const c=cost(x.p,s)+(x.p.pos==="GOL"?500:0);if(!best||c<best.c)best={c,i,k}}));out.set(free.splice(best.i,1)[0].p.id,rest.splice(best.k,1)[0])}
 return out}
function sidePos(m,list,key){const f=m.form?.[key]||FORMS[sizeOf(m)][0];const starters=list.filter(x=>!x.sub),custom=starters.filter(x=>m.stats[x.p.id].x!==undefined);
 const auto=place(starters,f),on=[],bench=list.filter(x=>x.sub);
 for(const x of starters){const s=custom.includes(x)?m.stats[x.p.id]:auto.get(x.p.id);if(s)on.push({...x,x:s.x,y:s.y});else bench.push(x)}
 return{f,on,bench}}
const scr=(key,x,y,half)=>half?[100-x,4+y*.84]:key==="h"?[100-x,3.5+y*.425]:[x,96.5-y*.425-3];
const dot=(x,key,half)=>{const[l,t]=scr(key,x.x,x.y,half);return pl(x).replace('class="pl"',`class="pl" data-pid="${esc(x.p.id)}" data-k="${key}" style="left:${l}%;top:${t}%"`)};
const marks=half=>`<i style="left:22%;right:22%;top:0;height:${half?16:10}%;border-top:0"></i><i style="left:37%;right:37%;top:0;height:${half?7:4}%;border-top:0"></i>`+(half?"":`<i style="left:22%;right:22%;bottom:0;height:10%;border-bottom:0"></i><i style="left:37%;right:37%;bottom:0;height:4%;border-bottom:0"></i><i style="left:0;right:0;top:50%;border-width:2px 0 0"></i><i style="left:36%;width:28%;aspect-ratio:1;top:50%;transform:translateY(-50%);border-radius:50%"></i>`);
function lineupView(m,H,A){if(!H.length&&!A.length)return empty("Escalação ainda não informada.");
 const h=sidePos(m,H,"h"),a=sidePos(m,A,"a"),avg=l=>{const v=l.filter(x=>x.r);return v.length?Math.round(v.reduce((s,x)=>s+x.r,0)/v.length*100)/100:0};
 const label=(t,s,l)=>`<div class="card row" style="margin:8px 0">${av(D.teams.get(t),true)}<b class="grow">${esc(tname(t))}</b><span class="mut">${esc(s.f)}</span>${rt(avg(l))}</div>`;
 const bench=[...h.bench,...a.bench];
 return (canEdit()?`<button class="btn" data-edit="lineup" data-id="${esc(m.id)}" style="width:100%">📋 Ajustar formações</button>`:"")+label(m.home,h,H)+`<div class="field">${marks()}${h.on.map(x=>dot(x,"h")).join("")}${a.on.map(x=>dot(x,"a")).join("")}</div>`+label(m.away,a,A)+(bench.length?`<div class="card"><h3>Banco</h3>${bench.map(x=>prow(x.p,rt(x.r),tname(m.stats[x.p.id].t))).join("")}</div>`:"")}
F.lineup=id=>{const m=D.matches.get(id),n=sizeOf(m),draft={...m,form:{...(m.form||{})},stats:Object.fromEntries(Object.entries(m.stats||{}).map(([k,v])=>[k,{...v}]))};
 const list=t=>Object.entries(draft.stats).filter(([i,s])=>s.t===t&&D.players.has(i)).map(([i,s])=>({p:{...D.players.get(i),teamId:t},r:num(s.r),sub:!!s.sub}));
 const fsel=(k,t)=>sel("f_"+k,tname(t),FORMS[n].map(x=>[x,x]),draft.form[k]||FORMS[n][0]);
 const draw=()=>`<div class="field drag">${marks()}${[["h",m.home],["a",m.away]].map(([k,t])=>sidePos(draft,list(t),k).on.map(x=>dot(x,k)).join("")).join("")}</div>`;
 const form=open("Ajustar formações",`<p class="mut" style="margin-bottom:8px">${n} contra ${n}. Escolha a formação e arraste cada jogador para o lugar certo.</p><div class="f2">${fsel("h",m.home)}${fsel("a",m.away)}</div><div id="board" style="margin-bottom:12px">${draw()}</div>`,
  async()=>{await ref("matches",id).set((({id:_,...o})=>o)(draft))});
 form.addEventListener("change",e=>{const k=e.target.name?.slice(2);if(k!=="h"&&k!=="a")return;draft.form[k]=e.target.value;const t=k==="h"?m.home:m.away;for(const s of Object.values(draft.stats))if(s.t===t){delete s.x;delete s.y}$("#board").innerHTML=draw()});
 form.addEventListener("click",e=>{if(e.target.closest(".pl"))e.preventDefault()});
 let drag=null;const board=form.querySelector("#board");
 board.addEventListener("pointerdown",e=>{const el=e.target.closest(".pl");if(!el)return;e.preventDefault();drag=el;el.setPointerCapture(e.pointerId)});
 board.addEventListener("pointermove",e=>{if(!drag)return;const r=board.firstElementChild.getBoundingClientRect(),k=drag.dataset.k;let l=(e.clientX-r.left)/r.width*100,t=(e.clientY-r.top)/r.height*100;
  const x=Math.round(Math.min(92,Math.max(8,k==="h"?100-l:l))),y=Math.round(Math.min(100,Math.max(0,k==="h"?(t-3.5)/.425:(93.5-t)/.425)));
  const[sl,st]=scr(k,x,y);drag.style.left=sl+"%";drag.style.top=st+"%";const s=draft.stats[drag.dataset.pid];
  /* ao mover um, fixa os demais do mesmo time onde estão */
  for(const o of sidePos(draft,list(s.t),k).on){const q=draft.stats[o.p.id];q.x=o.x;q.y=o.y}s.x=x;s.y=y});
 board.addEventListener("pointerup",()=>drag=null);board.addEventListener("pointercancel",()=>drag=null)};

/* ---------- ajustes nas outras telas ---------- */
const rankBase=V.ranking;
V.ranking=()=>{if(rank!=="valor"&&rank!=="team")return rankBase();const head=rankBase().split('data-rank="valor"')[0];
 const keys=[["rating","Nota"],["g","Artilharia"],["a","Assistências"],["motm","Craque do jogo"],["cs","Sem sofrer gol"],["sv","Defesas"],["yc","Amarelos"],["rc","Vermelhos"],["team","Seleção"],["palp","Palpiteiros"],["valor","Valor de mercado"]];
 let body;if(rank==="valor"){const l=all("players").map(p=>({p,v:market(p).v})).sort((a,b)=>b.v-a.v).slice(0,30);body=l.length?`<div class="card">${l.map((x,i)=>prow(x.p,`<b>${money(x.v)}</b>`,(i+1)+"º · "+tname(x.p.teamId))).join("")}</div>`:empty("Sem jogadores.")}
 else body=selView();
 return seasonSel()+chips(keys,rank,"rank")+body};
const playerBase=V.jogador;
V.jogador=id=>{const p=D.players.get(id);const html=playerBase(id);if(!p)return html;const v=market(p);
 const card=`<div class="card"><div class="row"><div class="grow"><small class="mut">VALOR DE MERCADO</small><div class="big">${money(v.v)}</div></div></div><details><summary class="mut">Como é calculado</summary><p class="mut">${v.why.map(esc).join(" · ")}. É uma estimativa do app, só para a resenha.</p></details></div>`+(p.also?.length?`<div class="card"><h3>Joga atualmente em</h3>${clubs(p).map(t=>`<a class="match" href="#time-${esc(t)}">${av(D.teams.get(t),true)}<b>${esc(tname(t))}</b></a>`).join("")}</div>`:"");
 return html+card};
const timesBase=V.times;
V.times=()=>{const ts=all("teams").sort((a,b)=>a.name.localeCompare(b.name));
 return (ts.length?`<div class="card">${ts.map(t=>`<a class="match" href="#time-${esc(t.id)}">${av(t,true)}<div class="grow"><b>${esc(t.name)}</b><div class="mut">${squad(t.id).length} jogadores · ${money(squadValue(t.id))}</div></div><span class="mut">🏆 ${allTime(()=>{const x=trophies(t.id);return x.won.length+x.old.length})}</span></a>`).join("")}</div>`:empty("Nenhum time cadastrado ainda."))+[["vs","🆚 Comparar times"],["comparar","⚖️ Comparar jogadores"],["tecnicos","📋 Técnicos"],["transfer","🔁 Transferências"]].map(([h,l])=>`<a class="btn sec" href="#${h}" style="display:block;text-align:center;margin-bottom:8px">${l}</a>`).join("")};

/* ---------- técnicos escritos no cadastro do time ---------- */
function syncCoaches(){for(const[k,c]of D.coaches)if(c.virtual)D.coaches.delete(k);
 for(const t of all("teams")){const name=String(t.coach||"").trim();if(!name)continue;const id="t_"+t.id+"_"+vkey(name);
  if(D.coaches.has(id)||all("coaches").some(c=>c.teamId===t.id&&vkey(c.name)===vkey(name)))continue;
  D.coaches.set(id,{id,name,teamId:t.id,virtual:true})}}
const renderBase=render;render=function(){syncCoaches();renderBase()};
const coachBase=V.tecnico;
V.tecnico=id=>{const html=coachBase(id),c=D.coaches.get(id);return c?.virtual?html.replace(/<button class="btn del" data-rm="coach"[^>]*>Excluir<\/button>/,"")+(canEdit()?'<div class="card mut">Este técnico veio do cadastro do time. Toque em Editar para colocar foto, estilo de jogo e conquistas.</div>':""):html};

/* ---------- seleção do campeonato, editável ---------- */
let selComp="";
const selKey=()=>selComp?"c_"+selComp:"geral_"+season;
const selMatches=()=>{const c=D.comps.get(selComp);return c?allTime(()=>compMatches(c.name)):matches().filter(inSeason)};
const selSizeOf=()=>{const c=D.comps.get(selComp);return c?c.size||(compMatches(c.name)[0]?sizeOf(compMatches(c.name)[0]):11):11};
function selStats(){const ms=selMatches().filter(m=>m.status!=="agendado");return all("players").map(p=>({p,t:totals(p.id,ms.filter(m=>m.stats?.[p.id]))}))}
function selAuto(f){const rows=selStats().filter(x=>x.t.n).sort((a,b)=>b.t.avg-a.t.avg||b.t.j-a.t.j),used=new Set();
 return slots(f).map(s=>{const free=rows.filter(x=>!used.has(x.p.id));const x=s.g===0?free.find(x=>x.p.pos==="GOL")||free.find(x=>x.p.pos2?.includes("GOL")):free.find(x=>GRP(x.p.pos)===s.g)||free.find(x=>x.p.pos!=="GOL"&&(x.p.pos2||[]).some(k=>GRP(k)===s.g));if(x)used.add(x.p.id);return x?.p.id||""})}
function selNow(){const d=D.selections.get(selKey()),n=selSizeOf(),f=d&&FORMS[n].includes(d.f)?d.f:FORMS[n][n===11?1:0];return{custom:!!d,f,n,ids:d&&d.f===f?[...d.ids]:selAuto(f),xy:d&&d.f===f?{...(d.xy||{})}:{}}}
function selDots(v){const av={};selStats().forEach(x=>av[x.p.id]=x.t.avg);return slots(v.f).map((s,i)=>{const p=D.players.get(v.ids[i]),q=v.xy[i]||s;return p?dot({p,r:av[p.id]||0,x:q.x,y:q.y},"h",true).replace('class="pl"',`class="pl" data-i="${i}"`):""}).join("")}
function selView(){const v=selNow(),docs=all("comps");if(selComp&&!D.comps.has(selComp))selComp="";
 const has=v.ids.some(i=>D.players.has(i));
 return chips([["_","Geral"],...docs.map(c=>[c.id,c.name])],selComp||"_","selc")+(canEdit()?'<button class="btn" data-edit="selecao" style="width:100%;margin-bottom:10px">✏️ Mexer na seleção</button>':"")+
 (has?`<div class="card"><h3>⭐ Seleção (${v.f})</h3><p class="mut" style="margin-bottom:8px">${v.custom?"Escolhida pelo dono":"Automática, pelas melhores notas"}</p><div class="field half">${marks(true)}${selDots(v)}</div></div>`:empty("Lance notas ou monte a seleção na mão."))}
document.addEventListener("click",e=>{const b=e.target.closest("[data-selc]");if(!b)return;selComp=b.dataset.selc==="_"?"":b.dataset.selc;render()});
F.selecao=()=>{const key=selKey(),v=selNow(),ps=all("players").sort((a,b)=>a.name.localeCompare(b.name));
 const names=()=>slots(v.f).map((s,i)=>sel("s"+i,["Goleiro","Defesa "+i,"Meio "+i,"Ataque "+i][s.g],[["","— vazio —"],...ps.map(p=>[p.id,p.name+" ("+p.pos+")"])],v.ids[i]||"")).join("");
 const board=()=>`<div class="field half drag">${marks(true)}${selDots(v)}</div>`;
 const form=open("Mexer na seleção",sel("f","Formação",FORMS[v.n].map(x=>[x,x]),v.f)+`<p class="mut" style="margin-bottom:8px">Arraste para ajustar o lugar. Para trocar um jogador, use a lista abaixo.</p><div id="selboard" style="margin-bottom:12px">${board()}</div><div class="f2" id="selslots">${names()}</div><button type="button" class="chip" id="selauto" style="margin-bottom:12px">↺ Voltar ao automático</button>`,
  async()=>{if(v.auto)await ref("selections",key).delete();else await ref("selections",key).set({f:v.f,ids:v.ids,xy:v.xy});render()});
 const redraw=()=>{$("#selboard").innerHTML=board();$("#selslots").innerHTML=names()};
 form.addEventListener("change",e=>{const n=e.target.name;if(!n)return;v.auto=false;
  if(n==="f"){v.f=e.target.value;v.xy={};v.ids=slots(v.f).map((_,i)=>v.ids[i]||"")}
  else{const i=+n.slice(1),id=e.target.value,old=v.ids.indexOf(id);if(id&&old>=0&&old!==i)v.ids[old]=v.ids[i];v.ids[i]=id}redraw()});
 form.addEventListener("click",e=>{if(e.target.closest(".pl"))e.preventDefault();if(e.target.id==="selauto"){v.ids=selAuto(v.f);v.xy={};v.auto=true;redraw()}});
 let drag=null;const el=form.querySelector("#selboard");
 el.addEventListener("pointerdown",e=>{const p=e.target.closest(".pl");if(!p)return;e.preventDefault();drag=p;p.setPointerCapture(e.pointerId)});
 el.addEventListener("pointermove",e=>{if(!drag)return;const r=el.firstElementChild.getBoundingClientRect();
  const x=Math.round(Math.min(92,Math.max(8,100-(e.clientX-r.left)/r.width*100))),y=Math.round(Math.min(100,Math.max(0,((e.clientY-r.top)/r.height*100-4)/.84)));
  const[l,t]=scr("h",x,y,true);drag.style.left=l+"%";drag.style.top=t+"%";v.xy[drag.dataset.i]={x,y};v.auto=false});
 el.addEventListener("pointerup",()=>drag=null);el.addEventListener("pointercancel",()=>drag=null)};

/* ================= MEGA ATUALIZAÇÃO: modos 1x1–4x4, Arena, níveis, salas de troféus ================= */
document.head.insertAdjacentHTML("beforeend",`<style>
nav a{font-size:10px}.lvl{color:#e2a100;letter-spacing:1px;white-space:nowrap}.lvl i{font-style:normal;opacity:.25}
.shelf{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.cup{background:var(--chip);border-radius:14px;padding:10px;text-align:center;min-width:0;overflow-wrap:anywhere}
.cup img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;display:block;margin-bottom:6px}.cup .ic{font-size:54px;line-height:1.4}.cup.off{opacity:.45;filter:grayscale(1)}
.fc{border-radius:18px;padding:16px;margin-bottom:10px;display:flex;gap:14px;align-items:center;color:#241a02;background:linear-gradient(135deg,#f7df8a,#c99a2e)}
.fc.prata{background:linear-gradient(135deg,#eef1f5,#a7b0bc)}.fc.bronze{background:linear-gradient(135deg,#eec19a,#a96b3c)}.fc .av{width:76px;height:76px;border:3px solid #fff}
.fc b.o{font-size:40px;line-height:1;display:block}.fc .g{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 8px;font-size:12px;margin-top:6px}
.vsn{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center}.vsn>div:last-child{text-align:right}
</style>`);

/* ---------- formatos pequenos ---------- */
Object.assign(FORMS,{1:["Livre"],2:["1"],3:["2","1-1"],4:["2-1","1-2","1-1-1","3"]});
function addSizes(value){const s=$("#sheet select[name=size]");if(!s)return;const first=s.querySelector('option[value="5"]');
 for(const n of[1,2,3,4])first.insertAdjacentHTML("beforebegin",`<option value="${n}">${n} contra ${n}</option>`);if(value)s.value=String(value)}
const compForm=F.comp;F.comp=id=>{compForm(id);addSizes(D.comps.get(id)?.size)};
const matchForm=F.match;F.match=id=>{matchForm(id);addSizes(D.matches.get(id)?.size)};
const coachForm=F.coach;F.coach=id=>{coachForm(id);$("#sheet select[name=formation]")?.querySelectorAll("option").forEach(o=>{if(!o.value.includes("-")&&!o.selected)o.remove()})};

/* ---------- dados extras (ficam na coleção "selections", sem mexer nas regras) ---------- */
const extra=type=>all("selections").filter(x=>x.type===type);
const duels=()=>extra("solo").sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
const pname_=id=>D.players.get(id)?.name||"Jogador removido";
const custom=(kind,id)=>extra("trophy").filter(x=>x.kind===kind&&x.ref===id).sort((a,b)=>String(b.y).localeCompare(String(a.y)));
const cupImg=compId=>D.selections.get("cup_"+compId)?.img||"";
const imgTag=id=>/^[\w-]+$/.test(id||"")&&window.imgUrl(id)?`<img src="${window.imgUrl(id)}" alt="Foto do troféu">`:"";
const cup=(name,sub,img,icon="🏆",off)=>`<div class="cup${off?" off":""}">${imgTag(img)||`<div class="ic">${icon}</div>`}<b>${esc(name)}</b><div class="mut">${esc(sub||"")}</div></div>`;
const shelf=items=>`<div class="shelf">${items.join("")}</div>`;
const statGrid=l=>`<div class="stats">${l.map(([n,v])=>`<div><b>${v}</b><span class="mut">${n}</span></div>`).join("")}</div>`;
const trophiesBase=trophies;
trophies=id=>{const t=trophiesBase(id);return{...t,old:[...t.old,...custom("team",id)]}};

/* ---------- nível do clube ---------- */
const clamp=v=>Math.min(5,Math.max(1,v));
function level(id){return allTime(()=>{const s=squad(id),f=[];
 if(s.length){const o=s.reduce((n,p)=>n+ovr(p),0)/s.length;f.push(["Força do elenco",clamp((o-40)/10)])}
 const r=teamStats(id);if(r.j)f.push(["Aproveitamento",clamp(1+aprov(r)*.045)]);
 const notas=s.map(p=>totals(p.id)).filter(t=>t.n);if(notas.length)f.push(["Notas dos jogadores",clamp(notas.reduce((n,t)=>n+t.avg,0)/notas.length-4)]);
 if(all("teams").some(t=>{const x=trophies(t.id);return x.won.length+x.old.length})){const x=trophies(id);f.push(["Títulos",clamp(1+x.won.reduce((n,y)=>n+(y.c.imp||3)*.6,0)+x.old.length*.5)])}
 const v=f.length?f.reduce((n,x)=>n+x[1],0)/f.length:1;return{v,f}})}
const lvl=v=>`<span class="lvl" aria-label="Nível ${v.toFixed(1)} de 5">${"★".repeat(Math.round(v))}<i>${"★".repeat(5-Math.round(v))}</i></span>`;

/* ---------- duelos: números ---------- */
const MODES={golgol:"Gol a gol",normal:"Jogo normal"};
let am="",af="",atab="jogos",rk="elo",riv=["",""],draw={on:new Set(),res:null};
const filtered=()=>duels().filter(m=>(!am||m.mode===am)&&(!af||m.size===+af)&&inSeason(m));
const selfDuels=list=>(list||filtered()).filter(m=>m.rep!=="team");
const sideOf=(m,id)=>m.a?.includes(id)?"a":m.b?.includes(id)?"b":"";
const res=(m,s)=>{const d=int(m.as_)-int(m.bs);return d===0?"E":(d>0)===(s==="a")?"V":"D"};
function duelTable(list){const T={};const get=id=>T[id]||(T[id]={id,j:0,V:0,E:0,D:0,gf:0,gs:0,g:0,a:0,sv:0,cs:0,sum:0,n:0,avg:0,elo:1000,cur:0,best:0,form:[],rival:{},partner:{}});
 for(const m of list){const sides={a:(m.a||[]).map(get),b:(m.b||[]).map(get)};if(!sides.a.length||!sides.b.length)continue;
  const mean=l=>l.reduce((n,x)=>n+x.elo,0)/l.length,ea=1/(1+10**((mean(sides.b)-mean(sides.a))/400)),ra=res(m,"a"),delta=Math.round(32*((ra==="V"?1:ra==="E"?.5:0)-ea));
  for(const s of["a","b"]){const r=res(m,s),gf=int(s==="a"?m.as_:m.bs),gs=int(s==="a"?m.bs:m.as_);
   for(const x of sides[s]){const st=m.stats?.[x.id]||{};x.j++;x[r]++;x.gf+=gf;x.gs+=gs;x.g+=int(st.g);x.a+=int(st.a);x.sv+=int(st.sv);if(!gs)x.cs++;if(num(st.r)){x.sum+=num(st.r);x.n++;x.avg=Math.round(x.sum/x.n*100)/100}
    x.cur=r==="V"?x.cur+1:0;x.best=Math.max(x.best,x.cur);x.form.push(r);x.elo+=s==="a"?delta:-delta;
    for(const o of sides[s==="a"?"b":"a"]){const k=x.rival[o.id]||(x.rival[o.id]={j:0,V:0,E:0,D:0});k.j++;k[r]++}
    for(const o of sides[s])if(o!==x){const k=x.partner[o.id]||(x.partner[o.id]={j:0,V:0,E:0,D:0});k.j++;k[r]++}}}}
 return T}
const formDots=f=>f.slice(-5).map(r=>`<span class="rt" style="min-width:18px;padding:0 3px;background:${r==="V"?"#14a83b":r==="E"?"#8a93a0":"#d23a2e"}">${r}</span>`).join(" ");
const duelRow=m=>{const side=l=>(l||[]).map(i=>esc(pname_(i))).join("<br>");return `<a class="match" href="#duelo-${esc(m.id)}" style="display:block"><div class="mut">${br(m.date)} · ${MODES[m.mode]||""} · ${m.size}x${m.size}${m.rep==="team"?" · pelos times":""}</div><div class="vsn"><div>${m.rep==="team"?`<b>${esc(tname(m.ta))}</b><br>`:""}${side(m.a)}</div><b class="big" style="font-size:22px">${int(m.as_)} – ${int(m.bs)}</b><div>${m.rep==="team"?`<b>${esc(tname(m.tb))}</b><br>`:""}${side(m.b)}</div></div></a>`};
const newDuel=()=>canEdit()?'<button class="btn" data-edit="duelo" style="width:100%;margin-bottom:10px">⚔️ + Novo duelo (gol a gol ou jogo)</button>':"";

V.arena=()=>{const head=newDuel()+chips([["jogos","Duelos"],["rank","Ranking"],["rival","Rivalidade"],["sorteio","🎲 Sorteio"]],atab,"at");
 if(atab==="sorteio")return head+drawHtml();
 const filters=seasonSel()+chips([["_","Todos os modos"],...Object.entries(MODES)],am||"_","am")+chips([["_","Todos"],...[1,2,3,4].map(n=>[String(n),n+"x"+n])],af||"_","af");
 if(atab==="jogos"){const l=filtered().reverse();return head+filters+(l.length?`<div class="card">${l.slice(0,60).map(duelRow).join("")}</div>`:empty("Nenhum duelo ainda."+(canEdit()?" Toque em + Novo duelo.":"")))}
 if(atab==="rank"){const T=Object.values(duelTable(selfDuels())).filter(x=>D.players.has(x.id));
  const K={elo:["Pontos Arena",x=>x.elo],V:["Vitórias",x=>x.V],g:["Gols",x=>x.g],ap:["Aproveit.",x=>aprov(x)],best:["Sequência",x=>x.best],sv:["Defesas",x=>x.sv],avg:["Nota",x=>x.avg]};
  const l=T.sort((a,b)=>K[rk][1](b)-K[rk][1](a)||b.V-a.V);
  return head+filters+chips(Object.entries(K).map(([k,v])=>[k,v[0]]),rk,"rk")+(l.length?`<div class="card">${l.map((x,i)=>`<a class="match" href="#duelista-${esc(x.id)}"><b style="width:26px">${["🥇","🥈","🥉"][i]||i+1}</b>${pav(D.players.get(x.id))}<div class="grow"><b>${esc(pname_(x.id))}</b><div class="mut">${x.j}J · ${x.V}V ${x.E}E ${x.D}D</div></div><b style="font-size:20px">${K[rk][1](x)}${rk==="ap"?"%":""}</b></a>`).join("")}</div><div class="card mut">Só entram duelos em que o jogador representou ele mesmo. Pontos Arena começam em 1000; vencer alguém mais forte vale mais.</div>`:empty("Ainda não há duelos individuais."))}
 const ps=all("players").sort((a,b)=>a.name.localeCompare(b.name));
 const pickP=i=>`<label>Jogador ${i+1}<select data-riv="${i}"><option value="">Escolha…</option>${ps.map(p=>`<option value="${esc(p.id)}"${p.id===riv[i]?" selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`;
 let body="";const[x,y]=riv;if(x&&y&&x!==y){const l=selfDuels().filter(m=>{const a=sideOf(m,x),b=sideOf(m,y);return a&&b&&a!==b});let v=0,e=0,d=0;for(const m of l){const r=res(m,sideOf(m,x));r==="V"?v++:r==="E"?e++:d++}
  body=`<div class="card">${statGrid([[esc(pname_(x)),v],["Empates",e],[esc(pname_(y)),d]])}</div>`+(l.length?`<div class="card">${l.reverse().map(duelRow).join("")}</div>`:empty("Eles ainda não se enfrentaram."))}
 return head+filters+`<div class="card f2">${pickP(0)}${pickP(1)}</div>${body}`};

/* ---------- sorteio de times equilibrados ---------- */
function drawHtml(){const ps=all("players").sort((a,b)=>a.name.localeCompare(b.name));
 const side=(t,l)=>`<div class="card"><h3>${t} <span class="mut">força ${l.length?Math.round(l.reduce((n,p)=>n+ovr(p),0)/l.length):0}</span></h3>${l.map(p=>prow(p,`<b>${ovr(p)}</b>`)).join("")}</div>`;
 return `<div class="card"><h3>Quem vai jogar hoje?</h3><p class="mut" style="margin-bottom:8px">Marque o pessoal e o app divide em dois times equilibrados.</p><div class="f2">${ps.map(p=>`<label><input type="checkbox" data-dp="${esc(p.id)}" style="display:inline;width:auto" ${draw.on.has(p.id)?"checked":""}> ${esc(p.name)}</label>`).join("")}</div><button class="btn" data-dodraw style="width:100%">🎲 Sortear (${draw.on.size})</button></div>`+(draw.res?side("🟢 Time A",draw.res[0])+side("🔵 Time B",draw.res[1]):"")}
function doDraw(){const l=[...draw.on].map(i=>D.players.get(i)).filter(Boolean);if(l.length<2)return toast("Marque pelo menos 2 jogadores.");
 const A=[],B=[],power=t=>t.reduce((n,p)=>n+ovr(p),0),gk=shuffle(l.filter(p=>p.pos==="GOL")),rest=l.filter(p=>p.pos!=="GOL").map(p=>({p,k:ovr(p)+Math.random()*10})).sort((a,b)=>b.k-a.k).map(x=>x.p);
 for(const p of[...gk,...rest]){const half=Math.ceil(l.length/2);const t=B.length>=half?A:A.length>=half?B:A.length!==B.length&&power(A)===power(B)?(A.length<B.length?A:B):power(A)<=power(B)?A:B;t.push(p)}
 draw.res=[A,B];render()}

/* ---------- tela de um duelo e formulário ---------- */
V.duelo=id=>{const m=D.selections.get(id);if(!m||m.type!=="solo")return empty("Duelo não encontrado.");
 const list=l=>(l||[]).map(i=>{const p=D.players.get(i),s=m.stats?.[i]||{};return p?prow(p,num(s.r)?rt(num(s.r)):"",[["⚽",s.g],["👟",s.a],["🧤",s.sv]].filter(x=>int(x[1])).map(x=>x[0]+" "+int(x[1])).join("  ")||POS[p.pos]):""}).join("");
 return editBar("duelo",id)+`<div class="card">${duelRow(m)}${m.venue?`<div class="mut">📍 ${esc(m.venue)}</div>`:""}</div><div class="card"><h3>${m.rep==="team"?esc(tname(m.ta)):"Lado A"}</h3>${list(m.a)}</div><div class="card"><h3>${m.rep==="team"?esc(tname(m.tb)):"Lado B"}</h3>${list(m.b)}</div>`+(m.notes?`<div class="card">${esc(m.notes)}</div>`:"")};
F.duelo=id=>{const m=D.selections.get(id)||{mode:"golgol",size:1,rep:"self",date:today(),a:[],b:[],stats:{}};
 if(all("players").length<2)return toast("Cadastre pelo menos 2 jogadores.");
 const s={rep:m.rep,size:m.size,ta:m.ta||all("teams")[0]?.id||"",tb:m.tb||all("teams")[1]?.id||"",ids:{a:[...(m.a||[])],b:[...(m.b||[])]},st:clean(m.stats||{})};
 const opts=t=>all("players").sort((a,b)=>(t?inClub(b,t)-inClub(a,t):0)||a.name.localeCompare(b.name)).map(p=>[p.id,p.name+(t&&!inClub(p,t)?" (convidado)":"")]);
 const side=k=>{const t=s.rep==="team"?s["t"+k]:"";return `<div class="card"><h3>${k==="a"?"🟢 Lado A":"🔵 Lado B"}</h3>${s.rep==="team"?sel("t"+k,"Time que ele(s) representa(m)",teamOpts(),t):""}${Array.from({length:s.size},(_,i)=>{const pid=s.ids[k][i]||"",st=s.st[pid]||{};return `<div data-slot="${k}${i}">${sel("p_"+k+i,"Jogador "+(i+1),[["","Escolha…"],...opts(t)],pid)}<div class="f2">${[["r","Nota (0–10)"],["g","Gols"],["a","Assist."],["sv","Defesas"]].map(([f,l])=>`<label>${l}<input data-s="${f}" inputmode="decimal" value="${esc(st[f]||"")}"></label>`).join("")}</div></div>`}).join("")}</div>`};
 const sides=()=>side("a")+side("b");
 const form=open(id?"Editar duelo":"Novo duelo",`<div class="f2">${sel("mode","Modo",Object.entries(MODES),m.mode)}${sel("size","Formato",[1,2,3,4].map(n=>[String(n),n+"x"+n]),String(m.size))}</div>`+sel("rep","Os jogadores representam",[["self","Eles mesmos (ranking individual)"],["team","Os times"]],m.rep)+`<div class="f2">${inp("date","📅 Data",m.date,'type="date" required')}${inp("venue","Local",m.venue)}</div><div id="dsides">${sides()}</div><div class="f2">${inp("as_","Placar A",m.as_??"",'inputmode="numeric" placeholder="soma dos gols"')}${inp("bs","Placar B",m.bs??"",'inputmode="numeric" placeholder="soma dos gols"')}</div>`+inp("notes","Resumo",m.notes),
 async f=>{read();const a=s.ids.a.slice(0,s.size),b=s.ids.b.slice(0,s.size),ids=[...a,...b];
  if(a.filter(Boolean).length!==s.size||b.filter(Boolean).length!==s.size){toast("Escolha todos os jogadores.");return false}
  if(new Set(ids).size!==ids.length){toast("Um jogador foi escolhido duas vezes.");return false}
  if(s.rep==="team"&&s.ta===s.tb){toast("Escolha dois times diferentes.");return false}
  const stats={};for(const p of ids){const x=s.st[p]||{};if(num(x.r)>10||num(x.r)<0){toast("A nota vai de 0 a 10.");return false}stats[p]={r:num(x.r),g:int(x.g),a:int(x.a),sv:int(x.sv)}}
  const score=(k,l)=>String(f.get(k)).trim()===""?l.reduce((n,p)=>n+stats[p].g,0):int(f.get(k));const as_=score("as_",a),bs=score("bs",b);
  if(s.size===1){if(!stats[a[0]].g)stats[a[0]].g=as_;if(!stats[b[0]].g)stats[b[0]].g=bs}
  await ref("selections",id||"x_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)).set({type:"solo",name:"duelo",mode:f.get("mode"),size:s.size,rep:s.rep,ta:s.rep==="team"?s.ta:"",tb:s.rep==="team"?s.tb:"",date:f.get("date"),venue:String(f.get("venue")).trim(),notes:String(f.get("notes")).trim(),a,b,as_,bs,stats});
  am="";af="";atab="jogos";if(!id)location.hash="arena";render()});
 function read(){form.querySelectorAll("[data-slot]").forEach(d=>{const k=d.dataset.slot[0],i=+d.dataset.slot.slice(1),p=d.querySelector("select").value;s.ids[k][i]=p;if(p)s.st[p]=Object.fromEntries([...d.querySelectorAll("[data-s]")].map(x=>[x.dataset.s,x.value]))})}
 form.addEventListener("change",e=>{const n=e.target.name||"";if(!["size","rep","ta","tb"].includes(n)&&!n.startsWith("p_"))return;read();if(n==="size")s.size=+e.target.value;else if(n==="rep")s.rep=e.target.value;else if(n==="ta"||n==="tb")s[n]=e.target.value;$("#dsides").innerHTML=sides()})};

/* ---------- página do duelista ---------- */
V.duelista=id=>{const p=D.players.get(id);if(!p)return empty("Jogador não encontrado.");
 const l=allTime(()=>duels().filter(m=>m.rep!=="team"&&sideOf(m,id))),x=duelTable(allTime(()=>duels().filter(m=>m.rep!=="team")))[id];
 const back=`<a class="chip" href="#jogador-${esc(id)}" style="display:inline-block;margin-bottom:10px">‹ ${esc(p.name)}</a>`;
 if(!x)return back+empty("Ainda não disputou duelos representando ele mesmo.");
 const top=(obj,f)=>Object.entries(obj).filter(([i,v])=>D.players.has(i)&&f(v)>0).sort((a,b)=>f(b[1])-f(a[1]))[0];
 const person=(title,e,txt)=>e?`<div class="card"><h3>${title}</h3>${prow(D.players.get(e[0]),`<b>${txt(e[1])}</b>`)}</div>`:"";
 const by=[["golgol","Gol a gol"],["normal","Jogo normal"]].map(([k,n])=>{const t=duelTable(l.filter(m=>m.mode===k))[id];return t?`<div class="row"><b class="grow">${n}</b><span class="mut">${t.j}J · ${t.V}V ${t.E}E ${t.D}D · ${aprov(t)}%</span></div>`:""}).join("")+[1,2,3,4].map(n=>{const t=duelTable(l.filter(m=>m.size===n))[id];return t?`<div class="row"><b class="grow">${n}x${n}</b><span class="mut">${t.j}J · ${t.V}V ${t.E}E ${t.D}D · ${aprov(t)}%</span></div>`:""}).join("");
 return back+`<div class="card row">${pav(p)}<div class="grow"><h3 style="margin:0">${esc(p.name)}</h3><div class="mut">Representando ele mesmo</div></div>${formDots(x.form)}</div><div class="card">${statGrid([["Pontos Arena",x.elo],["Duelos",x.j],["Vitórias",x.V],["Empates",x.E],["Derrotas",x.D],["Aproveit.",aprov(x)+"%"],["Gols",x.g],["Gols por duelo",(x.g/x.j).toFixed(1)],["Saldo",x.gf-x.gs],["Defesas",x.sv],["Sem levar gol",x.cs],["Maior sequência",x.best]])}</div><div class="card"><h3>Por modo</h3>${by}</div>`+
 person("😤 Freguês",top(x.rival,v=>v.V),v=>v.V+" vitórias")+person("😰 Carrasco",top(x.rival,v=>v.D),v=>v.D+" derrotas")+person("🤝 Melhor parceiro",top(x.partner,v=>v.V),v=>v.V+" vitórias juntos")+`<div class="card"><h3>Duelos</h3>${[...l].reverse().slice(0,30).map(duelRow).join("")}</div>`};

/* ---------- troféus: fotos, conquistas e prêmios ---------- */
function awards(id){return allTime(()=>{const titles=[],prizes=[];
 for(const c of all("comps")){const champ=podium(c).first,ms=compMatches(c.name).filter(m=>m.status==="encerrado");
  if(champ&&ms.some(m=>m.stats?.[id]?.t===champ))titles.push({c,champ});
  if(!champ||!ms.length)continue;
  const rows=all("players").map(p=>({id:p.id,t:totals(p.id,ms.filter(m=>m.stats?.[p.id]))}));
  for(const[label,icon,f,min]of[["Artilheiro","👟",x=>x.t.g,0],["Rei das assistências","🎯",x=>x.t.a,0],["Craque","🌟",x=>x.t.avg,2]]){const el=rows.filter(x=>x.t.j>=min&&f(x)>0),best=Math.max(0,...el.map(f));if(el.some(x=>x.id===id&&f(x)===best))prizes.push({c,label,icon,v:best})}}
 return{titles,prizes}})}
function badges(id){return allTime(()=>{const h=history(id),t=totals(id),d=duelTable(duels().filter(m=>m.rep!=="team"))[id]||{j:0,V:0,best:0};
 const most=Math.max(0,...h.map(m=>int(m.stats[id].g)),...duels().filter(m=>m.mode!=="golgol").map(m=>int(m.stats?.[id]?.g))),top=Math.max(0,...h.map(m=>num(m.stats[id].r)));
 return[["⚽","Primeiro gol",t.g,1],["🎩","Hat-trick",most,3],["💣","10 gols",t.g,10],["🚀","50 gols",t.g,50],["🎯","10 assistências",t.a,10],["🌟","5x craque do jogo",t.motm,5],["💯","Nota 9 num jogo",top,9],["👕","10 jogos",t.j,10],["🎖️","50 jogos",t.j,50],["🧱","5 jogos sem sofrer gol",t.cs,5],["⚔️","Primeira vitória na Arena",d.V,1],["🔥","5 duelos vencidos seguidos",d.best,5],["👑","20 vitórias na Arena",d.V,20]].map(([i,n,v,m])=>({i,n,v:Math.min(v,m),m,ok:v>=m}))})}
const addCup=(kind,id)=>canEdit()?`<button class="btn" data-edit="trofeu" data-id="${kind}:${esc(id)}" style="width:100%;margin-bottom:10px">📷 + Adicionar troféu com foto</button>`:"";
let cupItem=(x,kind,ref_)=>canEdit()?`<a href="#" data-cupedit="${kind}:${esc(ref_)}:${esc(x.id)}">${cup(x.n,[x.y,"toque para editar"].filter(Boolean).join(" · "),x.img)}</a>`:cup(x.n,x.y,x.img);
trophyHtml=id=>{const t=trophies(id);
 const items=[...t.won.map(x=>openComp(x.c.name,cup(x.c.name,"Campeão "+(x.c.year||""),cupImg(x.c.id)),"")),...t.old.map(x=>typeof x==="string"?cup(x,"",""):cupItem(x,"team",id))];
 return addCup("team",id)+`<div class="card"><h3>🏆 Sala de troféus (${items.length})</h3>${items.length?shelf(items):'<span class="mut">A estante ainda está esperando o primeiro título.</span>'}</div>`+(t.vice.length?`<div class="card"><h3>🥈 Vice-campeonatos</h3>${shelf(t.vice.map(x=>openComp(x.c.name,cup(x.c.name,x.c.year,"","🥈"),"")))}</div>`:"")};
V.sala=id=>{const p=D.players.get(id);if(!p)return empty("Jogador não encontrado.");const a=awards(id),b=badges(id),mine=custom("player",id);
 const items=[...a.titles.map(x=>cup(x.c.name,tname(x.champ)+" · "+(x.c.year||""),cupImg(x.c.id))),...a.prizes.map(x=>cup(x.label,x.c.name+" · "+x.v,"",x.icon)),...mine.map(x=>cupItem(x,"player",id))];
 return `<a class="chip" href="#jogador-${esc(id)}" style="display:inline-block;margin-bottom:10px">‹ ${esc(p.name)}</a>`+addCup("player",id)+`<div class="card"><h3>🏆 Sala de troféus de ${esc(p.name)} (${items.length})</h3>${items.length?shelf(items):'<span class="mut">Nenhum troféu ainda.</span>'}</div><div class="card"><h3>🏅 Conquistas (${b.filter(x=>x.ok).length}/${b.length})</h3>${shelf(b.map(x=>cup(x.n,x.ok?"Conquistada":x.v+" de "+x.m,"",x.i,!x.ok)))}</div>`};
F.trofeu=(key,editId)=>{const[kind,rid]=key.split(":"),t=D.selections.get(editId)||{};
 const form=open(editId?"Editar troféu":"Novo troféu",inp("n","Nome do troféu",t.n,"required")+inp("y","Ano",t.y||today().slice(0,4),'inputmode="numeric"')+fileInp("Foto do troféu")+(editId?'<button type="button" class="btn del" id="delcup" style="width:100%;margin-bottom:10px">Excluir troféu</button>':""),
 async f=>{const img=await upload(f.get("file"),t.img);await ref("selections",editId||"tr_"+Date.now().toString(36)).set({type:"trophy",name:"trofeu",kind,ref:rid,n:String(f.get("n")).trim(),y:String(f.get("y")).trim(),img:img||""});render()});
 form.querySelector("#delcup")?.addEventListener("click",()=>ask("Excluir este troféu?",async()=>{try{await ref("selections",editId).delete();$("#sheet").hidden=true;render()}catch(e){toast(why(e))}}))};
F.cupfoto=id=>{const c=D.comps.get(id);open("Foto do troféu",`<div class="card">${cup(c.name,c.year,cupImg(id))}</div>`+fileInp("Escolha a foto"),
 async f=>{const img=await upload(f.get("file"),cupImg(id));if(!img){toast("Escolha uma foto.");return false}await ref("selections","cup_"+id).set({type:"cup",name:"taca",img});render()})};
const removeBase=remove;
remove=(k,id)=>k!=="duelo"?removeBase(k,id):ask("Excluir este duelo? Não dá para desfazer.",async()=>{try{await ref("selections",id).delete();location.hash="arena"}catch(e){toast(why(e))}});

/* ---------- recordes ---------- */
function streaks(id,ms){let w=0,u=0,bw=0,bu=0;for(const m of ms){if(m.status!=="encerrado"||(m.home!==id&&m.away!==id))continue;const d=(int(m.hs)-int(m.as))*(m.home===id?1:-1);w=d>0?w+1:0;u=d>=0?u+1:0;bw=Math.max(bw,w);bu=Math.max(bu,u)}return{w,u,bw,bu}}
V.recordes=()=>{const ms=played().filter(m=>m.status==="encerrado");
 const match=(title,f)=>{const m=[...ms].sort((a,b)=>f(b)-f(a))[0];return m&&f(m)>0?`<div class="card"><h3>${title}</h3>${mrow(m)}</div>`:""};
 const one=(title,f,unit)=>{let best=null;for(const m of ms)for(const[pid,s]of Object.entries(m.stats||{}))if(D.players.has(pid)&&f(s)>0&&(!best||f(s)>best.v))best={v:f(s),p:D.players.get(pid),m};return best?`<div class="card"><h3>${title}</h3>${prow(best.p,`<b>${best.v}${unit}</b>`,br(best.m.date)+" · "+tname(best.m.home)+" × "+tname(best.m.away))}</div>`:""};
 const team=(title,k)=>{const b=all("teams").map(t=>({t,v:streaks(t.id,ms)[k]})).sort((a,b)=>b.v-a.v)[0];return b?.v?`<div class="card"><h3>${title}</h3><a class="match" href="#time-${esc(b.t.id)}">${av(b.t,true)}<b class="grow">${esc(b.t.name)}</b><b>${b.v} jogos</b></a></div>`:""};
 const goals=ms.reduce((n,m)=>n+int(m.hs)+int(m.as),0);
 return seasonSel()+`<div class="card">${statGrid([["Jogos",ms.length],["Gols",goals],["Média de gols",ms.length?(goals/ms.length).toFixed(1):0],["Times",D.teams.size],["Jogadores",D.players.size],["Duelos",duels().filter(inSeason).length]])}</div>`+match("💥 Maior goleada",m=>Math.abs(int(m.hs)-int(m.as)))+match("🎆 Jogo com mais gols",m=>int(m.hs)+int(m.as))+one("⚽ Mais gols num jogo",s=>int(s.g)," gols")+one("👟 Mais assistências num jogo",s=>int(s.a),"")+one("💯 Maior nota",s=>num(s.r),"")+team("🔥 Mais vitórias seguidas","bw")+team("🛡️ Maior invencibilidade","bu")};

/* ---------- encaixe nas telas que já existiam ---------- */
const timeV3=V.time;
V.time=id=>{const html=timeV3(id),t=D.teams.get(id);if(!t)return html;const n=level(id);
 const card=`<div class="card"><div class="row"><div class="grow"><small class="mut">NÍVEL DO CLUBE</small><div style="font-size:26px">${lvl(n.v)}</div></div><b class="big">${n.v.toFixed(1).replace(".",",")}</b></div><details><summary class="mut">Como é calculado</summary>${n.f.map(([l,v])=>`<div class="row"><span class="grow mut">${l}</span>${lvl(v)}</div>`).join("")}</details></div>`;
 let more="";if(tab==="elenco"||tab==="jogos"){const ms=matches().filter(inSeason),r=teamStats(id),s=streaks(id,ms),home=teamStats(id,ms.filter(m=>m.home===id)),away=teamStats(id,ms.filter(m=>m.away===id)),mine=duels().filter(m=>m.rep==="team"&&(m.ta===id||m.tb===id)&&inSeason(m));
  more=(r.j?`<div class="card"><h3>📈 Mais números</h3>${statGrid([["Gols por jogo",(r.gp/r.j).toFixed(1)],["Sofridos por jogo",(r.gc/r.j).toFixed(1)],["Sem sofrer gol",r.cs],["Vitórias seguidas",s.w],["Invicto há",s.u],["Melhor invencib.",s.bu],["Aprov. mandante",aprov(home)+"%"],["Aprov. visitante",aprov(away)+"%"],["Média de idade",(a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):"—")(squad(id).map(p=>parseInt(age(p))).filter(Boolean))]])}</div>`:"")+(mine.length?`<div class="card"><h3>⚔️ Desafios do clube</h3>${mine.reverse().slice(0,10).map(duelRow).join("")}</div>`:"")}
 const i=html.indexOf('<div class="tabs">');return html.slice(0,i)+card+html.slice(i)+more};
const playerV3=V.jogador;
V.jogador=id=>{const html=playerV3(id),p=D.players.get(id);if(!p)return html;const o=ovr(p),A=ATR(p.pos),T=totals(id);
 const fc=`<div class="fc ${o>=75?"":o>=60?"prata":"bronze"}"><div style="text-align:center"><b class="o">${o}</b><b>${p.pos}</b></div>${pav(p)}<div class="grow"><b style="font-size:18px">${esc(p.name)}</b><div class="g">${A.map((n,i)=>`<span><b>${int(p.atr?.[i])}</b> ${n.slice(0,3).toUpperCase()}</span>`).join("")}</div></div></div>`;
 const links=`<div class="f2" style="margin-bottom:10px"><a class="btn sec" href="#sala-${esc(id)}" style="text-align:center">🏆 Sala de troféus</a><a class="btn sec" href="#duelista-${esc(id)}" style="text-align:center">⚔️ Duelos</a></div>`;
 const h=history(id),recent=h.slice(-5).map(m=>num(m.stats[id].r)).filter(Boolean),avg=recent.length?recent.reduce((a,b)=>a+b,0)/recent.length:0;
 const more=T.j&&h.length?`<div class="card"><h3>📈 Mais números pelo time</h3>${statGrid([["Aproveit.",Math.round(T.w/h.length*100)+"%"],["G+A por jogo",((T.g+T.a)/T.j).toFixed(2)],["Fase (5 jogos)",avg?avg.toFixed(1):"–"],["Melhor nota",Math.max(0,...h.map(m=>num(m.stats[id].r)))||"–"],["Jogos com gol",h.filter(m=>int(m.stats[id].g)).length],["Entrou do banco",h.filter(m=>m.stats[id].sub).length]])}</div>`:"";
 const i=html.indexOf('<div class="tabs">'),at=i<0?0:i;return fc+links+html.slice(0,at)+html.slice(at)+more};
V.times=()=>{const ts=all("teams").map(t=>({t,n:level(t.id).v})).sort((a,b)=>b.n-a.n||a.t.name.localeCompare(b.t.name));
 return (ts.length?`<div class="card">${ts.map(({t,n})=>`<a class="match" href="#time-${esc(t.id)}">${av(t,true)}<div class="grow"><b>${esc(t.name)}</b><div>${lvl(n)} <span class="mut">${n.toFixed(1).replace(".",",")}</span></div><div class="mut">${squad(t.id).length} jogadores · ${money(squadValue(t.id))}</div></div><span class="mut">🏆 ${allTime(()=>{const x=trophies(t.id);return x.won.length+x.old.length})}</span></a>`).join("")}</div>`:empty("Nenhum time cadastrado ainda."))+[["recordes","📜 Recordes"],["vs","🆚 Comparar times"],["comparar","⚖️ Comparar jogadores"],["tecnicos","📋 Técnicos"],["transfer","🔁 Transferências"]].map(([h,l])=>`<a class="btn sec" href="#${h}" style="display:block;text-align:center;margin-bottom:8px">${l}</a>`).join("")};
const rankV3=V.ranking;
V.ranking=()=>`<div class="f2" style="margin-bottom:10px"><a class="btn sec" href="#arena" data-goarena style="text-align:center">⚔️ Ranking individual</a><a class="btn sec" href="#recordes" style="text-align:center">📜 Recordes</a></div>`+rankV3();
const ligaV3=V.liga;
V.liga=id=>{let html=ligaV3(id);
 if(id==="ver"){const c=compDoc(comp);if(!c)return html;const img=imgTag(cupImg(c.id));if(!img&&!canEdit())return html;
  const card=`<div class="card" style="text-align:center">${img?`<div style="max-width:220px;margin:auto">${img.replace('<img ','<img style="width:100%;border-radius:12px" ')}</div>`:'<div style="font-size:60px">🏆</div>'}<b>Taça: ${esc(c.name)}</b>${canEdit()?`<button class="btn" data-edit="cupfoto" data-id="${esc(c.id)}" style="width:100%;margin-top:10px">📷 ${img?"Trocar":"Colocar"} foto da taça</button>`:""}</div>`;
  const i=html.indexOf("</a>")+4;return html.slice(0,i)+card+html.slice(i)}
 /* na lista, a foto da taça substitui o ícone */
 for(const c of all("comps")){const img=imgTag(cupImg(c.id));if(!img)continue;const at=html.indexOf(`data-comp-open="${esc(c.name)}"`);if(at<0)continue;const i=html.indexOf('<div class="big">🏆</div>',at);if(i<0)continue;
  html=html.slice(0,i)+img.replace('<img ','<img style="width:56px;height:56px;object-fit:contain;border-radius:8px" ')+html.slice(i+'<div class="big">🏆</div>'.length)}
 return html};
const panelBase=V.painel;
V.painel=()=>(owner?newDuel():"")+panelBase();

document.addEventListener("click",e=>{const c=e.target.closest("[data-cupedit]");if(c){e.preventDefault();if(canEdit()){const[k,r,i]=c.dataset.cupedit.split(":");F.trofeu(k+":"+r,i)}return}
 if(e.target.closest("[data-goarena]"))atab="rank";
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.at)atab=d.at;else if(d.am)am=d.am==="_"?"":d.am;else if(d.af)af=d.af==="_"?"":d.af;else if(d.rk)rk=d.rk;else if("dodraw"in d)return doDraw();else return;render()});
document.addEventListener("change",e=>{const d=e.target.dataset;if(d.riv!==undefined){riv[+d.riv]=e.target.value;render()}
 if(d.dp){e.target.checked?draw.on.add(d.dp):draw.on.delete(d.dp);draw.res=null;const b=$("[data-dodraw]");if(b)b.textContent=`🎲 Sortear (${draw.on.size})`}});
const renderV3=render;
render=function(){renderV3();const n=$("#nav"),r=route()[0];if(n&&!n.querySelector('[href="#arena"]'))n.querySelector('[href="#times"]')?.insertAdjacentHTML("beforebegin",`<a href="#arena" class="${["arena","duelo","duelista"].includes(r)?"on":""}"><span>⚔️</span>Arena</a>`)};
addEventListener("imagens",()=>render());

/* ================= organizar jogos, elenco pela data e nível dos títulos antigos ================= */
/* em que time o jogador estava numa data */
function teamOn(p,date){const jogo=matches().find(m=>m.date===date&&m.stats?.[p.id]);if(jogo)return jogo.stats[p.id].t;
 const next=(p.moves||[]).filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d)).find(x=>x.d>date);return next?next.from:p.teamId||""}
const rosterOn=(t,date)=>all("players").filter(p=>teamOn(p,date)===t||p.also?.includes(t)).sort((a,b)=>GRP(a.pos)-GRP(b.pos)||int(a.num)-int(b.num));
const noId=({id,...o})=>o;

/* formulário de jogo: ao escolher a data, ajusta situação, técnicos e elencos */
const matchFormV4=F.match;
F.match=id=>{matchFormV4(id);const form=$("#sheet form");if(!form||$("#sheet").hidden||!form.elements.date)return;
 const apply=status=>{const date=form.date.value;if(!date)return;
  if(status){if(date>today())form.status.value="agendado";else if(date<today()&&form.status.value==="agendado")form.status.value="encerrado"}
  form.ch.value=coachOf(form.home.value,date);form.ca.value=coachOf(form.away.value,date);
  form.querySelectorAll("select[data-extra]").forEach(s=>{const t=s.dataset.extra,card=s.closest(".card"),want=rosterOn(t,date).map(p=>p.id);
   card.querySelectorAll("details").forEach(d=>{if(!d.querySelector(".on").checked&&!want.includes(d.dataset.p)){const p=D.players.get(d.dataset.p);if(p&&![...s.options].some(o=>o.value===p.id))s.add(new Option(p.name,p.id));d.remove()}});
   for(const pid of want){if([...form.querySelectorAll("details")].some(d=>d.dataset.p===pid)||![...s.options].some(o=>o.value===pid))continue;
    s.value=pid;s.dispatchEvent(new Event("change",{bubbles:true}));const d=[...card.querySelectorAll("details")].find(d=>d.dataset.p===pid);if(d){d.querySelector(".on").checked=false;d.open=false}}})};
 form.date.closest("label").parentElement.insertAdjacentHTML("afterend",'<p class="mut" style="margin-bottom:10px">📅 Ao escolher a data, o app ajusta a situação, os técnicos e quem estava em cada time.</p>');
 form.addEventListener("change",e=>{const n=e.target.name;if(n==="date"){apply(true);toast("Ajustei o jogo pela data ✔")}else if(n==="home"||n==="away")apply(false);
  if(n==="comp"&&form.comp.value==="Amistoso")form.fase.value=""});
 if(!id)apply(true)};

/* quem joga cada jogo */
F.quem=id=>{const m=D.matches.get(id);if(!m)return;const mins=compDoc(m.comp)?.mins||90;
 const box=(p,t)=>`<label style="display:block"><input type="checkbox" name="q" value="${esc(t)}|${esc(p.id)}" style="display:inline;width:auto" ${m.stats?.[p.id]?.t===t?"checked":""}> ${esc(p.name)} <span class="mut">${p.pos}</span></label>`;
 const card=t=>{const here=rosterOn(t,m.date),extraP=Object.entries(m.stats||{}).filter(([i,s])=>s.t===t&&!here.some(p=>p.id===i)).map(([i])=>D.players.get(i)).filter(Boolean),main=[...here,...extraP],rest=all("players").filter(p=>!main.includes(p)).sort((a,b)=>a.name.localeCompare(b.name));
  return `<div class="card" data-team="${esc(t)}"><h3>${esc(tname(t))}</h3><button type="button" class="chip" data-allteam style="margin-bottom:8px">Marcar o elenco todo</button><div class="main">${main.map(p=>box(p,t)).join("")||'<p class="mut">Ninguém neste time nessa data.</p>'}</div><details><summary class="mut">Outros jogadores (convidados)</summary>${rest.map(p=>box(p,t)).join("")}</details></div>`};
 const form=open(`Quem joga · ${br(m.date)}`,(m.date<today()&&m.status==="agendado"?'<div class="card mut">Este jogo já passou. Ao salvar com jogadores, ele conta como encerrado, então confira o placar.</div>':"")+card(m.home)+card(m.away),
 async f=>{const stats={};for(const v of f.getAll("q")){const[t,p]=v.split("|");if(stats[p]){toast("Um jogador está marcado nos dois times.");return false}stats[p]=m.stats?.[p]?.t===t?m.stats[p]:{t,r:0,g:0,a:0,min:mins,yc:0,rc:0,sv:0,og:0,err:0,sub:false}}
  await ref("matches",id).set(noId(fix({...D.matches.get(id),stats})));render()});
 form.addEventListener("click",e=>{if("allteam"in e.target.dataset)e.target.closest("[data-team]").querySelectorAll(".main input").forEach(i=>i.checked=true)})};

/* organizar todos os jogos do campeonato de uma vez */
F.org=compId=>{const c=D.comps.get(compId),ms=compMatches(c.name);if(!ms.length)return toast("Este torneio ainda não tem jogos.");
 const teams=teamOpts(),phases=[["","Liga / grupos"],...[...PH,"3º lugar"].map(x=>[x,x])];
 const row=(m,i)=>`<div class="card" data-m="${esc(m.id)}"><h3>Jogo ${i+1}</h3><div class="f2">${sel("h"+i,"Mandante",teams,m.home)}${sel("a"+i,"Visitante",teams,m.away)}</div><div class="f2">${inp("d"+i,"Data",m.date,`type="date" data-date="${i}" required`)}${inp("t"+i,"Hora",m.time,'type="time"')}</div><div class="f2">${inp("s"+i,"Gols mandante",m.status==="agendado"?"":m.hs,'inputmode="numeric" placeholder="–"')}${inp("v"+i,"Gols visitante",m.status==="agendado"?"":m.as,'inputmode="numeric" placeholder="–"')}</div><div class="f2">${sel("f"+i,"Fase",phases,m.fase||"")}${inp("l"+i,"Local",m.venue)}</div></div>`;
 const form=open(`Jogos · ${esc(c.name)}`,`<p class="mut" style="margin-bottom:8px">Troque os times, datas e placares. Se trocar um time, os jogadores do time antigo saem daquele jogo.</p><label><input type="checkbox" name="push" style="display:inline;width:auto" checked> Ao mudar uma data, empurrar junto os jogos seguintes ainda agendados</label>${ms.map(row).join("")}`,
 async f=>{for(let i=0;i<ms.length;i++)if(f.get("h"+i)===f.get("a"+i)){toast(`Jogo ${i+1}: escolha dois times diferentes.`);return false}
  let n=0;for(let i=0;i<ms.length;i++){const old=D.matches.get(ms[i].id),o=noId({...old});const h=f.get("h"+i),a=f.get("a"+i),date=f.get("d"+i),hs=String(f.get("s"+i)).trim(),as_=String(f.get("v"+i)).trim();
   if(h===old.away&&a===old.home){o.ch=old.ca||"";o.ca=old.ch||"";o.ph=old.pa;o.pa=old.ph;o.sh=old.sa||{};o.sa=old.sh||{}}
   else{if(h!==old.home)delete o.ch;if(a!==old.away)delete o.ca}
   o.home=h;o.away=a;o.date=date;o.time=f.get("t"+i);o.fase=f.get("f"+i);o.venue=f.get("l"+i);o.stats=Object.fromEntries(Object.entries(old.stats||{}).filter(([,s])=>s.t===h||s.t===a));
   if(date>today()){o.status="agendado";o.hs=0;o.as=0}else if(hs!==""||as_!==""){o.hs=int(hs);o.as=int(as_);if(o.status==="agendado")o.status="encerrado"}else if(old.status!=="agendado"){o.status="agendado";o.hs=0;o.as=0}
   const clean_=clean(o);if(JSON.stringify(clean_)!==JSON.stringify(clean(noId(old)))){await ref("matches",ms[i].id).set({...clean_,meu:true});n++}}
  if(n)await organiza(c);toast(n+" jogo(s) atualizado(s)");render()});
 form.addEventListener("change",e=>{const i=e.target.dataset.date;if(i===undefined)return;const before=e.target.dataset.prev||ms[+i].date,now=e.target.value;e.target.dataset.prev=now;if(!form.push.checked||!now)return;
  const delta=Math.round((new Date(now)-new Date(before))/864e5);form.querySelectorAll("[data-date]").forEach(x=>{const k=+x.dataset.date;if(k>+i&&ms[k].status==="agendado"){const v=addDay(x.value,delta);x.value=v;x.dataset.prev=v}})})};

/* botões na tela do torneio */
const ligaV4=V.liga;
V.liga=id=>{const c=id==="ver"&&canEdit()&&compDoc(comp);if(!c)return ligaV4(id);
 const base=mrow,tools=m=>`<div class="row" style="padding-bottom:8px"><button class="chip" data-edit="quem" data-id="${esc(m.id)}">👥 Quem joga</button><button class="chip" data-edit="match" data-id="${esc(m.id)}">✏️ Notas e gols</button></div>`;
 mrow=m=>base(m)+tools(m);let html;try{html=ligaV4(id)}finally{mrow=base}
 const ko=compMatches(c.name).filter(m=>m.fase);
 if(compMatches(c.name).length)html=html.replace("Criar jogo manualmente</button>",`Criar jogo manualmente</button><button class="btn" data-edit="org" data-id="${esc(c.id)}" style="width:100%;margin-bottom:10px">🗓️ Organizar todos os jogos</button>`);
 return html+(ko.length?`<div class="card"><h3>Jogos do mata-mata</h3>${ko.map(m=>`<div class="mut">${esc(m.fase)}</div>${base(m)}${tools(m)}`).join("")}</div>`:"")};

/* ---------- nível dos títulos de antes do app ---------- */
const lvOpts=[1,2,3,4,5].map(n=>[String(n),"★".repeat(n)+"☆".repeat(5-n)]);
const oldInfo=(team,name)=>D.selections.get("lv_"+team)?.map?.[name]||{};
const withStars=(html,n)=>html.replace(/<\/div>$/,`<div>${stars(n)}</div></div>`);
cupItem=(x,kind,rid)=>{const card=withStars(cup(x.n,[x.y,canEdit()&&"toque para editar"].filter(Boolean).join(" · "),x.img),x.lv);return canEdit()?`<a href="#" data-cupedit="${kind}:${esc(rid)}:${esc(x.id)}">${card}</a>`:card};
const oldCup=(team,name)=>{const i=oldInfo(team,name),card=withStars(cup(name,canEdit()?"toque para dar nível e foto":"",i.img),i.lv);return canEdit()?`<a href="#" data-oldcup="${esc(name)}" data-team-id="${esc(team)}">${card}</a>`:card};
F.oldcup=(team,name)=>{const i=oldInfo(team,name);open(esc(name),sel("lv","Nível do campeonato",lvOpts,String(i.lv||3))+fileInp("Foto da taça"),
 async f=>{const img=await upload(f.get("file"),i.img),map={...(D.selections.get("lv_"+team)?.map||{}),[name]:{lv:int(f.get("lv")),img:img||""}};await ref("selections","lv_"+team).set({type:"oldlv",name:"nivel",map});render()})};
F.trofeu=(key,editId)=>{const[kind,rid]=key.split(":"),t=D.selections.get(editId)||{};
 const form=open(editId?"Editar troféu":"Troféu de antes do app",inp("n","Nome do campeonato",t.n,"required")+inp("y","Ano",t.y||today().slice(0,4),'inputmode="numeric"')+sel("lv","Nível do campeonato",lvOpts,String(t.lv||3))+fileInp("Foto do troféu")+(editId?'<button type="button" class="btn del" id="delcup" style="width:100%;margin-bottom:10px">Excluir troféu</button>':""),
 async f=>{const img=await upload(f.get("file"),t.img);await ref("selections",editId||"tr_"+Date.now().toString(36)).set({type:"trophy",name:"trofeu",kind,ref:rid,n:String(f.get("n")).trim(),y:String(f.get("y")).trim(),lv:int(f.get("lv")),img:img||""});render()});
 form.querySelector("#delcup")?.addEventListener("click",()=>ask("Excluir este troféu?",async()=>{try{await ref("selections",editId).delete();$("#sheet").hidden=true;render()}catch(e){toast(why(e))}}))};
trophyHtml=id=>{const t=trophies(id);
 const items=[...t.won.map(x=>openComp(x.c.name,withStars(cup(x.c.name,"Campeão "+(x.c.year||""),cupImg(x.c.id)),x.c.imp),"")),...t.old.map(x=>typeof x==="string"?oldCup(id,x):cupItem(x,"team",id))];
 return addCup("team",id)+`<div class="card"><h3>🏆 Sala de troféus (${items.length})</h3>${items.length?shelf(items):'<span class="mut">A estante ainda está esperando o primeiro título.</span>'}</div>`+(t.vice.length?`<div class="card"><h3>🥈 Vice-campeonatos</h3>${shelf(t.vice.map(x=>openComp(x.c.name,cup(x.c.name,x.c.year,"","🥈"),"")))}</div>`:"")};
/* o nível dos títulos antigos pesa nas estrelas do clube */
level=id=>allTime(()=>{const s=squad(id),f=[];
 if(s.length)f.push(["Força do elenco",clamp((s.reduce((n,p)=>n+ovr(p),0)/s.length-40)/10)]);
 const r=teamStats(id);if(r.j)f.push(["Aproveitamento",clamp(1+aprov(r)*.045)]);
 const notas=s.map(p=>totals(p.id)).filter(t=>t.n);if(notas.length)f.push(["Notas dos jogadores",clamp(notas.reduce((n,t)=>n+t.avg,0)/notas.length-4)]);
 if(all("teams").some(t=>{const x=trophies(t.id);return x.won.length+x.old.length})){const x=trophies(id);f.push(["Títulos",clamp(1+x.won.reduce((n,y)=>n+(y.c.imp||3)*.35,0)+x.old.reduce((n,y)=>n+((typeof y==="string"?oldInfo(id,y).lv:y.lv)||3)*.35,0))])}
 return{v:f.length?f.reduce((n,x)=>n+x[1],0)/f.length:1,f}});
document.addEventListener("click",e=>{const a=e.target.closest("[data-oldcup]");if(!a)return;e.preventDefault();if(canEdit())F.oldcup(a.dataset.teamId,a.dataset.oldcup)});

/* ================= liga: o resultado lançado substitui o jogo agendado (sem repetidos) ================= */
/* jogo "do dono": criado na mão, com resultado, com escalação ou editado. O app nunca apaga nem muda esses */
const meu=(c,m)=>!m.id.startsWith(c.id+"_")||m.status!=="agendado"||!!m.meu||Object.keys(m.stats||{}).length>0;
function sobras(c,par){if(!c||c.format==="mata")return[];const legs=c.legs===2?2:1,G={},out=[];
 for(const m of compMatches(c.name))if(!m.fase){const k=[m.home,m.away].sort().join("|");(G[k]||(G[k]=[])).push(m)}
 for(const[k,l]of Object.entries(G)){if(par&&k!==par)continue;let n=l.length-legs;if(n<=0)continue;
  const done=l.filter(m=>m.status!=="agendado"),open_=l.filter(m=>!meu(c,m)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const same=open_.filter(m=>done.some(d=>d.home===m.home)),rest=open_.filter(m=>!same.includes(m)).reverse();
  out.push(...[...same,...rest].slice(0,n))}
 return out}
async function apaga(l){for(const m of l)await ref("matches",m.id).delete()}
const primeira=c=>compMatches(c.name).map(m=>m.date).sort()[0];
/* completa a tabela sozinho: tira repetidos, repõe o que falta e desvia das datas dos jogos do dono */
async function organiza(c){if(!c||c.format==="mata")return 0;await inclui(c);const tira=sobras(c);await apaga(tira);let n=tira.length;
 const ms=compMatches(c.name).filter(m=>!m.fase&&!tira.some(x=>x.id===m.id)),busy=new Set(),mark=m=>{busy.add(m.date+m.home);busy.add(m.date+m.away)};
 const livre=m=>{let d=m.date;while(busy.has(d+m.home)||busy.has(d+m.away))d=addDay(d,7);return d};
 ms.filter(m=>meu(c,m)).forEach(mark);
 for(const m of ms.filter(m=>!meu(c,m))){const d=livre(m);if(d!==m.date){await ref("matches",m.id).set(noId({...m,date:d}));n++}mark({...m,date:d})}
 let k=0;for(const par of faltando(c,tira)){const m={...par,comp:c.name,fase:"",legs:1,status:"agendado",date:primeira(c)||addDay(today(),1),time:ms.at(-1)?.time||"10:00",venue:"",notes:"",hs:0,as:0,ph:0,pa:0,sh:{},sa:{},stats:{}};m.date=livre(m);mark(m);await ref("matches",`${c.id}_x${Date.now().toString(36)}${k++}`).set(m);n++}
 return n}
const matchFormV5=F.match;
F.match=id=>{matchFormV5(id);const form=$("#sheet form");if(!form||$("#sheet").hidden||!form.elements.home)return;const save=form.onsubmit;
 form.onsubmit=async e=>{const name=form.comp.value,fase=form.fase.value,h=form.home.value,a=form.away.value,date=form.date.value,antes=new Set(all("matches").map(m=>m.id));await save(e);
  if(!$("#sheet").hidden)return;
  try{const salvo=id?D.matches.get(id):all("matches").find(m=>!antes.has(m.id)&&m.home===h&&m.away===a&&m.date===date);
   if(salvo&&!salvo.meu)await ref("matches",salvo.id).set(noId({...salvo,meu:true}));
   const c=compDoc(name);if(!fase&&c&&await organiza(c))toast("Salvo ✔ Organizei o resto da tabela.");render()}catch(x){toast(why(x))}}};
/* confrontos que faltam na liga ou nos grupos */
function participantes(c){const t=new Set(c.teams||[]);if((c.format||"liga")==="liga")for(const m of compMatches(c.name))if(!m.fase){t.add(m.home);t.add(m.away)}return[...t].filter(x=>D.teams.has(x))}
/* na liga, time que tem jogo no campeonato passa a ser participante */
async function inclui(c){const teams=participantes(c);if((c.format||"liga")==="liga"&&teams.some(t=>!(c.teams||[]).includes(t)))await ref("comps",c.id).set(noId({...c,teams}))}
function faltando(c,fora){const teams=participantes(c),legs=c.legs===2?2:1,ms=compMatches(c.name).filter(m=>!m.fase&&!fora.some(x=>x.id===m.id)),out=[];
 for(let i=0;i<teams.length;i++)for(let j=i+1;j<teams.length;j++){let h=teams[i],a=teams[j];
  if(c.format==="grupos"&&(!c.groups?.[h]||c.groups[h]!==c.groups[a]))continue;
  const l=ms.filter(m=>(m.home===h&&m.away===a)||(m.home===a&&m.away===h));
  for(let n=l.length;n<legs;n++){const usado=l.some(m=>m.home===h)||out.some(x=>x.home===h&&x.away===a);out.push(usado?{home:a,away:h}:{home:h,away:a})}}
 return out}
/* divide os jogos em rodadas em que nenhum time joga duas vezes */
function emRodadas(list){const rest=[...list],out=[];while(rest.length){const used=new Set(),r=[];for(let i=0;i<rest.length;){const m=rest[i];if(used.has(m.home)||used.has(m.away)){i++;continue}used.add(m.home);used.add(m.away);r.push(m);rest.splice(i,1)}out.push(r)}return out}
F.arrumar=compId=>{const c=D.comps.get(compId),tira=sobras(c),novos=faltando(c,tira),pend=compMatches(c.name).filter(m=>!m.fase&&!meu(c,m)&&!tira.some(x=>x.id===m.id));
 const nome=m=>esc(tname(m.home))+" × "+esc(tname(m.away)),lista=(t,l)=>l.length?`<details><summary>${t}: ${l.length}</summary><p class="mut">${l.map(nome).join("<br>")}</p></details>`:`<p>${t}: nenhum</p>`;
 open("Arrumar tabela",`<div class="card">${lista("🧹 Repetidos que saem",tira)}${lista("➕ Confrontos que faltam",novos)}<p>📅 Jogos a remarcar: ${pend.length+novos.length}</p><p class="mut">Os jogos que você colocou, editou ou que têm resultado não mudam.</p></div><label><input type="checkbox" name="re" style="display:inline;width:auto" checked> Remarcar os jogos que ainda não foram jogados</label>`+inp("date","📅 Começar em (pode ser antes de hoje)",primeira(c)||addDay(today(),1),'type="date" required')+inp("gap","Dias entre rodadas",7,'inputmode="numeric"')+inp("time","Hora","10:00",'type="time"'),
 async f=>{const start=f.get("date"),gap=Math.max(1,int(f.get("gap"))),time=f.get("time"),re=!!f.get("re");
  const base={comp:c.name,fase:"",legs:1,status:"agendado",venue:"",notes:"",hs:0,as:0,ph:0,pa:0,sh:{},sa:{},stats:{}};
  const todos=[...(re?pend:[]),...novos.map((m,i)=>({...base,...m,id:`${compId}_x${Date.now().toString(36)}${i}`}))];
  await inclui(c);await apaga(tira);let r=0;const busy=new Set();compMatches(c.name).filter(m=>meu(c,m)).forEach(m=>{busy.add(m.date+m.home);busy.add(m.date+m.away)});
  for(const rodada of emRodadas(todos)){for(const m of rodada){let d=addDay(start,r*gap);while(busy.has(d+m.home)||busy.has(d+m.away))d=addDay(d,gap);busy.add(d+m.home);busy.add(d+m.away);await ref("matches",m.id).set(noId({...m,date:d,time}))}r++}
  season="all";toast("Tabela arrumada ✔");render()})};
const ligaV5=V.liga;
V.liga=id=>{let html=ligaV5(id);const c=id==="ver"&&canEdit()&&compDoc(comp);if(!c||c.format==="mata"||!compMatches(c.name).length)return html;const n=sobras(c).length,f=faltando(c,sobras(c)).length;
 return html.replace('<button class="btn" data-edit="org"',`<button class="btn ${n||f?"del":"sec"}" data-edit="arrumar" data-id="${esc(c.id)}" style="width:100%;margin-bottom:10px">🧹 Arrumar tabela${n?" · "+n+" repetido(s)":""}${f?" · "+f+" faltando":""}</button><button class="btn" data-edit="org"`)};

/* ================= tela de jogo nova: linha do tempo, ícones, campo grande ================= */
document.head.insertAdjacentHTML("beforeend",`<style>
.card{box-shadow:0 1px 3px #0000000f,0 6px 18px #0000000a;border-radius:18px}
.btn{box-shadow:0 2px 8px #0000001f}.btn:active,.chip:active,.match:active{transform:scale(.98)}
header,.top{background-image:linear-gradient(135deg,#0b5d3f,#128a5c)}
@keyframes sobe{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hx{border-radius:20px;color:#fff;padding:14px 10px;margin-bottom:10px;background:radial-gradient(at 0 0,var(--c1) 0,transparent 60%),radial-gradient(at 100% 0,var(--c2) 0,transparent 60%),#14171c;animation:sobe .25s}
.hx .mut{color:#ffffffb0}.hx .hero .av{width:72px;height:72px;background-color:#fff2}.hx .sc{font-size:46px;font-weight:900;letter-spacing:1px;white-space:nowrap}
.pill{display:inline-block;background:#ffffff1f;border-radius:20px;padding:4px 12px;font-size:12px;font-weight:600}
.gs{display:grid;grid-template-columns:1fr 24px 1fr;gap:6px;font-size:13px;margin-top:10px;color:#ffffffcc}.gs>div:first-child{text-align:right}
.ic{display:inline-block;vertical-align:-3px;width:16px;height:16px;flex:none}
.ev{display:grid;grid-template-columns:1fr 46px 1fr;align-items:center;gap:6px;padding:8px 0;border-top:1px solid var(--line)}
.ev .mn{text-align:center;font-weight:800;font-size:12px;background:var(--chip);border-radius:12px;padding:4px 0}
.ev .l,.ev .r{display:flex;align-items:center;gap:8px;min-width:0}.ev .l{flex-direction:row-reverse;text-align:right}.ev .tx{min-width:0;overflow-wrap:anywhere;line-height:1.25}.ev .ic{width:22px;height:22px}
.sep{display:flex;align-items:center;gap:8px;color:var(--mut);font-size:12px;font-weight:700;margin:8px 0}.sep:before,.sep:after{content:"";flex:1;border-top:1px solid var(--line)}
.wide{margin:0 -10px}.wide .field{aspect-ratio:10/22;border-radius:0}
.field{background:repeating-linear-gradient(180deg,#ffffff0d 0 6.25%,transparent 6.25% 12.5%),var(--pitch);max-width:600px;aspect-ratio:10/18.5}
.field .pl{width:68px;font-size:11px;font-weight:600;transform:translate(-50%,-22px)}.field .pl .av{width:36px;height:36px;border:2px solid #fff;background-color:#fff;color:#333}
.field .pl .rt{margin-top:-6px;min-width:26px;font-size:11px;box-shadow:0 1px 3px #0006}
.bd{position:relative;display:inline-block}.bd b{position:absolute;display:flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#fff;color:#111;font-size:10px;text-shadow:none;box-shadow:0 1px 3px #0006}.bd b .ic{width:12px;height:12px;vertical-align:0}
.bd b small{position:absolute;right:-4px;bottom:-4px;font-size:9px;background:#111;color:#fff;border-radius:6px;padding:0 3px}
.sb{display:flex;gap:6px;margin:4px 0 14px}.sb span{flex:1;height:8px;border-radius:6px;background:var(--chip);overflow:hidden;display:flex}.sb span:first-child{justify-content:flex-end}.sb i{display:block;height:100%;border-radius:6px}
.evrow{background:var(--card);border-radius:14px;padding:10px;margin-bottom:8px}.evrow .g{display:grid;grid-template-columns:70px 1fr;gap:8px}
</style>`);
const svg=b=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
const bola=(c,extra="")=>svg(`<circle cx="12" cy="12" r="10.5" fill="#fff" stroke="${c}" stroke-width="2.4"/><path d="M12 7.2l4.4 3.2-1.7 5.2H9.3l-1.7-5.2z" fill="${c}"/><path d="M12 7.2V2.5M16.4 10.4l4.5-1.6M14.7 15.6l2.9 4M9.3 15.6l-2.9 4M7.6 10.4 3.1 8.8" stroke="${c}" stroke-width="1.6"/>${extra}`);
const letra=(t,c)=>`<rect x="11" y="11" width="13" height="13" rx="4" fill="${c}"/><text x="17.5" y="21" font-size="11" font-weight="900" text-anchor="middle" fill="#fff">${t}</text>`;
const carta=c=>svg(`<rect x="6" y="3" width="12" height="18" rx="2.5" fill="${c}"/>`);
const ICO={gol:bola("#14a83b"),pen:bola("#14a83b",letra("P","#14a83b")),falta:bola("#14a83b",letra("F","#14a83b")),contra:bola("#d23a2e"),
 perdeu:bola("#d23a2e",letra("✕","#d23a2e")),defpen:svg('<path d="M6 21v-6l-3-5 2.5-1L8 12V4h2.4v7h1V3h2.4v8h1V4h2.4v9h1V7H20v10l-3 4z" fill="#3a50e0"/>'),
 ast:svg('<path d="M3 6h7l3 5 7 2.5c1.6.6 1.6 4.5 0 4.5H3z" fill="#3a50e0"/><path d="M5 18v3M10 18v3M15 18v3M19 18v3" stroke="#3a50e0" stroke-width="2"/>'),
 yc:carta("#f2b705"),rc:carta("#d23a2e"),
 sub:svg('<path d="M3 9h11V5l8 6H3z" fill="#14a83b"/><path d="M21 15H10v4l-8-6h19z" fill="#d23a2e"/>'),
 defesa:svg('<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.500-2-8-6-8-11V5z" fill="#0795b0"/><path d="M8 12l3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none"/>'),
 chance:svg('<path d="M13 2 4 14h6l-1 8 10-13h-6z" fill="#e8740c"/>'),
 trave:svg('<path d="M3 22V4h18v18" stroke="#8a93a0" stroke-width="2.6" fill="none"/><circle cx="17" cy="8" r="4" fill="#e8740c"/>'),
 lesao:svg('<rect x="3" y="3" width="18" height="18" rx="5" fill="#d23a2e"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="3"/>'),
 coment:svg('<path d="M3 4h18v13H10l-5 4v-4H3z" fill="#8a93a0"/>'),
 craque:svg('<circle cx="12" cy="12" r="12" fill="#3a50e0"/><path d="M12 4.500l2.200 4.700 5.100.600-3.800 3.500 1 5.100-4.500-2.600-4.500 2.600 1-5.100-3.800-3.500 5.100-.600z" fill="#fff"/>')};
const TIPOS={gol:"Gol",pen:"Gol de pênalti",falta:"Gol de falta",contra:"Gol contra",perdeu:"Pênalti perdido",defpen:"Pênalti defendido",yc:"Cartão amarelo",rc:"Cartão vermelho",sub:"Substituição",defesa:"Grande defesa",chance:"Chance perigosa",trave:"Bola na trave",lesao:"Lesão",coment:"Comentário"};
const GOLS=["gol","pen","falta"];
const evDoc=id=>D.selections.get("ev_"+id)||{};
const minuto=e=>{const s=String(e.m??"").split("+");return s[0]===""?999:int(s[0])+(int(s[1])||0)/100};
const lances=id=>[...(evDoc(id).list||[])].sort((a,b)=>minuto(a)-minuto(b));
const quem=i=>D.players.get(i)?.name||"";
const curto=i=>{const n=quem(i).split(" ");return n.length>1?n[0][0]+". "+n.at(-1):n[0]};
const ladoDoGol=(m,e)=>e.type==="contra"?(e.t===m.home?m.away:m.home):e.t;

function icones(x,ev,pid){const out=[],n=(k,q)=>{if(q>0)out.push([k,q])},pens=ev.filter(e=>e.type==="pen"&&e.p===pid).length;
 n("gol",x.g-pens);n("pen",Math.min(pens,x.g));n("contra",x.og);n("ast",x.a);n("yc",x.yc);n("rc",x.rc);n("perdeu",ev.filter(e=>e.type==="perdeu"&&e.p===pid).length);n("defpen",ev.filter(e=>e.type==="defpen"&&e.p===pid).length);
 if(ev.some(e=>e.type==="sub"&&(e.p===pid||e.p2===pid))||x.sub)out.push(["sub",1]);return out}
const POSB=["top:-5px;right:-8px","top:-5px;left:-8px","top:11px;right:-12px","top:11px;left:-12px","top:27px;right:-9px","top:27px;left:-9px"];
function ficha(x,key,ev,l,t){const ic=icones(x,ev,x.p.id).slice(0,6);
 return `<a class="pl" href="#jogador-${esc(x.p.id)}" style="left:${l}%;top:${t}%"><span class="bd">${pav(x.p)}${ic.map(([k,q],i)=>`<b style="${POSB[i]}">${ICO[k]}${q>1?`<small>${q}</small>`:""}</b>`).join("")}${x.star?`<b style="bottom:2px;left:-10px">${ICO.craque}</b>`:""}</span>${x.r?rt(x.r):""}<span>${int(x.p.num)||""} ${esc(curto(x.p.id))}</span></a>`}
const ladoStats=(m,t,best)=>Object.entries(m.stats||{}).filter(([i,s])=>s.t===t&&D.players.has(i)).map(([i,s])=>({p:{...D.players.get(i),teamId:t},r:num(s.r),g:int(s.g),a:int(s.a),yc:int(s.yc),rc:int(s.rc),og:int(s.og),sub:!!s.sub,star:i===best}));
const media=l=>{const v=l.filter(x=>x.r);return v.length?Math.round(v.reduce((s,x)=>s+x.r,0)/v.length*100)/100:0};

/* só na tela: afasta jogadores que ficariam um em cima do outro */
function separa(l){const d=l.map(([x,k])=>{const[a,b]=scr(k,x.x,x.y);return{x,k,l:a,t:b}});
 for(let n=0;n<30;n++)for(let i=0;i<d.length;i++)for(let j=i+1;j<d.length;j++){const p=d[i],q=d[j];if(Math.abs(p.l-q.l)<17&&Math.abs(p.t-q.t)<8.5){const s=p.l<=q.l?-1:1;p.l=Math.min(90,Math.max(10,p.l+s*1.5));q.l=Math.min(90,Math.max(10,q.l-s*1.5))}}
 return d}
function campoHtml(m,H,A,ev){if(!H.length&&!A.length)return empty("Escalação ainda não informada."+(canEdit()?" Use ✏️ Editar para marcar quem jogou.":""));
 const h=sidePos(m,H,"h"),a=sidePos(m,A,"a"),bench=[...h.bench,...a.bench];
 const label=(t,s,l)=>`<div class="card row" style="margin:8px 0">${av(D.teams.get(t),true)}<div class="grow"><b>${esc(tname(t))}</b><div class="mut">${esc(s.f)}${coachOf(t,m.date)&&D.coaches.get(coachOf(t,m.date))?" · "+esc(D.coaches.get(coachOf(t,m.date)).name):""}</div></div>${rt(media(l))}</div>`;
 return (canEdit()?`<button class="btn" data-edit="lineup" data-id="${esc(m.id)}" style="width:100%">📋 Ajustar formações</button>`:"")+label(m.home,h,H)+`<div class="wide"><div class="field">${marks()}${separa([...h.on.map(x=>[x,"h"]),...a.on.map(x=>[x,"a"])]).map(d=>ficha(d.x,d.k,ev,d.l,d.t)).join("")}</div></div>`+label(m.away,a,A)+(bench.length?`<div class="card"><h3>Banco</h3>${bench.map(x=>prow(x.p,`<span>${icones(x,ev,x.p.id).map(i=>ICO[i[0]]).join("")}</span> ${rt(x.r)}`,tname(m.stats[x.p.id].t))).join("")}</div>`:"")}

function linhaTempo(m,ev){const mins=compDoc(m.comp)?.mins||90,half=mins/2;let h=0,a=0,ht=null;const rows=[];
 for(const e of ev){if(ht===null&&minuto(e)<999&&minuto(e)>=half+1){ht=[h,a];rows.push(`<div class="sep">Intervalo ${h} – ${a}</div>`)}
  const gol=GOLS.includes(e.type)||e.type==="contra";if(gol)ladoDoGol(m,e)===m.home?h++:a++;
  const main=e.type==="sub"?`<b>${esc(quem(e.p2)||"?")}</b><div class="mut">saiu ${esc(quem(e.p)||"?")}</div>`:`<b>${esc(quem(e.p)||e.txt||TIPOS[e.type])}</b>${gol?` <span class="pill" style="background:var(--chip)">${h}–${a}</span>`:""}<div class="mut">${e.p2&&GOLS.includes(e.type)?"Assist.: "+esc(quem(e.p2)):esc(TIPOS[e.type])}${e.txt&&e.p?" · "+esc(e.txt):""}</div>`;
  const cell=`${ICO[e.type]}<div class="tx">${main}</div>`,home=e.t===m.home;
  rows.push(`<div class="ev"><div class="l">${home?cell:""}</div><div class="mn">${e.m?esc(e.m)+"'":"–"}</div><div class="r">${home?"":cell}</div></div>`)}
 return rows.join("")+(m.status==="encerrado"?`<div class="sep">Fim ${score(m).join(" – ")}</div>`:"")}
/* gráfico de pressão desenhado só com os lances registrados */
function fluxo(m,ev){const peso={gol:3,pen:3,falta:3,contra:2,perdeu:2.500,trave:2.200,chance:1.800,defpen:2},l=ev.filter(e=>minuto(e)<999&&(peso[e.type]||e.type==="defesa"));if(l.length<2)return "";
 const mins=Math.max(compDoc(m.comp)?.mins||90,...l.map(minuto)),N=60,v=Array(N).fill(0);
 for(const e of l){let t=GOLS.includes(e.type)||e.type==="contra"?ladoDoGol(m,e):e.t,w=peso[e.type]||1.800;if(e.type==="defesa"||e.type==="defpen")t=t===m.home?m.away:m.home;const s=t===m.home?1:-1,c=minuto(e)/mins*(N-1);for(let i=0;i<N;i++)v[i]+=s*w*Math.exp(-((i-c)**2)/5)}
 const max=Math.max(...v.map(Math.abs),1),path=sign=>"M0 50 "+v.map((x,i)=>`L${(i/(N-1)*300).toFixed(1)} ${(50-Math.max(0,x*sign)*sign/max*44).toFixed(1)}`).join(" ")+" L300 50Z";
 return `<div class="card"><h3>Fluxo da partida</h3><div class="row mut"><span class="grow">▲ ${esc(tname(m.home))}</span></div><svg viewBox="0 0 300 100" width="100%" role="img" aria-label="Pressão ao longo do jogo"><rect width="300" height="50" fill="#14a83b" opacity=".13"/><rect y="50" width="300" height="50" fill="#3a50e0" opacity=".13"/><path d="${path(1)}" fill="#14a83b"/><path d="${path(-1)}" fill="#3a50e0"/><line x1="150" x2="150" y1="0" y2="100" stroke="var(--card)" stroke-width="3"/></svg><div class="mut">▼ ${esc(tname(m.away))} · feito com os lances registrados</div></div>`}
function manchete(m,ev){if(m.status!=="encerrado")return "";const[h,a]=score(m).map(Number),d=h-a,venc=tname(d>0?m.home:m.away),per=tname(d>0?m.away:m.home);
 if(!d)return h+a>=6?`Chuva de gols e ninguém ganhou: ${h} a ${a}`:h?`Tudo igual: ${h} a ${a}`:"Zero a zero: defesas levaram a melhor";
 let ph=0,pa=0,atras=false;for(const e of ev)if(GOLS.includes(e.type)||e.type==="contra"){ladoDoGol(m,e)===m.home?ph++:pa++;if((d>0&&ph<pa)||(d<0&&pa<ph))atras=true}
 return atras?`Virada! ${venc} sai atrás e vence o ${per}`:Math.abs(d)>=4?`Atropelo: ${venc} goleia o ${per}`:Math.abs(d)===1?`No detalhe, ${venc} bate o ${per}`:`${venc} vence o ${per}`}

V.jogo=id=>{const m=D.matches.get(id);if(!m)return empty("Jogo não encontrado.");const[h,a]=score(m),best=motm(m),ev=lances(id),H=ladoStats(m,m.home,best),A=ladoStats(m,m.away,best);
 if(!["det","form","notas","h2h"].includes(tab))tab="det";
 const cor=t=>/^#[0-9a-f]{6}$/i.test(D.teams.get(t)?.color||"")?D.teams.get(t).color+"aa":"#0b5d3faa";
 const th=t=>`<a href="#time-${esc(t)}">${av(D.teams.get(t),true)}<span>${esc(tname(t))}</span></a>`;
 const autores=t=>{const l=ev.filter(e=>(GOLS.includes(e.type)||e.type==="contra")&&ladoDoGol(m,e)===t);
  if(l.length&&l.length===Number(t===m.home?h:a))return l.map(e=>`${esc(curto(e.p)||"Gol")}${e.m?" "+esc(e.m)+"'":""}${e.type==="pen"?" (P)":e.type==="contra"?" (GC)":""}`).join("<br>");
  return (t===m.home?H:A).filter(x=>x.g).map(x=>esc(curto(x.p.id))+(x.g>1?" ×"+x.g:"")).join("<br>")};
 const gh=autores(m.home),ga=autores(m.away),vid=/^https:\/\//.test(evDoc(id).video||"")?evDoc(id).video:"";
 const head=`<div class="hx" style="--c1:${cor(m.home)};--c2:${cor(m.away)}"><div style="text-align:center;margin-bottom:10px"><span class="pill">${br(m.date)}${m.time?" · "+esc(m.time):""}</span><div class="mut" style="margin-top:4px">${esc(m.comp||"Amistoso")}${m.fase?" · "+esc(m.fase):""}${m.venue?" · 📍 "+esc(m.venue):""}</div></div><div class="hero">${th(m.home)}<div><div class="sc">${m.status==="agendado"?"×":h+" - "+a}</div><div class="mut">${m.status==="encerrado"?"Encerrado":m.status==="ao vivo"?'<b class="live">● Ao vivo</b>':"Agendado"}${m.ph||m.pa?`<br>pên. ${int(m.ph)}–${int(m.pa)}`:""}</div></div>${th(m.away)}</div>${gh||ga?`<div class="gs"><div>${gh}</div><div>${ICO.gol}</div><div>${ga}</div></div>`:""}</div>`;
 const actions=(canEdit()?`<button class="btn" data-edit="lances" data-id="${esc(id)}" style="width:100%;margin-bottom:8px">⏱️ Linha do tempo: gols, cartões, minutos</button>`:"")+`<div class="f2" style="margin-bottom:10px"><button class="btn sec" data-share="${esc(id)}">📸 Imagem do placar</button>${vid?`<a class="btn sec" style="text-align:center" href="${esc(vid)}" target="_blank" rel="noopener">▶️ Melhores momentos</a>`:`<button class="btn sec" data-sharelink="${esc(id)}">🔗 Enviar link do jogo</button>`}</div>`;
 let body="";
 if(tab==="det"){const t=manchete(m,ev),st=MSTAT.filter(([k])=>m.sh?.[k]!=null||m.sa?.[k]!=null).map(([k,l])=>{const x=num(m.sh?.[k]),y=num(m.sa?.[k]),tot=x+y||1;return `<div class="row"><b>${x}</b><span class="grow mut" style="text-align:center">${l}</span><b>${y}</b></div><div class="sb"><span><i style="width:${x/tot*100}%;background:#14a83b"></i></span><span><i style="width:${y/tot*100}%;background:#3a50e0"></i></span></div>`}).join("");
  const semTempo=[...H,...A].filter(x=>x.g||x.a||x.yc||x.rc||x.og).map(x=>prow(x.p,`<span>${icones(x,ev,x.p.id).map(([k,q])=>ICO[k].repeat(Math.min(q,6))).join("")}</span>`,tname(m.stats[x.p.id].t))).join("");
  body=(t?`<div class="card"><b style="font-size:17px">📰 ${esc(t)}</b></div>`:"")+fluxo(m,ev)+(ev.length?`<div class="card"><h3>Acontecimentos</h3>${linhaTempo(m,ev)}</div>`:semTempo?`<div class="card"><h3>Lances</h3>${semTempo}</div>`:"")+(best?`<div class="card"><h3>⭐ Craque do jogo</h3>${prow(D.players.get(best),rt(num(m.stats[best].r)))}</div>`:"")+(st?`<div class="card"><h3>Estatísticas</h3>${st}</div>`:"")+(m.notes?`<div class="card">${esc(m.notes)}</div>`:"")||empty("Sem detalhes ainda.")}
 else if(tab==="form")body=campoHtml(m,H,A,ev);
 else if(tab==="notas"){const l=[...H,...A].filter(x=>x.r).sort((x,y)=>y.r-x.r);body=l.length?`<div class="card">${l.map(x=>prow(x.p,rt(x.r),tname(m.stats[x.p.id].t))).join("")}</div>`:empty("Ainda não há notas neste jogo.")}
 else{const l=matches().filter(x=>x.id!==id&&x.status==="encerrado"&&[x.home,x.away].includes(m.home)&&[x.home,x.away].includes(m.away));let w=0,e=0,d=0;
  l.forEach(x=>{const f=x.home===m.home?int(x.hs)-int(x.as):int(x.as)-int(x.hs);f>0?w++:f<0?d++:e++});
  body=`<div class="card stats"><div><b>${w}</b><span class="mut">${esc(tname(m.home))}</span></div><div><b>${e}</b><span class="mut">Empates</span></div><div><b>${d}</b><span class="mut">${esc(tname(m.away))}</span></div></div>${l.length?`<div class="card">${l.reverse().map(mrow).join("")}</div>`:""}`}
 return editBar("match",id)+head+voteCard(m)+actions+chips([["det","Detalhes"],["form","Formações"],["notas","Notas"],["h2h","Confronto"]],tab,"tab")+body};

/* ---------- editor da linha do tempo ---------- */
function montaDosDados(m){const out=[],st=Object.entries(m.stats||{});
 for(const t of[m.home,m.away]){const gols=[],ast=[];for(const[i,s]of st)if(s.t===t){for(let k=0;k<int(s.g);k++)gols.push(i);for(let k=0;k<int(s.a);k++)ast.push(i)}
  const contra=st.filter(([,s])=>s.t!==t).reduce((n,[,s])=>n+int(s.og),0);
  if(m.status!=="agendado")for(let k=gols.length+contra;k<int(t===m.home?m.hs:m.as);k++)gols.push("");
  for(const p of gols){const j=ast.findIndex(x=>x!==p);out.push({m:"",type:"gol",t,p,p2:j>=0?ast.splice(j,1)[0]:""})}}
 for(const[i,s]of st){for(const[k,type]of[["og","contra"],["yc","yc"],["rc","rc"]])for(let n=0;n<int(s[k]);n++)out.push({m:"",type,t:s.t,p:i,p2:""})}
 return out}
function notaAuto(m,pid,s,ev){const meu_=s.t===m.home?int(m.hs):int(m.as),dele=s.t===m.home?int(m.as):int(m.hs),p=D.players.get(pid),c=k=>ev.filter(e=>e.type===k&&e.p===pid).length;
 let r=6.5+int(s.g)*1+int(s.a)*.6-int(s.og)*1-int(s.yc)*.3-int(s.rc)*1.500-c("perdeu")*.8+c("defpen")*1.200+c("defesa")*.35+c("trave")*.1+(meu_>dele?.4:meu_<dele?-.3:0);
 if(!dele&&p&&["GOL","ZAG","LD","LE"].includes(p.pos))r+=.6;if(p?.pos==="GOL")r-=Math.max(0,dele-2)*.2;return Math.round(Math.min(10,Math.max(3,r))*10)/10}
F.lances=id=>{const m=D.matches.get(id);if(!m)return;const doc=evDoc(id);let list=(doc.list?.length?lances(id):montaDosDados(m)).map(e=>({...e}));
 const elenco=t=>{const ids=new Set(Object.entries(m.stats||{}).filter(([,s])=>s.t===t).map(([i])=>i));rosterOn(t,m.date).forEach(p=>{if(!m.stats?.[p.id])ids.add(p.id)});list.forEach(e=>{if(e.t===t){if(e.p)ids.add(e.p);if(e.p2)ids.add(e.p2)}});return[...ids].filter(i=>D.players.has(i))};
 const times=()=>[m.home,m.away];
 const opts=(val,only,vazio)=>`<option value="">${vazio}</option>`+times().filter(t=>!only||t===only).map(t=>`<optgroup label="${esc(tname(t))}">${elenco(t).map(i=>`<option value="${esc(t)}|${esc(i)}"${val===t+"|"+i?" selected":""}>${esc(quem(i))}</option>`).join("")}</optgroup>`).join("");
 const row=(e,i)=>{const sub=e.type==="sub",assist=GOLS.includes(e.type);
  return `<div class="evrow" data-i="${i}"><div class="row" style="margin-bottom:6px">${ICO[e.type]}<b class="grow">${TIPOS[e.type]}</b><button type="button" class="chip" data-del="${i}">Apagar</button></div><div class="g"><label>Minuto<input data-f="m" inputmode="numeric" value="${esc(e.m||"")}" placeholder="12"></label><label>Tipo<select data-f="type">${Object.entries(TIPOS).map(([k,l])=>`<option value="${k}"${k===e.type?" selected":""}>${l}</option>`).join("")}</select></label></div><label>Time<select data-f="t">${times().map(t=>`<option value="${esc(t)}"${t===e.t?" selected":""}>${esc(tname(t))}</option>`).join("")}</select></label><label>${sub?"Saiu":e.type==="contra"?"Quem fez contra (time dele acima)":"Jogador"}<select data-f="p">${opts(e.p?e.t+"|"+e.p:"",e.t,"Sem nome")}</select></label>${sub||assist?`<label>${sub?"Entrou":"Assistência"}<select data-f="p2">${opts(e.p2?e.t+"|"+e.p2:"",e.t,"Ninguém")}</select></label>`:""}<label>Detalhe (opcional)<input data-f="txt" value="${esc(e.txt||"")}"></label></div>`};
 const quick=["gol","pen","contra","yc","rc","sub","defesa","chance","trave","perdeu"];
 const form=open("Linha do tempo",`<p class="mut" style="margin-bottom:8px">Toque no lance para adicionar. Depois escolha o minuto e o jogador.</p><div id="evl">${list.map(row).join("")}</div><div class="card"><div class="tabs" style="flex-wrap:wrap">${quick.map(k=>`<button type="button" class="chip" data-add="${k}">${ICO[k]} ${TIPOS[k]}</button>`).join("")}</div></div>${sel("status","Situação",[["agendado","Agendado"],["ao vivo","● Ao vivo"],["encerrado","Encerrado"]],m.status==="agendado"&&m.date<=today()?"encerrado":m.status)}${inp("video","▶️ Link dos melhores momentos (https://…)",doc.video||"",'inputmode="url"')}<label><input type="checkbox" name="sync" style="display:inline;width:auto" checked> Atualizar placar, gols, assistências e cartões pelos lances</label><label><input type="checkbox" name="notas" style="display:inline;width:auto"> Dar nota automática a quem está sem nota</label>`,
 async f=>{read();const ev=list.map(e=>clean({m:String(e.m||"").trim(),type:e.type,t:e.t,p:e.p||"",p2:e.p2||"",txt:String(e.txt||"").trim()}));
  const old=D.matches.get(id),o=noId({...old,status:f.get("status"),meu:true}),stats=Object.fromEntries(Object.entries(old.stats||{}).map(([k,v])=>[k,{...v}]));
  const add=(p,t,sub)=>{if(p&&!stats[p])stats[p]={t,r:0,g:0,a:0,min:compDoc(old.comp)?.mins||90,yc:0,rc:0,sv:0,og:0,err:0,sub}};
  for(const e of ev){add(e.p,e.t,false);add(e.p2,e.t,e.type==="sub")}
  if(f.get("sync")&&o.status!=="agendado"){for(const[pid,s]of Object.entries(stats)){const n=g=>ev.filter(g).length;s.g=n(e=>GOLS.includes(e.type)&&e.p===pid);s.a=n(e=>GOLS.includes(e.type)&&e.p2===pid);s.og=n(e=>e.type==="contra"&&e.p===pid);s.yc=n(e=>e.type==="yc"&&e.p===pid);s.rc=n(e=>e.type==="rc"&&e.p===pid);const d=n(e=>(e.type==="defesa"||e.type==="defpen")&&e.p===pid);if(d)s.sv=d}
   const placar=t=>ev.filter(e=>(GOLS.includes(e.type)||e.type==="contra")&&ladoDoGol(old,e)===t).length;o.hs=placar(old.home);o.as=placar(old.away)}
  if(f.get("notas"))for(const[pid,s]of Object.entries(stats))if(!num(s.r))s.r=notaAuto(o,pid,s,ev);
  o.stats=stats;const video=String(f.get("video")).trim();
  await ref("selections","ev_"+id).set({type:"events",name:"lances",list:ev,video});await ref("matches",id).set(fix(o));
  const c=compDoc(old.comp);if(c&&!old.fase&&o.status!=="agendado")await organiza(c);render()});
 function read(){form.querySelectorAll("#evl [data-i]").forEach(d=>{const e=list[+d.dataset.i];d.querySelectorAll("[data-f]").forEach(x=>{const k=x.dataset.f;e[k]=k==="p"||k==="p2"?x.value.split("|")[1]||"":x.value})})}
 const redraw=()=>$("#evl").innerHTML=list.map(row).join("");
 form.addEventListener("click",e=>{const b=e.target.closest("[data-add],[data-del]");if(!b)return;read();
  if(b.dataset.add){const last=list.at(-1);list.push({m:"",type:b.dataset.add,t:last?.t||m.home,p:"",p2:""});redraw();$("#evl").lastElementChild.scrollIntoView({behavior:"smooth",block:"center"})}else{list.splice(+b.dataset.del,1);redraw()}});
 form.addEventListener("change",e=>{if(e.target.dataset.f==="type"||e.target.dataset.f==="t"){const d=e.target.closest("[data-i]"),x=list[+d.dataset.i],antes=x.t;read();if(x.t!==antes){x.p="";x.p2=""}redraw()}})};

/* ---------- imagem do placar para mandar no grupo ---------- */
const carrega=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function cartaz(id){const m=D.matches.get(id),c=document.createElement("canvas"),g=c.getContext("2d"),W=c.width=1080;c.height=1350;
 const cor=t=>/^#[0-9a-f]{6}$/i.test(D.teams.get(t)?.color||"")?D.teams.get(t).color:"#0b5d3f";
 g.fillStyle="#14171c";g.fillRect(0,0,W,1350);for(const[x,t]of[[0,m.home],[W,m.away]]){const r=g.createRadialGradient(x,0,0,x,0,850);r.addColorStop(0,cor(t)+"cc");r.addColorStop(1,cor(t)+"00");g.fillStyle=r;g.fillRect(0,0,W,1350)}
 const txt=(s,x,y,size,max=1000,alpha=1)=>{g.globalAlpha=alpha;g.fillStyle="#fff";g.textAlign="center";g.font=`800 ${size}px system-ui,sans-serif`;g.fillText(s,x,y,max);g.globalAlpha=1};
 txt("⚡ VÁRZEA SCORE",540,110,46);txt((m.comp||"Amistoso")+(m.fase?" · "+m.fase:""),540,200,38,1000,.8);txt(br(m.date)+(m.time?" · "+m.time:""),540,252,32,1000,.6);
 for(const[x,t]of[[220,m.home],[860,m.away]]){const img=await carrega(window.imgUrl(D.teams.get(t)?.img));if(img){const k=Math.min(280/img.width,280/img.height);g.drawImage(img,x-img.width*k/2,500-img.height*k/2,img.width*k,img.height*k)}txt(tname(t),x,710,46,380)}
 const[h,a]=score(m);txt(m.status==="agendado"?"×":h+" - "+a,540,550,150,330);txt(m.status==="encerrado"?"FIM DE JOGO":m.status==="ao vivo"?"AO VIVO":"EM BREVE",540,620,32,300,.7);
 const ev=lances(id);[[220,m.home],[860,m.away]].forEach(([x,t])=>{let l=ev.filter(e=>(GOLS.includes(e.type)||e.type==="contra")&&ladoDoGol(m,e)===t).map(e=>`⚽ ${curto(e.p)||"Gol"}${e.m?" "+e.m+"'":""}${e.type==="pen"?" (P)":e.type==="contra"?" (GC)":""}`);
  if(!l.length)l=Object.entries(m.stats||{}).filter(([,s])=>s.t===t&&int(s.g)).map(([i,s])=>`⚽ ${curto(i)}${int(s.g)>1?" ×"+int(s.g):""}`);l.slice(0,9).forEach((s,i)=>txt(s,x,790+i*48,34,420,.9))});
 const best=motm(m);if(best)txt("⭐ Craque: "+quem(best)+" · "+num(m.stats[best].r),540,1270,38);return c}
let cartazPronto=null;
document.addEventListener("click",async e=>{const s=e.target.closest("[data-share]"),l=e.target.closest("[data-sharelink]");
 try{if(l){const url=location.origin+location.pathname+"#jogo-"+l.dataset.sharelink;if(navigator.share)await navigator.share({title:"Várzea Score",url});else{await navigator.clipboard.writeText(url);toast("Link copiado ✔")}}
  if(s){const c=await cartaz(s.dataset.share),url=c.toDataURL("image/png"),bytes=Uint8Array.from(atob(url.split(",")[1]),x=>x.charCodeAt(0));cartazPronto=new File([bytes],"placar.png",{type:"image/png"});
   open("Imagem do placar",`<img src="${url}" alt="Placar" style="width:100%;border-radius:14px;margin-bottom:10px"><button type="button" class="btn" data-sendimg style="width:100%">📤 Enviar para os amigos</button><p class="mut">Ou segure o dedo na imagem para salvar.</p>`,async()=>{});$("#sheet form > .btn:last-child").hidden=true}
  if(e.target.closest("[data-sendimg]")&&cartazPronto){if(navigator.canShare?.({files:[cartazPronto]}))await navigator.share({files:[cartazPronto]});else toast("Segure o dedo na imagem para salvar.")}
 }catch(x){if(x.name!=="AbortError")toast("Não deu para compartilhar. Segure o dedo na imagem para salvar.")}});
