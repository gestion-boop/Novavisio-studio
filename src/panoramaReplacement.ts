/** Match new daytime textures to existing scenes without changing their IDs. */
export function matchPanoramaReplacements<T extends {id:string;name:string}>(
  scenes:readonly T[], filenames:readonly string[]
):T[]{
  if(!filenames.length)throw new Error('Choisis au moins un fichier.');
  const used=new Set<string>();
  const stem=(s:string)=>s.trim().replace(/\.(jpe?g|png|webp)$/i,'').normalize('NFC');
  return filenames.map(filename=>{
    const candidates=scenes.filter(scene=>stem(scene.name)===stem(filename));
    if(candidates.length!==1)throw new Error(filename+' : '+(candidates.length?'plusieurs panoramas portent ce nom.':'aucun panorama ne porte exactement ce nom.'));
    const scene=candidates[0];
    if(used.has(scene.id))throw new Error(filename+' : ce panorama est déjà sélectionné.');
    used.add(scene.id);return scene;
  });
}
export function keepSceneSettings<T extends {id:string;dataUrl:string}>(scenes:readonly T[], urls:ReadonlyMap<string,string>):T[]{
  return scenes.map(scene=>urls.has(scene.id)?{...scene,dataUrl:urls.get(scene.id)!}:scene);
}
