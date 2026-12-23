/* GET /api/agent/health — état et capacités de l'API agent (clé requise). Voir docs/api-agent.md.
 * NovaAI TEST réutilise explicitement cette fonction pour respecter les 12 fonctions Hobby.
 * Sans le sélecteur exact, le comportement historique reste inchangé. */
import {agentRoute} from '../_agent.js';
import novaAI from '../_novaai-test.js';
export const config = {maxDuration: 120};
export function createHealthRoute({original=agentRoute('GET', 'health'),novaAIHandler=novaAI}={}) {
  return (req,res)=>req.query?.['novaai-test']==='1'?novaAIHandler(req,res):original(req,res);
}
export default createHealthRoute();
