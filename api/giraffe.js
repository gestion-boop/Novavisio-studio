/* Import Giraffe360 : lit les métadonnées publiques d'un lien de visite
 * tour.giraffe360.com (titre du bien, vignette, dossier du projet).
 * Réservé au compte administrateur NovaStudio. Aucune authentification
 * Giraffe n'est contournée : panoramas/photos/plans pleine résolution et
 * superficies détaillées restent dans le tableau de bord connecté ou l'API
 * Giraffe (Content Studio Plus). */
import {verifyAdmin, safeFetch} from './_net.js';
import {parseGiraffeLink, giraffeTourMeta} from '../shared/giraffeCore.js';

export const config = {maxDuration: 30};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({error: 'Méthode non autorisée.'});
  try {
    if (!await verifyAdmin(req)) return res.status(403).json({error: 'L’import Giraffe360 est réservé au compte administrateur NovaStudio.'});
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const link = parseGiraffeLink(body?.url);
    if (!link) return res.status(400).json({error: 'Colle un lien Giraffe360 (tour.giraffe360.com ou dashboard.giraffe360.com).'});
    if (link.kind === 'dashboard') {
      return res.status(200).json({
        kind: 'dashboard', projectId: link.projectId, workspace: link.workspace,
        needsPublicLink: true,
        message: 'Ce lien est celui du tableau de bord Giraffe360 (connexion requise). Colle aussi le lien public de la visite (tour.giraffe360.com) pour récupérer le titre et la vignette du bien.',
      });
    }
    if (link.kind !== 'tour') return res.status(400).json({error: 'Colle le lien public de la visite Giraffe360 (tour.giraffe360.com/…).'});
    const {response} = await safeFetch(link.url, {accept: 'text/html', timeout: 12000});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const html = (await response.text()).slice(0, 512 * 1024);
    const meta = giraffeTourMeta(html);
    return res.status(200).json({
      kind: 'tour', tourId: link.tourId, url: link.url, ...meta,
      limits: 'Panoramas, photos et plans pleine résolution, superficies et liaisons détaillées : à exporter depuis le tableau de bord Giraffe360 connecté (ou via l’API Content Studio Plus), puis à déposer au récapitulatif.',
    });
  } catch (err) {
    return res.status(502).json({error: 'Lecture du lien Giraffe360 impossible : ' + String(err?.message || err)});
  }
}
