/* GET /api/agent/projects?limit=50&offset=0 — projets de Syl, métadonnées seulement. */
import {agentRoute} from '../_agent.js';
export const config = {maxDuration: 30};
export default agentRoute('GET', 'listProjects');
