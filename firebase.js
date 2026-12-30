/* Ligação com o Firebase. Não precisa editar: suas chaves ficam no config.js */
"use strict";
(()=>{
window.WEB=true;
const janela=window.open.bind(window); // abre-janela do navegador (o app usa o mesmo nome)
const V="https://www.gstatic.com/firebasejs/10.12.2/firebase-";
const IMG=new Map();
window.imgUrl=id=>IMG.get(id)||"";
window.imgDump=()=>[...IMG].map(([id,d])=>({id,d}));
let F,A,fs,auth,isOwner=false;

const ready=(async()=>{
  const c=window.FIREBASE_CONFIG;
  if(!c||!c.apiKey||c.apiKey.startsWith("COLE")){window.WEB_ERR="Falta configurar: cole as chaves do Firebase no arquivo config.js.";return false}
  try{
    const[app,store,au]=await Promise.all([import(V+"app.js"),import(V+"firestore.js"),import(V+"auth.js")]);
    F=store;A=au;
    const a=app.initializeApp(c);
    fs=F.initializeFirestore(a,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache()});
    auth=A.getAuth(a);
    await new Promise(r=>{const off=A.onAuthStateChanged(auth,()=>{off();r()})});
    if(auth.currentUser){try{await F.getDocFromServer(F.doc(fs,"admin","dono"));isOwner=true}catch{}}
    F.onSnapshot(F.collection(fs,"images"),s=>{IMG.clear();s.docs.forEach(d=>IMG.set(d.id,d.data().d));dispatchEvent(new Event("imagens"))},()=>{});
    const painel=window.open;
    window.open=(a,...r)=>/^(https?:|about:|$)/.test(String(a??""))?janela(a,...r):painel(a,...r);
    /* Restaurar backup: grava cada grupo de uma vez e mostra o resultado (substitui o bulk do app) */
    window.bulk=async data=>{
      const linhas=[];
      for(const c of["images","teams","players","matches","comps","votes","coaches","selections"]){
        const l=data[c]||[];if(!l.length)continue;
        try{
          for(let i=0;i<l.length;i+=400){const b=F.writeBatch(fs);l.slice(i,i+400).forEach(([id,o])=>b.set(F.doc(fs,c,id),o));await b.commit()}
          linhas.push("OK "+c+": "+l.length);
        }catch(e){console.error(c,e);linhas.push("ERRO "+c+": "+(e.code||"")+" "+String(e.message||e).slice(0,160))}
      }
      alert("Restauração\n"+linhas.join("\n"));
    };
    loginButton();
    return true;
  }catch(e){console.error(e);window.WEB_ERR="Não consegui conectar. Confira a internet e o config.js.";return false}
})();

function loginButton(){
  const bar=document.querySelector("header .hr");if(!bar)return;
  const b=document.createElement("button");
  b.textContent=auth.currentUser?"Sair":"🔑";b.setAttribute("aria-label",auth.currentUser?"Sair":"Entrar como dono");
  b.style.cssText="background:none;border:0;color:inherit;font:inherit;padding:6px;cursor:pointer;flex:none";
  b.onclick=async e=>{e.stopPropagation();
    try{
      if(auth.currentUser)await A.signOut(auth);
      else{
        await A.signInWithPopup(auth,new A.GoogleAuthProvider());
        try{await F.getDocFromServer(F.doc(fs,"admin","dono"))}
        catch{alert("Essa conta Google não é a do dono. Confira o e-mail nas regras do Firestore.");await A.signOut(auth)}
      }
      location.reload();
    }catch(err){alert("Não consegui entrar ("+(err.code||err.message)+"). Abra o site direto no Safari ou Chrome.")}
  };
  bar.appendChild(b);
}

const db={collection:c=>({
  limit(){return this},
  onSnapshot:(ok,err)=>F.onSnapshot(F.collection(fs,c),s=>ok({docs:s.docs.map(d=>({id:d.id,data:()=>d.data()}))}),err),
  doc:id=>{const r=id?F.doc(fs,c,id):F.doc(F.collection(fs,c));return{id:r.id,set:o=>F.setDoc(r,o),delete:()=>F.deleteDoc(r)}}
})};

/* Voto de visitante: só acrescenta o próprio nome, sem tocar nos outros */
window.webVote=(match,key,entry)=>F.setDoc(F.doc(fs,"votes",match),{v:{[key]:entry}},{merge:true});

const assets={upload:async blob=>{
  const d=await new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(blob)});
  if(d.length>900000)throw new Error("imagem grande demais");
  const ref=F.doc(F.collection(fs,"images"));await F.setDoc(ref,{d});IMG.set(ref.id,d);return{id:ref.id};
}};

const downloads={save:async({filename,data})=>{
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
  a.download=filename;document.body.appendChild(a);a.click();a.remove();
}};

window.claude={use:async n=>{
  const ok=await ready;
  if(n==="db")return ok?db:null;
  if(n==="user")return{isOwner:async()=>isOwner};
  if(n==="assets")return assets;
  return downloads;
}};
})();
