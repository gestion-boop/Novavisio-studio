/* GET /api/agent/health — état et capacités de l'API agent (clé requise). */
import {agentRoute} from '../_agent.js';
import pilotOwner from '../_novaai-pilot-owner.js';
export const config={maxDuration:15};
export function createHealthRoute({original=agentRoute('GET','health'),pilot=pilotOwner}={}){
 return (req,res)=>req.query?.['novaai-pilot']==='1'?pilot(req,res):original(req,res);
}
export default createHealthRoute();
