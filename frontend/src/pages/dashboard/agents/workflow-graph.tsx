import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import type { Language } from '@/i18n/LanguageContext.logic';
import { workflowGraphCopy, workflowStepCopy } from './workflowGraphCopy';
import { useEffect, useMemo } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  useNodesInitialized,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { cn } from '@/lib/utils';
import type { AgentExecutionContractStep } from './types';

type WorkflowGraphProps = {
  steps: AgentExecutionContractStep[];
  graphNodes?: Node[];
  graphEdges?: Edge[];
  focusNodeIds?: string[];
  language?: Language;
};

const GraphInitialFocus = ({ ids }: { ids: string[] }) => {
  const initialized = useNodesInitialized();
  const { fitView } = useReactFlow();
  const key = ids.join('|');
  useEffect(() => {
    if (initialized && key) void fitView({ nodes: key.split('|').map(id => ({ id })), padding: 0.25, minZoom: 0.7, maxZoom: 1.4 });
  }, [initialized, key, fitView]);
  return null;
};

const stepTone = (step: AgentExecutionContractStep) => {
  if (step.requires_approval || step.step_type === 'approval') {
    return 'bg-amber-50 text-amber-950 ring-amber-200';
  }
  if (step.step_type === 'capability') {
    return 'bg-sky-50 text-sky-950 ring-sky-200';
  }
  return 'bg-white text-slate-950 ring-slate-200';
};

const WorkflowStepNode = ({ step, index, language }: {
  step: AgentExecutionContractStep;
  index: number;
  language: Language;
}) => {
  const [stepTemplate, approval, action, preparation] = workflowStepCopy[language];
  const stepNumber = stepTemplate.replace('{n}', localizedNumberFormat(language).format(index + 1));
  const kind = step.requires_approval || step.step_type === 'approval'
    ? approval
    : step.step_type === 'capability' ? action : preparation;

  return (
    <div className={cn('w-56 rounded-2xl p-3 shadow-[0_12px_28px_rgba(15,23,42,0.08)] ring-1', stepTone(step))}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{stepNumber}</span>
        <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium ring-1 ring-current/10">
          {kind}
        </span>
      </div>
      <div className="mt-2 text-sm font-semibold leading-5 [text-wrap:pretty]">{step.title || stepNumber}</div>
    </div>
  );
};

export const AgentWorkflowGraph = ({ steps, graphNodes, graphEdges, focusNodeIds, language = 'ru' }: WorkflowGraphProps) => {
  const [controls, zoomIn, zoomOut, fitView, panHint, zoomHint] = workflowGraphCopy[language];
  const nodes = useMemo<Node[]>(
    () => steps.map((step, index) => ({
      id: step.key || `step-${index}`,
      position: { x: index * 280, y: index % 2 === 0 ? 24 : 138 },
      data: { label: <WorkflowStepNode step={step} index={index} language={language} /> },
      style: { width: 224, border: 0, padding: 0, background: 'transparent' },
      draggable: false,
      selectable: true,
    })),
    [steps, language],
  );
  const edges = useMemo<Edge[]>(
    () => steps.slice(0, -1).map((step, index) => ({
      id: `${step.key || index}-${steps[index + 1].key || index + 1}`,
      source: step.key || `step-${index}`,
      target: steps[index + 1].key || `step-${index + 1}`,
      markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      animated: false,
    })),
    [steps],
  );

  if (!steps.length && !graphNodes?.length) return null;

  return (
    <div className="overflow-hidden rounded-3xl bg-slate-50 p-2 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]">
      <div className="h-[360px] overflow-hidden rounded-2xl bg-white">
        <ReactFlow
          ariaLabelConfig={{
            'controls.ariaLabel': controls,
            'controls.zoomIn.ariaLabel': zoomIn,
            'controls.zoomOut.ariaLabel': zoomOut,
            'controls.fitView.ariaLabel': fitView,
          }}
          nodes={graphNodes || nodes}
          edges={graphEdges ? graphEdges.map(edge=>({...edge,markerEnd:{type:MarkerType.ArrowClosed}})) : edges}
          fitView
          fitViewOptions={{ padding: 0.18, ...(focusNodeIds?.length ? {nodes:focusNodeIds.map(id=>({id}))} : {}) }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          minZoom={0.35}
          maxZoom={1.4}
          proOptions={{ hideAttribution: true }}
        >
          {focusNodeIds?.length ? <GraphInitialFocus ids={focusNodeIds}/> : null}
          <Background gap={24} size={1} color="#e2e8f0" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>
      <div className="flex flex-wrap gap-3 px-3 py-2 text-xs text-slate-600">
        <span>{panHint}</span>
        <span className="text-slate-300">•</span>
        <span>{zoomHint}</span>
      </div>
    </div>
  );
};
