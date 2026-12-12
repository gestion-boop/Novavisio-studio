/* POST /api/agent/prepare — prépare un brouillon de visite depuis le site du client :
 * fiche client, logo, charte graphique, intro et menus, sans publication. */
import {agentRoute} from '../_agent.js';
export const config = {maxDuration: 60};
export default agentRoute('POST', 'prepareFromSite');
