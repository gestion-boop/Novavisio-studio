/* Import Giraffe360 (Immosphera) : logique pure partagée navigateur/serveur.
 * Lien public tour.giraffe360.com/<id> : titre, vignette et dossier de stockage
 * sont publics dans la page. Les panoramas/photos/plans pleine résolution et les
 * superficies détaillées restent derrière le tableau de bord connecté ou l'API
 * Giraffe (Content Studio Plus) : on ne contourne aucune authentification. */

export function parseGiraffeLink(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  let url;
  try { url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value); } catch { return null; }
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'tour.giraffe360.com' && parts[0]) {
    return {kind: 'tour', tourId: parts[0], url: 'https://tour.giraffe360.com/' + parts[0]};
  }
  if (host === 'dashboard.giraffe360.com') {
    const idx = parts.indexOf('projects');
    const projectId = idx >= 0 ? parts[idx + 1] : '';
    const workspace = idx > 0 ? parts[idx - 1] : '';
    return {kind: 'dashboard', projectId: projectId || '', workspace: workspace || '', url: url.href};
  }
  if (host.endsWith('.giraffe360.com') || host === 'giraffe360.com') {
    return {kind: 'other', url: url.href};
  }
  return null;
}

const decode = (s) => String(s || '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

/** Métadonnées publiques d'une page visite Giraffe360 (titre, vignette, stockage). */
export function giraffeTourMeta(html) {
  const text = String(html || '');
  const meta = (prop) => {
    const m = new RegExp('<meta[^>]+property=["\']' + prop + '["\'][^>]+content=["\']([^"\']*)["\']', 'i').exec(text)
      || new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]+property=["\']' + prop + '["\']', 'i').exec(text);
    return m ? decode(m[1]) : '';
  };
  const titleTag = /<title>([^<]*)<\/title>/i.exec(text);
  const base = /<base[^>]+href=["']([^"']+)["']/i.exec(text);
  const storageBase = base ? decode(base[1]) : '';
  const storageMatch = /storage\.giraffe360\.com\/([^/]+)\/([a-z0-9]+)\//i.exec(storageBase);
  return {
    title: meta('og:title') || decode(titleTag?.[1] || ''),
    thumbnailUrl: meta('og:image'),
    storageBase,
    workspace: storageMatch?.[1] || '',
    projectId: storageMatch?.[2] || '',
    protectedTour: /data-protected=["']true["']/i.test(text),
  };
}

/** Sphères de navigation demandées par Sylvain : halo jaune, légère respiration. */
export const GIRAFFE_SPHERE_STYLE = {
  sphere: true,
  iconSize: 72,
  sphereRimColor: '#ffd23f',
  sphereRimIntensity: 85,
  sphereZoom: 25,
  sphereBounce: 35,
  sphereRipple: 45,
};

/**
 * Liaisons automatiques entre panoramas importés, dans l'ordre d'import :
 * chaque panorama reçoit une sphère vers le suivant et une vers le précédent,
 * avec le nom de la destination (affiché sous la sphère). Positions de départ
 * propres, à ajuster dans l'éditeur une fois les pièces renommées sur le plan.
 */
export function giraffeSphereHotspots(scenes) {
  const list = Array.isArray(scenes) ? scenes : [];
  return list.map((scene, index) => {
    const hotspots = [];
    const next = list[index + 1];
    const prev = list[index - 1];
    if (next) hotspots.push({
      id: scene.id + '-vers-' + next.id, type: 'navigation',
      title: next.name || 'Panorama suivant', text: '', target: next.id,
      yaw: 0, pitch: -0.18, ...GIRAFFE_SPHERE_STYLE,
    });
    if (prev) hotspots.push({
      id: scene.id + '-vers-' + prev.id, type: 'navigation',
      title: prev.name || 'Panorama précédent', text: '', target: prev.id,
      yaw: Math.PI, pitch: -0.18, ...GIRAFFE_SPHERE_STYLE,
    });
    return hotspots;
  });
}
