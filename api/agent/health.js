/* GET /api/agent/health — état et capacités de l'API agent (clé requise). */
import {agentRoute} from '../_agent.js';
import pilotOwner from '../_novaai-pilot-owner.js';
import novaAIProd from '../_novaai-prod.js';
import novaAIMemory from '../_novaai-memory.js';
export const config={maxDuration:45};
export function createHealthRoute({original=agentRoute('GET','health'),pilot=pilotOwner,prod=novaAIProd,memory=novaAIMemory}={}){
 return (req,res)=>req.query?.['novaai-memory']==='1'?memory(req,res):req.query?.['novaai-prod']==='1'?prod(req,res):req.query?.['novaai-pilot']==='1'?pilot(req,res):original(req,res);
}
export default createHealthRoute();
