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
