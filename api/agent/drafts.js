/* POST /api/agent/drafts — crée un brouillon de visite simple, sans site. */
import {agentRoute} from '../_agent.js';
export const config = {maxDuration: 30};
export default agentRoute('POST', 'createDraft');
