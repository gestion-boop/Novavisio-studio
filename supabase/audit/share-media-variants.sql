-- Correctif lenteur n°2 (2026-12-16) : autoriser les VARIANTES stockées des
-- panoramas dans l'accès média des liens publics.
--
-- Problème prouvé en production : nvstudio_share_media_allowed n'autorisait
-- qu'un chemin de la forme exacte « <uuid>/<uuid>/<hash64>.<ext> » présent tel
-- quel dans le snapshot. Les variantes générées à l'envoi (« <hash64>.thumb640.jpg »,
-- « <hash64>.preview2048.jpg », « <hash64>.web4096.jpg », suffixe inséré avant
-- l'extension par panoramaVariantOf) n'y figurent jamais : le lecteur public
-- recevait un refus pour chaque variante et retombait sur le panorama maître
-- entier (plusieurs Mo) pour l'entrée, la navigation et les vignettes — d'où
-- l'essentiel de la lenteur mesurée sur les visites déjà en ligne.
--
-- Correctif : le motif accepte le suffixe de variante, et l'appartenance au
-- snapshot est vérifiée sur le chemin du MAÎTRE déduit (suffixe retiré). Le
-- reste est inchangé par rapport à share-media-project-scope.sql : jeton du
-- lien, projet du lien, statut « ok ».
--
-- Déploiement (à faire côté Supabase, en plus du code client) :
--   1. exécuter ce fichier (il remplace la fonction) ;
--   2. redéployer la fonction Edge « nvstudio-share-media » (son motif de
--      validation accepte le même suffixe) ;
--   3. vérifier : une requête signée pour un chemin maître répond 200, une
--      requête pour « <hash>.preview2048.jpg » du même panorama répond 200
--      si la variante existe dans le stockage (404 « media_unavailable »
--      sinon : le projet n'a pas encore de variantes, une régénération des
--      panoramas dans le studio les créera), et un chemin inventé répond 403.
CREATE OR REPLACE FUNCTION public.nvstudio_share_media_allowed(p_token text, p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $function$
 select case when p_token is null or p_token !~ '^[a-f0-9]{64}$' or p_path is null or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}(\\.(thumb640|preview2048|web4096))?\\.[a-z0-9]{1,8}$' then false
 else coalesce(split_part(p_path,'/',2) = coalesce((select project_id::text from public.nvstudio_shares where token=<redacted>),(select project_id::text from public.nvstudio_publications where token=<redacted>))
 and (s->>'status'='ok') and jsonb_path_exists(s->'snapshot', '$.** ? (@ == $ref)', jsonb_build_object('ref','nvmedia:'||case
   when p_path like '%.thumb640.%' then replace(p_path,'.thumb640.','.')
   when p_path like '%.preview2048.%' then replace(p_path,'.preview2048.','.')
   when p_path like '%.web4096.%' then replace(p_path,'.web4096.','.')
   else p_path end)),false) end
 from (select public.nvstudio_get_share(p_token) as s) q;
$function$;
revoke all on function public.nvstudio_share_media_allowed(text,text) from public, anon, authenticated;
grant execute on function public.nvstudio_share_media_allowed(text,text) to service_role;
