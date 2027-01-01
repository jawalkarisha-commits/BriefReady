import { useEffect, useMemo, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { validateProject } from './services/validationService.js'

const statusStyles = {
  confirmed: {
    border: 'border-emerald-300',
    background: 'bg-emerald-50',
    label: 'Confirmed',
    dot: '#10b981',
  },
  unresolved: {
    border: 'border-amber-300',
    background: 'bg-amber-50',
    label: 'Unresolved',
    dot: '#f59e0b',
  },
  dependency: {
    border: 'border-violet-300',
    background: 'bg-violet-50',
    label: 'Prerequisite',
    dot: '#8b5cf6',
  },
  project: {
    border: 'border-slate-700',
    background: 'bg-[#171738]',
    label: 'Project context',
    dot: '#27275a',
  },
}

function RequirementNode({ data }) {
  const style = statusStyles[data.status] || statusStyles.unresolved
  const isProject = data.status === 'project'

  return (
    <div className={`relative w-56 rounded-2xl border px-3.5 py-3 shadow-lg shadow-slate-900/5 transition ${style.border} ${style.background} ${isProject ? 'text-white' : 'text-slate-900'}`}>
      <Handle id="top" type="target" position={Position.Top} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <Handle id="left" type="target" position={Position.Left} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <Handle id="right" type="source" position={Position.Right} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 shrink-0 rounded-full ${isProject ? 'bg-lime-300' : ''}`} style={isProject ? undefined : { backgroundColor: style.dot }} />
        <span className={`text-[9px] font-bold uppercase tracking-[0.14em] ${isProject ? 'text-violet-200' : 'text-slate-500'}`}>
          {data.kind || style.label}
        </span>
      </div>
      <p className="mt-2 text-xs font-bold leading-5">{data.label}</p>
      <p className={`mt-1 line-clamp-2 text-[10px] leading-4 ${isProject ? 'text-slate-300' : 'text-slate-500'}`}>
        {data.detail}
      </p>
    </div>
  )
}

const nodeTypes = { requirement: RequirementNode }

function BriefyAvatar() {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#171738] text-[10px] font-black tracking-wide text-lime-200">
      BR
      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
    </span>
  )
}

function DemoModeNotice({ validation }) {
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-950 sm:px-5">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black">i</span>
      <div>
        <p className="text-sm font-bold">Backend dependency and conflict checks</p>
        <p className="mt-1 text-xs leading-5 text-amber-900/80">
          These deterministic checks use the analyzed requirements and may miss relationships. Review the results with the project team.
          {validation?.fallbackReason ? ` ${validation.fallbackReason}` : ''}
        </p>
      </div>
    </aside>
  )
}

function WorkflowProgress() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:w-64">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">Project workflow</span>
        <span className="font-medium text-slate-400">Step 4 of 5</span>
      </div>
      <div
        role="progressbar"
        aria-label="Project workflow progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={80}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500" />
      </div>
      <p className="mt-2 text-[11px] text-slate-400">Dependency and conflict check</p>
    </div>
  )
}

function SummaryCard({ label, value, tone, helper }) {
  return (
    <article className={`rounded-2xl border p-4 ${tone}`}>
      <p className="text-xs font-semibold">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] leading-4 opacity-75">{helper}</p>
    </article>
  )
}

function buildGraph(validation) {
  const rootId = 'project-context'
  const nodes = [{
    id: rootId,
    type: 'requirement',
    position: { x: 310, y: 0 },
    data: {
      label: 'Project scope',
      detail: 'The current project and its recorded client requirements.',
      status: 'project',
      kind: 'Project context',
    },
  }]

  validation.requirements.forEach((requirement, index) => {
    const column = index % 2
    const row = Math.floor(index / 2)
    nodes.push({
      id: requirement.id,
      type: 'requirement',
      position: { x: column === 0 ? 20 : 350, y: 150 + row * 150 },
      data: {
        label: requirement.title,
        detail: requirement.detail,
        status: requirement.status,
        kind: requirement.status === 'confirmed' ? 'Confirmed requirement' : 'Open question',
        source: requirement.source,
        evidence: requirement.evidence,
      },
    })
  })

  const existingNodeIds = new Set(nodes.map(node => node.id))
  validation.dependencies.forEach((dependency, index) => {
    if (existingNodeIds.has(dependency.prerequisiteId)) return
    existingNodeIds.add(dependency.prerequisiteId)
    nodes.push({
      id: dependency.prerequisiteId,
      type: 'requirement',
      position: { x: 700, y: 150 + index * 170 },
      data: {
        label: dependency.prerequisiteTitle,
        detail: dependency.explanation,
        status: 'dependency',
        kind: dependency.category,
        source: dependency.source,
        affectedFeatures: dependency.affectedFeatures,
      },
    })
  })

  const edges = validation.requirements.map(requirement => ({
    id: `scope:${requirement.id}`,
    source: rootId,
    sourceHandle: 'bottom',
    target: requirement.id,
    targetHandle: 'top',
    label: 'includes',
    type: 'smoothstep',
    style: { stroke: '#c4b5fd', strokeWidth: 1.5 },
    labelStyle: { fill: '#7c3aed', fontSize: 9, fontWeight: 600 },
    labelBgStyle: { fill: '#fff', fillOpacity: 0.9 },
  }))

  validation.dependencies.forEach(dependency => {
    edges.push({
      id: dependency.id,
      source: dependency.dependentRequirementId,
      sourceHandle: 'right',
      target: dependency.prerequisiteId,
      targetHandle: 'left',
      label: 'depends on',
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#8b5cf6', strokeWidth: 2 },
      labelStyle: { fill: '#6d28d9', fontSize: 9, fontWeight: 700 },
      labelBgStyle: { fill: '#fff', fillOpacity: 0.95 },
    })
  })

  return { nodes, edges }
}

function GraphPanel({ validation }) {
  const { nodes, edges } = useMemo(() => buildGraph(validation), [validation])
  const [selectedId, setSelectedId] = useState('project-context')
  const selectedNode = nodes.find(node => node.id === selectedId) || nodes[0]
  const selectedData = selectedNode.data

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">Interactive map</p>
          <h2 className="mt-1 text-base font-bold text-slate-950">Requirement dependency graph</h2>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-500">
          {[
            ['bg-emerald-400', 'Confirmed'],
            ['bg-amber-400', 'Unresolved'],
            ['bg-violet-500', 'Prerequisite'],
          ].map(([color, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${color}`} />{label}
            </span>
          ))}
        </div>
      </div>
      <div className="h-[460px] bg-[#fafaff] sm:h-[540px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) => setSelectedId(node.id)}
          fitView
          fitViewOptions={{ padding: 0.18, maxZoom: 0.9 }}
          minZoom={0.25}
          maxZoom={1.5}
          nodesConnectable={false}
          elementsSelectable
          panOnDrag
          aria-label="Interactive requirement dependency graph"
        >
          <Background color="#e2e8f0" gap={20} size={1} />
          <Controls showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={node => statusStyles[node.data.status]?.dot || '#94a3b8'}
            maskColor="rgba(248, 250, 252, 0.7)"
          />
        </ReactFlow>
      </div>
      <div className="border-t border-slate-100 bg-white px-4 py-4 sm:px-5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Selected node</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">{selectedData.label}</h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">{selectedData.detail}</p>
            {selectedData.source && (
              <p className="mt-2 text-[10px] font-medium text-slate-400">Source: {selectedData.source}</p>
            )}
            {selectedData.evidence && (
              <blockquote className="mt-2 border-l-2 border-violet-300 pl-2 text-[11px] italic text-slate-500">
                “{selectedData.evidence}”
              </blockquote>
            )}
            {selectedData.affectedFeatures && (
              <p className="mt-2 text-[10px] text-slate-500">
                Affects: {selectedData.affectedFeatures.join(', ')}
              </p>
            )}
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
            {selectedData.kind || statusStyles[selectedData.status]?.label}
          </span>
        </div>
      </div>
    </section>
  )
}

