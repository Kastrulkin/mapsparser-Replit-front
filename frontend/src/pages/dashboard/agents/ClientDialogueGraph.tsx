import type { Language } from '@/i18n/LanguageContext.logic';
import { clientDialogueCopy, clientDialogueNotes, clientDialogueStageLabels, clientDialogueStages, clientDialogueTransitionLabels } from './clientDialogueCopy';
import { Button } from '@/components/ui/button';
import { useEffect, useRef, useState } from 'react';
import { AgentWorkflowGraph } from './workflow-graph';
import { newAuth } from '@/lib/auth_new';

type StateNode={id:string;label:string;x:number;y:number;reachable:boolean};
type Transition={id:string;source:string;target:string;label:string};
type Visit={id:string;from:string;to:string;at:string};
type Snapshot={graph:{nodes:StateNode[];edges:Transition[];rules?:Array<{id:string;label:string;target:string}>};current_state:string|null;is_agent_paused?:boolean;history:Visit[];history_note:string};
const defaultHeaders=():Record<string,string>=>{const token=newAuth.getToken();return token?{Authorization:'Bearer '+token}:{};};
export function ClientDialogueGraph({businessId,conversationId,headers=defaultHeaders,language='ru'}:{businessId:string;conversationId?:string|null;headers?:()=>Record<string,string>;language?:Language}) {
 const [loadingLabel, errorLabel, region, heading, current, overviewHint, showTransitions, focused, overviewLabel, history, emptyHistory] = clientDialogueCopy[language];
 const [paused, visitedLabel, reserved, graphNote, historyNote, cappedHistory] = clientDialogueNotes[language];
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);const [error,setError]=useState(false);const [focus,setFocus]=useState('');const [overview,setOverview]=useState(false);
 const revision=useRef(0);
 useEffect(()=>{
  const version=++revision.current;let active=true;setSnapshot(null);setError(false);setFocus('');setOverview(false);
  const load=async()=>{try{
   const response=await fetch('/api/business/'+businessId+'/client-dialogue-graph'+(conversationId?'?conversation_id='+encodeURIComponent(conversationId):''),{headers:headers()});
   if(!response.ok)throw new Error(`Request failed (${response.status})`);
   const result=await response.json();
   if(!Array.isArray(result.graph?.nodes)||!Array.isArray(result.graph?.edges))throw new Error('Invalid dialogue graph');
   if(active&&revision.current===version){setSnapshot(result);setError(false);}
  }catch{if(active&&revision.current===version)setError(true);}};
  void load();const timer=setInterval(()=>void load(),15000);return()=>{active=false;clearInterval(timer);};
 },[businessId,conversationId,headers]);
 if(error)return <p role="alert" className="text-destructive">{errorLabel}</p>;
 if(!snapshot)return <p role="status">{loadingLabel}</p>;
 const stageLabels = clientDialogueStageLabels[language];
 const name = (id: string) => stageLabels[clientDialogueStages.indexOf(id)] ?? snapshot.graph.nodes.find(node => node.id === id)?.label ?? id;
 const [humanHelp, booking, thanks, greeting, question, service, clarify, missingCrm, accepted, closed, conditions] = clientDialogueTransitionLabels[language];
 const rules: Record<string, string> = { human_help: humanHelp, booking, thanks, greeting, question };
 // The API joins multiple conditions for the same pair of stages into a single label.
 const conditionsByLabel = new Map([
   ['Просьба человека, жалоба или безопасность', humanHelp],
   ['Запись, перенос или отмена', booking],
   ['Благодарность или прощание', thanks],
   ['Приветствие', greeting],
   ['Цена, длительность или ход процедуры', question],
   ['Определена тема услуги', service],
   ['Нужно уточнение', clarify],
   ['CRM не подключена', missingCrm],
   ['Сотрудник принял', accepted],
   ['Сотрудник завершил', closed],
 ]);
 const edgeLabel = (label: string) => label.split(' / ').map(condition => conditionsByLabel.get(condition) ?? condition).join(' / ');
 const selected=focus || snapshot.current_state || 'greeting';
 const visited=new Set(snapshot.history.flatMap(item=>[item.from,item.to]));
 const edges=snapshot.graph.edges.filter(edge=>(edge.source===selected && !(snapshot.is_agent_paused && selected===snapshot.current_state && !['waiting_for_staff','human_active'].includes(selected))) || ['booking_request','waiting_for_staff','human_active'].includes(edge.source) || snapshot.history.some(item=>item.from===edge.source&&item.to===edge.target));
 return <section aria-label={region} className="space-y-3 rounded-lg border p-4">
  <h3 className="font-semibold">{heading}</h3>
  {snapshot.is_agent_paused&&<p className="text-sm">{paused}</p>}
  <p>{snapshot.current_state?`${current}: ${name(snapshot.current_state)}`:overviewHint}</p>
  <label className="block text-sm">{showTransitions}<select className="ml-2 rounded-md border bg-background p-2" value={selected} onChange={event=>{setFocus(event.target.value);setOverview(false);}}>{snapshot.graph.nodes.map(node=><option key={node.id} value={node.id}>{name(node.id)}</option>)}</select></label>
  <div className="flex gap-2"><Button variant={overview?'outline':'default'} onClick={()=>setOverview(false)}>{focused}</Button><Button variant={overview?'default':'outline'} onClick={()=>setOverview(true)}>{overviewLabel}</Button></div>
  <AgentWorkflowGraph language={language} key={selected+':'+overview} focusNodeIds={overview?undefined:[selected]} steps={[]} graphNodes={snapshot.graph.nodes.map(node=>({id:node.id,position:{x:node.x,y:node.y},data:{label:<div className={'rounded-lg border p-3 '+(node.id===snapshot.current_state?'bg-primary text-primary-foreground':visited.has(node.id)?'bg-accent text-accent-foreground':'bg-background text-foreground')}><strong>{name(node.id)}</strong><div className="text-xs">{node.id===snapshot.current_state?current:visited.has(node.id)?visitedLabel:!node.reachable?reserved:''}</div></div>},style:{width:220,border:0,padding:0,background:'transparent'},draggable:false}))} graphEdges={edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,label:edgeLabel(edge.label),animated:edge.source===snapshot.current_state,style:{strokeWidth:snapshot.history.some(item=>item.from===edge.source&&item.to===edge.target)?3:1}}))}/>
  <p className="text-sm text-muted-foreground">{graphNote}</p>
  <details><summary className="cursor-pointer text-sm">{conditions}</summary><ol className="list-decimal space-y-1 pl-5 text-sm">{snapshot.graph.rules?.map(rule=><li key={rule.id}>{rules[rule.id] ?? rule.label} → {name(rule.target)}</li>)}</ol></details>
  <h4 className="font-medium">{history}</h4>
  {snapshot.history.length?<ol className="space-y-1 text-sm">{snapshot.history.map(item=><li key={item.id}>{new Date(item.at).toLocaleString(language === 'ha' ? 'ha-NG' : language)} · {name(item.from)} → {name(item.to)}</li>)}</ol>:<p className="text-sm">{emptyHistory}</p>}
  <p className="text-xs text-muted-foreground">{snapshot.history_note?.startsWith('Показаны последние 500 переходов.') ? cappedHistory : historyNote}</p>
 </section>;
}
