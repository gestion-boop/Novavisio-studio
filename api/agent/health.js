/* GET /api/agent/health — état et capacités de l'API agent (clé requise). Voir docs/api-agent.md. */
import {agentRoute} from '../_agent.js';
export const config = {maxDuration: 15};
export default agentRoute('GET', 'health');