function DependencyList({ dependencies }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Detected relationships</p>
          <h2 className="mt-1 text-base font-bold text-slate-950">Dependencies</h2>
        </div>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">{dependencies.length}</span>
      </div>
      {dependencies.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">
          No dependency rule matched the current demo input. This does not mean the project has no dependencies.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {dependencies.map(dependency => (
            <li key={dependency.id} className="rounded-xl border border-violet-100 bg-violet-50/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-violet-950">{dependency.dependentTitle} depends on {dependency.prerequisiteTitle}</p>
                <span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-violet-700">{dependency.category}</span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-600">{dependency.explanation}</p>
              <p className="mt-2 text-[10px] text-slate-500">Affected features: {dependency.affectedFeatures.join(', ')}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ConflictCard({ conflict, decision, onDecision }) {
  const [resolution, setResolution] = useState(decision?.resolution || '')
  const isConfirmed = decision?.status === 'confirmed'
  const needsClarification = decision?.status === 'needs-clarification'

  return (
    <article className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-800">Potential conflict</span>
          <h3 className="mt-3 text-sm font-bold text-slate-950">{conflict.title}</h3>
        </div>
        {isConfirmed && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">Resolution confirmed</span>}
        {needsClarification && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">Clarification requested</span>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {[conflict.first, conflict.second].map((item, index) => (
          <div key={`${item.source}-${index}`} className="rounded-xl bg-rose-50/70 p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-rose-700">Statement {index + 1}</p>
            <p className="mt-1 text-xs font-semibold leading-5 text-slate-800">“{item.text}”</p>
            <p className="mt-1 text-[10px] text-slate-500">Source: {item.source}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-600">{conflict.explanation}</p>
      <label className="mt-4 block text-xs font-semibold text-slate-700">
        Suggested resolution
        <select
          value={resolution}
          onChange={event => setResolution(event.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
        >
          <option value="">Choose a resolution to review</option>
          {conflict.resolutions.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!resolution}
          onClick={() => onDecision(conflict.id, { status: 'confirmed', resolution })}
          className="rounded-xl bg-violet-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Confirm resolution
        </button>
        <button
          type="button"
          onClick={() => onDecision(conflict.id, { status: 'needs-clarification', resolution: '' })}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50"
        >
          Request clarification
        </button>
      </div>
      {isConfirmed && decision.resolution && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-5 text-emerald-900">
          Client-selected resolution: {decision.resolution}
        </p>
      )}
      {needsClarification && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-900">
          This conflict remains unresolved and is marked for a follow-up with the client.
        </p>
      )}
    </article>
  )
}

function ConflictSection({ conflicts, decisions, onDecision }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Consistency review</p>
          <h2 className="mt-1 text-lg font-bold text-slate-950">Conflict detection</h2>
        </div>
        <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">{conflicts.length} detected</span>
      </div>
      {conflicts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-500 shadow-sm sm:p-5">
          No direct contradiction matched the current backend checks. This is not a guarantee that the brief contains no conflicts.
        </div>
      ) : (
        conflicts.map(conflict => (
          <ConflictCard
            key={conflict.id}
            conflict={conflict}
            decision={decisions[conflict.id]}
            onDecision={onDecision}
          />
        ))
      )}
    </section>
  )
}

function InsightsPanel({ insights }) {
  return (
    <aside className="rounded-2xl border border-violet-200 bg-gradient-to-b from-white to-violet-50/70 p-4 shadow-sm sm:p-5 xl:sticky xl:top-24">
      <div className="flex items-center gap-3 border-b border-violet-100 pb-4">
        <BriefyAvatar />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-slate-950">Briefy’s Insights</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Online
            </span>
          </div>
          <p className="mt-1 text-[10px] text-slate-500">BR workflow guide · backend checks</p>
        </div>
      </div>
      <ul className="mt-4 space-y-3">
        {insights.map(insight => (
          <li key={insight.id} className="rounded-xl border border-white bg-white/90 p-3 shadow-sm">
            <div className="flex items-start gap-2">
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9px] font-black ${
                insight.kind === 'conflict' ? 'bg-rose-100 text-rose-700' : insight.kind === 'dependency' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600'
              }`}>
                {insight.kind === 'conflict' ? '!' : insight.kind === 'dependency' ? '↗' : 'i'}
              </span>
              <div>
                <p className="text-xs font-bold leading-5 text-slate-800">{insight.title}</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-600">{insight.detail}</p>
                <p className="mt-2 text-[9px] font-medium text-slate-400">{insight.source}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-xl border border-violet-100 bg-white/75 px-3 py-2.5 text-[10px] leading-5 text-slate-500">
        Briefy is shown with the same BR identity used in the clarification chat. These insights are suggestions, not verified project facts.
      </p>
    </aside>
  )
}

function LoadingState() {
  return (
    <section role="status" aria-live="polite" className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-violet-100 border-t-violet-600" />
      <h2 className="mt-5 font-semibold text-slate-900">Preparing dependency and conflict checks</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Checking analyzed requirements and their saved relationships through the backend.</p>
    </section>
  )
}

function ErrorState({ message, onRetry, onBack }) {
  return (
    <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
      <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
        <h2 className="font-bold">We couldn’t prepare the validation</h2>
        <p className="mt-1 leading-6">{message}</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={onRetry} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700">
          Try again
        </button>
        <button type="button" onClick={onBack} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          Back to clarification
        </button>
      </div>
    </section>
  )
}

export default function DependencyConflictPage({
  project,
  analysis,
  answers,
  decisions,
  onDecision,
  onValidationReady,
  onBackToClarification,
  onContinueToFinalBrief,
}) {
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)
  const requestKey = JSON.stringify([project, analysis, answers, retry])

  useEffect(() => {
    let active = true
    validateProject(project, analysis, answers)
      .then(validation => {
        if (active) {
          setResult({ key: requestKey, status: 'ready', validation, error: '' })
          onValidationReady(validation)
        }
      })
      .catch(error => {
        if (active) setResult({
          key: requestKey,
          status: 'error',
          validation: null,
          error: error instanceof Error ? error.message : 'An unexpected validation error occurred.',
        })
      })
    return () => {
      active = false
    }
  }, [project, analysis, answers, retry, requestKey, onValidationReady])

  const currentResult = result?.key === requestKey ? result : { status: 'loading' }
  if (currentResult.status === 'loading') return <LoadingState />
  if (currentResult.status === 'error') {
    return (
      <ErrorState
        message={currentResult.error}
        onRetry={() => setRetry(current => current + 1)}
        onBack={onBackToClarification}
      />
    )
  }

  const validation = currentResult.validation
  const unresolvedConflicts = validation.conflicts.filter(conflict => decisions[conflict.id]?.status !== 'confirmed').length
  const unresolvedCount = validation.counts.unresolvedIssues - validation.counts.conflictsDetected + unresolvedConflicts

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Dependency &amp; Conflict Check</h1>
          <p className="mt-2 break-words text-sm leading-6 text-slate-500">
            Reviewing <span className="font-semibold text-slate-700">{project.name}</span> and the answers captured so far.
          </p>
        </div>
        <WorkflowProgress />
      </div>

      <DemoModeNotice validation={validation} />

      <section aria-label="Validation summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Requirements checked" value={validation.counts.requirementsChecked} helper="From analysis and clarifications" tone="border-slate-200 bg-white text-slate-900" />
        <SummaryCard label="Dependencies identified" value={validation.counts.dependenciesIdentified} helper="Matched demo prerequisites" tone="border-violet-200 bg-violet-50 text-violet-900" />
        <SummaryCard label="Conflicts detected" value={validation.counts.conflictsDetected} helper="Potential contradictions" tone="border-rose-200 bg-rose-50 text-rose-900" />
        <SummaryCard label="Unresolved issues" value={Math.max(0, unresolvedCount)} helper="Open items and unresolved conflicts" tone="border-amber-200 bg-amber-50 text-amber-900" />
        <SummaryCard label="Validation status" value="Demo" helper="Human review required" tone="border-indigo-200 bg-indigo-50 text-indigo-900" />
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.65fr)]">
        <div className="space-y-5">
          <GraphPanel validation={validation} />
          <DependencyList dependencies={validation.dependencies} />
        </div>
        <InsightsPanel insights={validation.insights} />
      </section>

      <ConflictSection conflicts={validation.conflicts} decisions={decisions} onDecision={onDecision} />

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToClarification}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800"
        >
          Back to Adaptive Clarification
        </button>
        <button
          type="button"
          onClick={onContinueToFinalBrief}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-600/15 transition hover:-translate-y-0.5 hover:bg-violet-700"
        >
          Continue to Final Project Brief <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  )
}
