import {demo,initial,localPlan,simulate,applyRevision,undoRevision,validateProject,checkProject,projectJsonParts} from './engine.mjs';
import {supabaseUrl,publishableKey,ownerEmail} from './config.mjs';
const $=id=>document.getElementById(id);
const main=document.querySelector('main');
let state, db, plan, tab='scenes', model=false,busy=false,history=[],recognition,epoch=0,controller;
const maxFile=40*1024*1024;
const label=(tag,value,cls)=>{const x=document.createElement(tag);x.textContent=value;if(cls)x.className=cls;return x;};
async function backend(op,body,signal){
 const r=await fetch('/api/pilot?op='+op,body===undefined?{cache:'no-store',signal}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal,cache:'no-store'});
 let result;try{result=await r.json();}catch{result={};}
 if(!r.ok)throw Object.assign(new Error(result.error||'Connexion au pilote impossible.'),{status:r.status});return result;
}
function database(){
 return new Promise((ok,no)=>{const req=indexedDB.open('nova-ai-admin-pilot',1);req.onupgradeneeded=()=>req.result.createObjectStore('pilot');req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);});
}
function read(){
 return new Promise((ok,no)=>{const req=db.transaction('pilot').objectStore('pilot').get('current');req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);});
}
function commit(next,previous){
 return new Promise((ok,no)=>{
  const t=db.transaction('pilot','readwrite'),s=t.objectStore('pilot'),get=s.get('current');let conflict=false;
  get.onsuccess=()=>{if(get.result?.stamp!==previous){conflict=true;t.abort();return;}s.put(next,'current');};
  t.oncomplete=()=>ok();t.onabort=()=>no(new Error(conflict?'Le projet a changé dans un autre onglet. Recharge la console.':'Enregistrement impossible sur cet appareil.'));
  t.onerror=()=>no(t.error??new Error('Enregistrement impossible.'));
 });
}
async function save(next){
 const revised={...next,stamp:crypto.randomUUID()};
 await commit(revised,state?.stamp);state=revised;$('saved').textContent='Enregistré sur cet appareil';render();
}
function apiStatus(status='EN ATTENTE DE COMMANDE',active=false){$('voiceState').textContent=status;document.querySelector('.orb').classList.toggle('active',active);}
function show(text,talk=true){$('reply').textContent=text;if(talk&&$('speak').checked&&typeof SpeechSynthesisUtterance!=='undefined'){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='fr-FR';u.rate=1;speechSynthesis.speak(u);}}
function clearPlan(){plan=null;$('plan').hidden=true;}
function render(){
 if(!state)return;
 const p=state.project, scenes=p.scenes.filter(s=>!s.excluded);
 $('projectName').textContent=p.name;$('projectSource').textContent=state.imported?'Copie locale · non envoyée':'Projet fictif · Atelier Horizon';
 $('projectSub').textContent=scenes.length+' panorama'+(scenes.length===1?'':'s')+' · Version '+state.revision;
 const preview=scenes[0]?.dataUrl;$('sceneImage').src=typeof preview==='string'&&/^data:image\/(?:png|jpe?g|webp);base64,/i.test(preview)?preview:'/pano.webp';
 $('undo').disabled=!state.undo.length;$('export').disabled=false;
 $('mode').textContent=state.imported?'MÉMOIRE LOCALE · COMMANDES TRAITÉES LOCALEMENT':(model?'MODÈLE IA SUR LE PROJET FICTIF · MÉMOIRE LOCALE':'MOTEUR LOCAL · MÉMOIRE LOCALE');
 document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tab===tab)));
 const box=$('panels');box.replaceChildren();
 const row=(a,b)=>{const r=label('div','','row');r.append(label('b',a),label('span',b,'tag'));box.append(r);};
 if(tab==='scenes'){scenes.forEach((s,i)=>row(s.name,i===0?'Départ':s.transitionMs?s.transitionMs+' ms':String(i+1).padStart(2,'0')));if(!scenes.length)box.append(label('p','Ce projet n’a aucun panorama visible.','muted'));}
 if(tab==='quality'){const issues=state.report??checkProject(p);if(!issues.length)row('Aucune anomalie détectée','OK');issues.slice(0,40).forEach(i=>row(i.text,i.level==='error'?'Erreur':'À vérifier'));if(issues.length>40)box.append(label('p','+'+(issues.length-40)+' constats.','muted'));}
 if(tab==='history'){if(!state.journal.length)box.append(label('p','Aucune action exécutée sur cette copie.','muted'));state.journal.forEach(j=>row(j.changes.join(' · '),new Date(j.at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})));}
 if(tab==='memory'){
  box.append(label('p','Notes locales à conserver, sur cet appareil seulement. Elles ne sont pas envoyées au modèle.','muted'));
  const form=label('form','','memory-form'), field=document.createElement('input'),add=label('button','Retenir');
  field.setAttribute('aria-label','Note à retenir');field.placeholder='Une préférence ou une consigne…';field.maxLength=220;form.append(field,add);
  form.onsubmit=e=>{e.preventDefault();const n=field.value.trim();if(n)save({...state,memory:[...state.memory,n].slice(-30)}).catch(e=>show(e.message));};box.append(form);
  state.memory.forEach((n,i)=>{const r=label('div','','row'),del=label('button','Retirer');del.setAttribute('aria-label','Retirer la note '+(i+1));del.onclick=()=>save({...state,memory:state.memory.filter((_,k)=>k!==i)}).catch(e=>show(e.message));r.append(label('span',n),del);box.append(r);});
 }
}
async function getData(url){const b=await (await fetch(url)).blob();return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b);});}
async function openConsole(){
 const session=await backend('session');model=session.model;
 db??=await database(); state=await read();
 if(!state){const p=demo();const url=await getData('/pano.webp');p.scenes.forEach(s=>s.dataUrl=url);await save(initial(validateProject(p)));}
 $('gate').hidden=true;main.hidden=false;$('logout').hidden=false;render();
}
function closeConsole(){epoch++;controller?.abort();recognition?.abort();window.speechSynthesis?.cancel();clearPlan();main.hidden=true;$('gate').hidden=false;$('logout').hidden=true;$('panels').replaceChildren();$('projectName').textContent='';$('sceneImage').src='/pano.webp';$('command').value='';show('Bonjour Sylvain. Quelle est la mission ?',false);state=null;history=[];busy=false;$('send').disabled=false;apiStatus();}
$('email').value=ownerEmail;
$('login').onsubmit=async e=>{
 e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;$('loginStatus').textContent='Vérification en cours…';
 try{
  if($('email').value.trim().toLowerCase()!==ownerEmail)throw new Error('Ce pilote est réservé au compte de Sylvain Grazia.');
  const password=$('password').value;$('password').value='';
  const r=await fetch(supabaseUrl+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json'},body:JSON.stringify({email:ownerEmail,password})});
  if(!r.ok)throw new Error('Connexion refusée. Utilise le mot de passe de ton compte NovaStudio.');
  const {access_token}=await r.json();await backend('login',{token:access_token});await openConsole();$('loginStatus').textContent='';
 }catch(err){$('loginStatus').textContent=err.message;}finally{btn.disabled=false;}
};
$('logout').onclick=async()=>{try{await backend('logout',{});closeConsole();}catch(e){show(e.message);}};
openConsole().catch(e=>{if(e.status!==401)$('loginStatus').textContent=e.message;});
async function submit(text){
 if(!state||busy||!text.trim())return;
 const myEpoch=epoch;busy=true;$('send').disabled=true;clearPlan();apiStatus('ANALYSE EN COURS',true);
 try{
  const requestText=text.trim().slice(0,700),rev=state.revision;
  let proposed,slow=false;
  const memory=requestText.match(/^(?:retiens|m[ée]morise|souviens-toi)\s+(?:que\s+|de\s+)?(.+)$/i);
  if(memory){
   if(memory[1].length>220)throw new Error('La note est limitée à 220 caractères.');
   await save({...state,memory:[...state.memory,memory[1]].slice(-30)});tab='memory';render();show('Note enregistrée dans la mémoire de cet appareil.');return;
  }
  if(/^(?:montre|lis)(?:-moi)?\s+.*m[ée]moire/i.test(requestText)){tab='memory';render();show(state.memory.length?state.memory.length+' note(s) mémorisée(s) sur cet appareil.':'La mémoire est vide.');return;}
  const local=localPlan(requestText);
  if(local.actions.length){
   // Commands with a complete local plan do not wait for the hosted model.
   // If a target is ambiguous, ask instead of allowing an AI to guess it.
   proposed=local;
  }else if(model&&!state.imported){
   controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),4500);
   apiStatus('NOVA PRÉPARE LA RÉPONSE',true);
   try{proposed=await backend('plan',{command:requestText,scenes:state.project.scenes.slice(0,8).map(s=>s.name),history},controller.signal);}
   catch(e){if(myEpoch!==epoch)return;if(e.status===401){closeConsole();return;}slow=true;}
   finally{clearTimeout(timeout);}
  }
  if(myEpoch!==epoch)return;
  if(slow){show('Le modèle ne répond pas assez vite. Essaie une commande directe, par exemple « Règle le fondu à 700 ms ».');return;}
  proposed??=local;
  history=[...history,{role:'user',content:requestText},{role:'assistant',content:proposed.reply.slice(0,700)}].slice(-4);
  if(!proposed.actions.length){show(proposed.reply);return;}
  const result=simulate(state.project,proposed.actions);
  if(!result.changes.length){state={...state,report:result.issues};tab='quality';render();show('Contrôle terminé : '+result.issues.filter(i=>i.level==='error').length+' erreur(s), '+result.issues.filter(i=>i.level==='warn').length+' point(s) à vérifier. Rien n’a été modifié.');return;}
  plan={revision:rev,actions:proposed.actions};$('changes').replaceChildren(...result.changes.map(v=>label('li',v)));$('plan').hidden=false;
  show('Mission prête : '+result.changes.length+' changement(s) sur la copie. Confirme pour appliquer.');
 }catch(e){if(myEpoch===epoch)show(e.message);}finally{if(myEpoch===epoch){busy=false;$('send').disabled=false;apiStatus();}}
}
$('prompt').onsubmit=e=>{e.preventDefault();const v=$('command').value;$('command').value='';void submit(v);};
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>void submit(b.dataset.prompt));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
$('confirm').onclick=async()=>{if(!plan)return;const x=plan;clearPlan();try{await save(applyRevision(state,x));show('Mission exécutée sur la copie et contrôlée. Tu peux l’annuler depuis le journal.');}catch(e){show(e.message);}};
$('cancel').onclick=()=>{clearPlan();show('Mission annulée. La copie n’a pas changé.');};
$('undo').onclick=async()=>{clearPlan();try{await save(undoRevision(state));show('Dernière mission annulée.');}catch(e){show(e.message);}};
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||!state)return;
 if(f.size>maxFile){show('Le pilote accepte les copies NovaStudio jusqu’à 40 Mo.');return;}
 if(!window.confirm('Ouvrir cette copie remplacera le projet de test et son journal sur cet appareil. Le fichier d’origine restera intact. Continuer ?'))return;
 const generation=epoch;clearPlan();
 try{const p=validateProject(JSON.parse(await f.text()));if(generation!==epoch)return;history=[];await save({...initial(p),revision:state.revision+1,imported:true,memory:state.memory});tab='scenes';render();show('Copie importée. Aucun fichier ni donnée n’a été envoyé au modèle.');}
 catch(err){show('Copie non importée : '+err.message);}
};
$('export').onclick=()=>{
 if(!state)return;
 const blob=new Blob(projectJsonParts(state.project),{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=(state.project.name.replace(/[^\p{L}0-9 -]/gu,'_').slice(0,90)||'visite')+'-TEST.nvstudio.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('mic').onclick=()=>{
 if(!state||busy)return;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){show('Le micro vocal n’est pas pris en charge ici. Utilise la saisie ou la dictée du clavier.');$('command').focus();return;}
 if(recognition){recognition.stop();return;}
 const r=new SR();recognition=r;r.lang='fr-FR';r.interimResults=true;r.maxAlternatives=1;
 r.onstart=()=>{apiStatus('NOVA T’ÉCOUTE',true);$('mic').setAttribute('aria-label','Arrêter le micro');};
 r.onend=()=>{recognition=null;$('mic').setAttribute('aria-label','Activer le micro');if(!busy)apiStatus();};
 r.onerror=()=>show('Le micro est indisponible. Autorise-le dans ton navigateur ou écris ta commande.',false);
 r.onresult=e=>{
  const results=Array.from(e.results??[]);
  if(!results.length)return;
  $('command').value=results.map(x=>x[0]?.transcript??'').join(' ').trim().slice(0,700);
  if(results.at(-1)?.isFinal!==false){show('Commande transcrite. Vérifie-la puis envoie-la.',false);}
 };
 try{r.start();}catch{recognition=null;show('Impossible de démarrer le micro.',false);}
};
