/* GET /api/agent/projects/:id — résumé d'un projet (structure, fiche client, charte, intro). */
import {agentRoute} from '../../_agent.js';
export const config = {maxDuration: 30};
export default agentRoute('GET', 'getProject');
