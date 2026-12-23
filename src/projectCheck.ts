import {directionArrowFor} from './directionArrow';
import {isCloudMediaRef,type StudioProject} from './storage';

export type IssueKind='nav'|'dup-nav'|'photo'|'video'|'link'|'info'|'scene-name'|'scene-empty'|'novaai-provisional'|'bar-link'|'bar-nav'|'comments'|'other';
export type CheckIssue={id:string;level:'error'|'warn';text:string;kind:IssueKind;hint:string;sceneId?:string;hotspotId?:string;barId?:string};

export function pendingNovaAICall(project:Pick<StudioProject,'bottomBar'>):boolean{return project.bottomBar.some(b=>b.id.startsWith('novaai-call-')&&(b.type!=='lien'||!/^tel:\+?\d{6,15}$/.test(b.url.trim())));}

export function pendingNovaAINavigation(project:Pick<StudioProject,'scenes'>):number{return project.scenes.filter(s=>!s.excluded).reduce((n,s)=>n+s.hotspots.filter(h=>h.type==='navigation'&&h.novaAIProvisional===true).length,0);}

/** Contrôle avant publication : repère ce qui sera visible vide ou cassé pour les visiteurs. */
export function checkProject(project:StudioProject):CheckIssue[]{
  const out:Omit<CheckIssue,'id'>[]=[];
  const ids=new Set(project.scenes.filter(s=>!s.excluded).map(s=>s.id));
  const hidden=new Set(project.scenes.filter(s=>s.excluded).map(s=>s.id));
  const nameOf=(id:string)=>project.scenes.find(s=>s.id===id)?.name||'panorama';
  if(!project.scenes.length)out.push({level:'error',kind:'other',hint:'Importe au moins un panorama.',text:'Le projet ne contient aucun panorama.'});
  for(const scene of project.scenes){
    if(scene.excluded)continue;
    const label='« '+(scene.name||'sans nom')+' »';
    if(!scene.name.trim()||/\.(jpe?g|png|webp)$/i.test(scene.name)||/^(img|dsc|pxl|pano)[-_ ]?\d*/i.test(scene.name))
      out.push({level:'warn',kind:'scene-name',hint:'Donne un vrai nom à ce panorama dans le champ ci-contre.',text:'Panorama '+label+' : le nom ressemble à un nom de fichier, pense à le renommer.',sceneId:scene.id});
    if([scene.dataUrl,scene.nightDataUrl,scene.video360DataUrl,scene.audioDataUrl,...Object.values(scene.stagingViews??{})].some(isCloudMediaRef))
      out.push({level:'error',kind:'other',hint:'Rouvre le projet pour tenter de récupérer les médias Cloud, ou remplace le média indisponible.',text:'Panorama '+label+' : un média Cloud n’a pas pu être chargé.',sceneId:scene.id});
    if(!scene.hotspots.length)out.push({level:'warn',kind:'scene-empty',hint:'Choisis dans la galerie le prochain panorama : une flèche sera créée ici. Tu pourras la déplacer ensuite.',text:'Panorama '+label+' : aucun point, c’est une impasse pour le visiteur.',sceneId:scene.id});
    // Deux flèches vers le même panorama dans une même scène : la seconde est probablement un doublon.
    const seenTargets=new Map<string,number>();
    for(const h of scene.hotspots){
      if(h.type!=='navigation'||!h.target||!ids.has(h.target))continue;
      const n=(seenTargets.get(h.target)??0)+1;seenTargets.set(h.target,n);
      if(n>1)out.push({level:'warn',kind:'dup-nav',hint:'Supprime cette flèche en double (elle mène au même panorama qu’une autre).',text:label+' : deux flèches mènent à « '+nameOf(h.target)+' » (doublon n°'+n+').',sceneId:scene.id,hotspotId:h.id});
    }
    for(const h of scene.hotspots){
      const same=scene.hotspots.filter(o=>o.type===h.type&&(o.title||'')===(h.title||''));
      const where=label+' · '+(h.title||'point sans titre')+(same.length>1?' (n°'+(same.indexOf(h)+1)+')':'');
      const base={sceneId:scene.id,hotspotId:h.id};
      if(h.type==='navigation'&&h.novaAIProvisional)out.push({level:'warn',kind:'novaai-provisional',hint:'Vérifie manuellement la destination, la position de la sphère et la vue d’arrivée, puis marque cette liaison comme vérifiée.',text:where+' : liaison NovaAI provisoire · à vérifier.',...base});
      if(h.type==='navigation'&&h.target&&hidden.has(h.target))out.push({level:'warn',kind:'nav',hint:'Recoche le panorama de destination ou choisis-en un autre : cette flèche sera retirée de la visite.',text:where+' : la flèche mène à un panorama décoché (masqué de la visite).',...base});
      else if(h.type==='navigation'&&(!h.target||!ids.has(h.target)))out.push({level:'error',kind:'nav',hint:'Choisis le panorama de destination dans la galerie.',text:where+' : la flèche ne mène à aucun panorama.',...base});
      if([h.imageDataUrl,h.altImageDataUrl,h.videoDataUrl,h.pdf?.data,h.galleryBackgroundImage].some(isCloudMediaRef))
        out.push({level:'error',kind:h.type==='video'?'video':h.type==='image'?'photo':'other',hint:'Rouvre le projet ou remplace uniquement le fichier introuvable. Vérifie le point avant publication.',text:where+' : média Cloud introuvable.',...base});
      if(h.type==='image'&&!h.imageDataUrl&&!h.imageUrl&&!h.pdf)out.push({level:'error',kind:'photo',hint:'Choisis ou importe la photo dans la fenêtre ouverte.',text:where+' : point photo sans photo.',...base});
      if(h.type==='video'&&!h.videoDataUrl&&!h.videoUrl&&!h.videoEmbed)out.push({level:'error',kind:'video',hint:'Choisis ou importe la vidéo dans la fenêtre ouverte.',text:where+' : point vidéo sans vidéo.',...base});
      if(h.type==='lien'&&!h.url)out.push({level:'error',kind:'link',hint:'Colle l’adresse du lien dans le champ ci-contre.',text:where+' : lien sans adresse.',...base});
      if(h.type==='information'&&!directionArrowFor(h)&&!h.text.trim()&&!h.url&&!((h.gallery?.length??0)>0||(h.gallerySpaceIds?.length??0)>0))out.push({level:'warn',kind:'info',hint:'Écris le texte de l’information dans le champ ci-contre.',text:where+' : point information vide.',...base});
    }
  }
  for(const item of project.bottomBar){
    if(item.type==='plan'&&(!(project.floorPlans??(project.floorPlan?[project.floorPlan]:[])).some(plan=>plan.points.some(point=>ids.has(point.sceneId)))))
      out.push({level:'error',kind:'other',hint:'Importe un plan et place au moins un panorama dans les paramètres de la visite.',barId:item.id,text:'Barre du bas · « '+(item.title||'Plan')+' » : plan absent ou sans destination visible.'});
    if(item.type==='lien'&&!item.url)out.push({level:'error',kind:'bar-link',hint:'Colle l’adresse du lien dans le champ ci-contre.',barId:item.id,text:'Barre du bas · « '+(item.title||'bouton')+' » : lien sans adresse.'});
    if(item.type==='navigation'&&item.target&&!ids.has(item.target))out.push({level:'error',kind:'bar-nav',hint:'Choisis une destination existante pour ce bouton.',barId:item.id,text:'Barre du bas · « '+(item.title||'bouton')+' » : destination introuvable ('+nameOf(item.target)+').'});
  }
  const open=(project.comments??[]).filter(c=>!c.done&&!c.issueId).length;
  if(open)out.push({level:'warn',kind:'comments',hint:'Ouvre les commentaires et marque-les comme résolus.',text:open+' commentaire'+(open>1?'s':'')+' d’équipe non résolu'+(open>1?'s':'')+'.'});
  return out.map((issue,i)=>({...issue,id:issue.kind+'|'+(issue.sceneId??'')+'|'+(issue.hotspotId??issue.barId??'')+(issue.hotspotId||issue.barId||issue.sceneId?'':'|'+i)}));
}
