import test from 'node:test';
import assert from 'node:assert/strict';
import {demo,validateProject,localPlan,simulate,initial,applyRevision,undoRevision,projectJsonParts} from '../public/engine.mjs';
import {makeHandler,allowed} from '../api/pilot.js';
import {readFileSync} from 'node:fs';
const image='data:image/webp;base64,'+readFileSync(new URL('../public/pano.webp',import.meta.url)).toString('base64');
const fixture=()=>validateProject({...demo(),scenes:demo().scenes.map(s=>({...s,dataUrl:image}))});
test('mission atomique, export NovaStudio valide, annulation',()=>{
 const s=initial(fixture()); const actions=localPlan('Renomme Terrasse en Rooftop puis mets Rooftop en premier puis règle le fondu à 700 ms').actions;
 assert.equal(actions.length,3); const proposed=simulate(s.project,actions);
 assert.equal(s.project.scenes[0].name,'Accueil');assert.equal(proposed.project.scenes[0].name,'Rooftop');
 const done=applyRevision(s,{revision:1,actions});assert.equal(done.project.scenes[0].transitionMs,700);
 assert.equal(validateProject(JSON.parse(projectJsonParts(done.project).join(''))).scenes[0].name,'Rooftop');
 const reversed=undoRevision(done);assert.equal(reversed.project.scenes[0].name,'Accueil');assert.equal(reversed.project.scenes.at(-1).name,'Terrasse');assert.equal(reversed.project.scenes[0].transitionMs,undefined);
 assert.throws(()=>applyRevision(done,{revision:1,actions}),/changé/);
});
test('blocage des actions inconnues et transaction interrompue sans écritures',()=>{
 const p=fixture();
 assert.throws(()=>simulate(p,[{type:'project.rename',name:'Temp'},{type:'project.publish'}]),/pas autorisée/);
 assert.equal(p.name,'Atelier Horizon');
 assert.throws(()=>simulate(p,[{type:'scene.rename',scene:'Terrasse',name:'Accueil'}]),/déjà utilisé/);
 assert.throws(()=>simulate(p,[{type:'scene.fade',ms:1}]),/200/);
 assert.equal(simulate(p,[{type:'project.audit'}]).issues.length,1);
});
test('session : exact UID, e-mail vérifié, refus autre rôle, refus origine croisée',async()=>{
 const token='x'.repeat(80),u={id:'34049d5f-ab80-4340-b03f-20bf2d659d1c',email:'s.grazia@conseilfinances.fr',email_confirmed_at:'2026-01-01'};
 assert.equal(allowed({...u,id:'other',role:'admin'}),false);assert.equal(allowed({...u,email_confirmed_at:null}),false);
 let code,result,headers={};
 const res={setHeader:(k,v)=>headers[k]=v,status(s){code=s;return this;},json(x){result=x;return x;}};
 const handler=makeHandler({readUser:async t=>t===token?u:null,getGateway:()=>undefined});
 const base={host:'test.example',origin:'https://test.example','content-type':'application/json'};
 await handler({method:'GET',url:'/api/pilot?op=session',headers:base},res);assert.equal(code,401);
 await handler({method:'POST',url:'/api/pilot?op=login',headers:{...base,origin:'https://other.example'},body:{token}},res);assert.equal(code,403);
 await handler({method:'POST',url:'/api/pilot?op=login',headers:base,body:{token}},res);assert.equal(code,200);assert.match(headers['Set-Cookie'],/HttpOnly; SameSite=Strict/);
 await handler({method:'GET',url:'/api/pilot?op=session',headers:{...base,cookie:'__Host-nova-ai-pilot='+token}},res);assert.equal(code,200);assert.equal(result.authenticated,true);
});
