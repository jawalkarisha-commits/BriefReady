import { useMemo, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { diffWords, analyzeScopeChange } from './services/scopeImpact.js'

const impactStyles = {
  changed: { border: 'border-fuchsia-400', background: 'bg-[#171738]', dot: '#d946ef', text: 'text-white', label: 'Proposed change' },
  direct: { border: 'border-violet-300', background: 'bg-violet-50', dot: '#8b5cf6', text: 'text-slate-950', label: 'Direct impact' },
  indirect: { border: 'border-amber-300', background: 'bg-amber-50', dot: '#f59e0b', text: 'text-slate-950', label: 'Indirect impact' },
}

function BriefyAvatar() {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#171738] text-[10px] font-black tracking-wide text-lime-200">
      BR
      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
    </span>
  )
}

function ImpactNode({ data }) {
  const style = impactStyles[data.kind] || impactStyles.direct
  return (
    <div className={`relative w-56 rounded-2xl border px-3.5 py-3 shadow-lg shadow-slate-900/5 ${style.border} ${style.background} ${style.text}`}>
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-white !bg-violet-500" />
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: style.dot }} />
        <span className={`text-[9px] font-bold uppercase tracking-[0.14em] ${data.kind === 'changed' ? 'text-fuchsia-200' : 'text-slate-500'}`}>
          {style.label}
        </span>
      </div>
      <p className="mt-2 text-xs font-bold leading-5">{data.label}</p>
      <p className={`mt-1 line-clamp-2 text-[10px] leading-4 ${data.kind === 'changed' ? 'text-slate-300' : 'text-slate-500'}`}>
        {data.detail || 'No description provided.'}
      </p>
    </div>
  )
}

const nodeTypes = { impact: ImpactNode }

function getUniqueItems(document) {
  const seen = new Set()
  return document.sections.flatMap(section => section.items
    .filter(item => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .map(item => ({ ...item, sectionId: section.id, sectionTitle: section.title })))
}

function DiffText({ before, after, side }) {
  const chunks = diffWords(before, after)
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
      {chunks.map((chunk, index) => {
        if (chunk.type === 'same') return <span key={index}>{chunk.text}</span>
        if (side === 'before' && chunk.type === 'removed') {
          return <del key={index} className="rounded bg-rose-100 px-0.5 text-rose-800 decoration-rose-500">{chunk.text}</del>
        }
        if (side === 'after' && chunk.type === 'added') {
          return <ins key={index} className="rounded bg-emerald-100 px-0.5 text-emerald-900 no-underline">{chunk.text}</ins>
        }
        return null
      })}
    </p>
  )
}

function CompareCard({ title, value, before, after, side, highlight }) {
  return (
    <article className={`min-w-0 rounded-2xl border p-4 ${highlight ? 'border-violet-200 bg-white' : 'border-slate-200 bg-slate-50'}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{title}</h3>
        {highlight && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-bold text-violet-800">Proposed</span>}
      </div>
      {before !== undefined && after !== undefined
        ? <DiffText before={before} after={after} side={side} />
        : <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{value || '—'}</p>}
    </article>
  )
}

function SummaryCard({ label, value, helper, tone }) {
  return (
    <article className={`rounded-2xl border p-4 ${tone}`}>
      <p className="text-xs font-semibold">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] leading-4 opacity-75">{helper}</p>
    </article>
  )
}

function buildGraph(impact) {
  const changed = impact.changed
  const direct = impact.directlyAffected
  const indirect = [
    ...impact.indirectlyAffected,
    ...(impact.indirectDependencies || []).map(dependency => ({
      ...dependency,
      targetId: `indirect-dependency:${dependency.id}`,
      kind: 'indirect',
    })),
    ...(impact.affectedDependencies || []).map(dependency => ({
      ...dependency,
      targetId: `dependency:${dependency.id}`,
      kind: 'indirect',
      fromChange: true,
    })),
  ]
  const nodes = [{
    id: 'change',
    type: 'impact',
    position: { x: 0, y: Math.max(100, (direct.length + indirect.length) * 55) },
    data: { label: changed.title, detail: changed.detail, kind: 'changed' },
  }]
  const edges = []

  direct.forEach((item, index) => {
    const id = `direct:${item.targetId}`
    nodes.push({
      id,
      type: 'impact',
      position: { x: 340, y: index * 155 },
      data: { label: item.title, detail: item.reason, kind: 'direct' },
    })
    edges.push({
      id: `edge:change:${id}`,
      source: 'change',
      target: id,
      label: 'direct impact',
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#8b5cf6', strokeWidth: 2 },
      labelStyle: { fill: '#6d28d9', fontSize: 9, fontWeight: 700 },
      labelBgStyle: { fill: '#fff', fillOpacity: 0.95 },
    })
  })

  indirect.forEach((item, index) => {
    const id = `indirect:${item.targetId}`
    nodes.push({
      id,
      type: 'impact',
      position: { x: 700, y: index * 155 + 45 },
      data: { label: item.title, detail: item.reason, kind: 'indirect' },
    })
    const source = item.fromChange
      ? 'change'
      : item.viaId ? `direct:${item.viaId}` : 'change'
    edges.push({
      id: `edge:${source}:${id}`,
      source,
      target: id,
      label: item.fromChange ? 'existing dependency' : 'dependency path',
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '5 4' },
      labelStyle: { fill: '#92400e', fontSize: 9, fontWeight: 700 },
      labelBgStyle: { fill: '#fff', fillOpacity: 0.95 },
    })
  })

  return { nodes, edges }
}

function ImpactGraph({ impact }) {
  const { nodes, edges } = useMemo(() => buildGraph(impact), [impact])
  const [selectedId, setSelectedId] = useState('change')
  const selectedNode = nodes.find(node => node.id === selectedId) || nodes[0]
  const selectedKind = selectedNode.data.kind
  const selectedReason = selectedKind === 'changed'
    ? impact.changed.reason
    : [
      ...impact.directlyAffected,
      ...impact.indirectlyAffected,
      ...(impact.indirectDependencies || []),
      ...(impact.affectedDependencies || []),
    ]
      .find(item => item.title === selectedNode.data.label)?.reason

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">Interactive map</p>
          <h2 className="mt-1 text-base font-bold text-slate-950">Change impact graph</h2>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-500">
          {Object.entries(impactStyles).map(([key, style]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.dot }} />{style.label}
            </span>
          ))}
        </div>
      </div>
      <div className="h-[380px] bg-[#fafaff] sm:h-[460px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) => setSelectedId(node.id)}
          fitView
          fitViewOptions={{ padding: 0.2, maxZoom: 0.85 }}
          minZoom={0.25}
          maxZoom={1.5}
          nodesConnectable={false}
          elementsSelectable
          panOnDrag
          aria-label="Interactive proposed change impact graph"
        >
          <Background color="#e2e8f0" gap={20} size={1} />
          <Controls showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={node => impactStyles[node.data.kind]?.dot || '#94a3b8'}
            maskColor="rgba(248, 250, 252, 0.7)"
          />
        </ReactFlow>
      </div>
      <div className="border-t border-slate-100 px-4 py-4 sm:px-5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Selected node</p>
        <h3 className="mt-1 text-sm font-bold text-slate-900">{selectedNode.data.label}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-600">{selectedReason || selectedNode.data.detail}</p>
      </div>
    </section>
  )
}

function ImpactList({ title, items, emptyText, badge }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-800">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-2.5">
          {items.map(item => (
            <li key={item.id} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">{item.title}</p>
                {badge && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-900">{badge}</span>}
              </div>
              <p className="mt-1 text-[11px] leading-5 text-slate-600">{item.reason || item.detail}</p>
              {item.sectionTitle && <p className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{item.sectionTitle}</p>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-xs leading-5 text-slate-500">{emptyText}</p>}
    </section>
  )
}

function BriefyInsights({ change, impact }) {
  return (
    <aside className="rounded-2xl border border-violet-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-3">
        <BriefyAvatar />
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-950">Briefy&apos;s Impact Insights</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online · {impact.mode || 'demo'} mode
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
        <p className="text-[10px] font-bold uppercase tracking-wide text-amber-900">Demonstration analysis</p>
        <p className="mt-1 text-[10px] leading-4 text-amber-900/80">
          These are local term and dependency rules, not Gemini findings. Validate every suggested impact with the project team.
        </p>
      </div>
      <ul className="mt-4 space-y-3">
        {impact.insight.map((line, index) => (
          <li key={line} className="flex gap-2.5 text-xs leading-5 text-slate-600">
            <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-violet-100 text-[9px] font-bold text-violet-700">{index + 1}</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {impact.newDependencies.length > 0 && (
        <div className="mt-4 rounded-xl bg-violet-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-violet-900">Possible alternative</p>
          <p className="mt-1 text-[11px] leading-5 text-violet-900/80">
            Keep the dependency as an open decision until its provider, owner, and acceptance criteria are confirmed.
          </p>
        </div>
      )}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <p className="text-[10px] font-semibold text-slate-500">Proposal status</p>
        <p className="mt-1 text-xs font-bold text-slate-800">{change.status === 'accepted' ? 'Accepted and applied' : change.status === 'rejected' ? 'Rejected' : 'Awaiting your decision'}</p>
      </div>
    </aside>
  )
}

function ChangeStatus({ status }) {
  const styles = {
    pending: 'bg-amber-100 text-amber-900',
    accepted: 'bg-emerald-100 text-emerald-900',
    rejected: 'bg-rose-100 text-rose-900',
  }
  const label = { pending: 'Awaiting decision', accepted: 'Accepted', rejected: 'Rejected' }[status] || status
  return <span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>{label}</span>
}

function ConfirmDialog({ change, onCancel, onConfirm }) {
  if (!change) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-scope-change-title"
        className="w-full max-w-lg rounded-3xl border border-white/50 bg-white p-5 shadow-2xl sm:p-7"
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">Approval required</p>
        <h2 id="confirm-scope-change-title" className="mt-2 text-xl font-bold text-slate-950">Apply this change to the project brief?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This updates the working brief. The original source and evidence remain in its change history. You can still review the document before saving it.
        </p>
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-bold text-slate-900">{change.proposed.title}</p>
          <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-slate-600">{change.proposed.detail}</p>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Keep reviewing</button>
          <button type="button" onClick={onConfirm} className="rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-violet-700">Confirm and apply</button>
        </div>
      </section>
    </div>
  )
}

function createProposalId() {
  return `scope-change-${Date.now()}`
}

export default function ScopeImpactPage({
  projectId,
  analysis,
  answers,
  document,
  validation,
  changes,
  onProposeChange,
  onAcceptChange,
  onRejectChange,
  onBackToBrief,
}) {
  const existingItems = useMemo(() => getUniqueItems(document), [document])
  const [mode, setMode] = useState('modify')
  const [targetId, setTargetId] = useState(existingItems[0]?.id || '')
  const selectedItem = existingItems.find(item => item.id === targetId)
  const [newSectionId, setNewSectionId] = useState('functional')
  const [title, setTitle] = useState(selectedItem?.title || '')
  const [detail, setDetail] = useState(selectedItem?.detail || '')
  const [selectedChangeId, setSelectedChangeId] = useState('')
  const [confirming, setConfirming] = useState(null)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const proposal = useMemo(() => ({
    id: 'preview-change',
    mode,
    targetId: mode === 'modify' ? targetId : '',
    sectionId: mode === 'modify' ? selectedItem?.sectionId : newSectionId,
    original: mode === 'modify' && selectedItem ? { title: selectedItem.title, detail: selectedItem.detail } : { title: '', detail: '' },
    proposed: { title, detail },
  }), [mode, targetId, selectedItem, newSectionId, title, detail])
  const selectedChange = changes.find(change => change.id === selectedChangeId)
    || changes[0]
    || null

  const selectTarget = id => {
    const next = existingItems.find(item => item.id === id)
    setTargetId(id)
    setTitle(next?.title || '')
    setDetail(next?.detail || '')
    setFormError('')
  }

  const handleMode = nextMode => {
    setMode(nextMode)
    setFormError('')
    if (nextMode === 'modify') {
      const current = existingItems.find(item => item.id === targetId) || existingItems[0]
      setTargetId(current?.id || '')
      setTitle(current?.title || '')
      setDetail(current?.detail || '')
    } else {
      setTitle('')
      setDetail('')
    }
  }

  const submitProposal = async event => {
    event.preventDefault()
    if (isAnalyzing) return
    if (!title.trim() || !detail.trim()) {
      setFormError('Add a title and details before analyzing this change.')
      return
    }
    if (mode === 'modify' && !selectedItem) {
      setFormError('Choose an existing requirement to modify.')
      return
    }
    if (
      mode === 'modify'
      && title.trim() === selectedItem.title.trim()
      && detail.trim() === selectedItem.detail.trim()
    ) {
      setFormError('Make at least one change before submitting the proposal.')
      return
    }
    const id = createProposalId()
    setIsAnalyzing(true)
    try {
      const impact = await analyzeScopeChange(
        { ...proposal, id },
        document,
        validation,
        projectId,
        analysis,
        answers,
      )
      const record = {
        ...proposal,
        id,
        status: 'pending',
        createdAt: new Date().toISOString(),
        original: mode === 'modify' && selectedItem
          ? {
            title: selectedItem.title,
            detail: selectedItem.detail,
            status: selectedItem.status,
            source: selectedItem.source,
            evidence: selectedItem.evidence,
          }
          : { title: '', detail: '', status: 'Awaiting Confirmation', source: '', evidence: '' },
        impact,
      }
      onProposeChange(record)
      setSelectedChangeId(id)
      setNotice('Proposal added to change history. It has not changed the project brief.')
      setFormError('')
      if (mode === 'new') {
        setTitle('')
        setDetail('')
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not analyze this proposed change.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const activeImpact = selectedChange?.impact || null
  const openQuestionsCount = document.sections.find(section => section.id === 'open-questions')?.items.length || 0

  return (
    <div className="space-y-6">
      {confirming && (
        <ConfirmDialog
          change={confirming}
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            const applied = onAcceptChange(confirming.id)
            setNotice(applied
              ? 'Change accepted and applied to the working brief.'
              : 'This requirement is no longer available in the brief, so the change was not applied.')
            setConfirming(null)
          }}
        />
      )}

      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace · Change management</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Scope Impact Analysis</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Propose a change to <span className="font-semibold text-slate-700">{document.projectName}</span>, inspect its trace, then decide whether to apply it.
          </p>
        </div>
        <button type="button" onClick={onBackToBrief} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800">
          Back to Final Project Brief
        </button>
      </header>

      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
        <p className="font-bold">Demonstration impact analysis — not AI-generated</p>
        <p className="mt-1 text-amber-900/80">
          Impact links and dependency suggestions use local term-matching rules and saved demo dependencies. They are review prompts, not verified scope, schedule, cost, or delivery estimates.
        </p>
      </aside>

      {notice && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="rounded-md px-2 py-1 text-emerald-800 underline underline-offset-2">Dismiss</button>
        </div>
      )}

      <section aria-label="Change impact summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Affected requirements" value={activeImpact?.affectedRequirements.length || 0} helper={selectedChange?.mode === 'modify' ? 'Changed item plus direct/indirect matches' : 'Direct and indirect matches'} tone="border-violet-200 bg-violet-50 text-violet-950" />
        <SummaryCard label="Affected modules" value={activeImpact?.affectedModules.length || 0} helper="Sections touched by the change" tone="border-indigo-200 bg-indigo-50 text-indigo-950" />
        <SummaryCard label="New dependencies" value={activeImpact?.newDependencies.length || 0} helper="Unconfirmed demo suggestions" tone="border-fuchsia-200 bg-fuchsia-50 text-fuchsia-950" />
        <SummaryCard label="Affected deliverables" value={activeImpact?.affectedDeliverables.length || 0} helper="Existing deliverable entries" tone="border-sky-200 bg-sky-50 text-sky-950" />
        <SummaryCard label="Unresolved decisions" value={(activeImpact?.unresolvedDecisions || 0) + (selectedChange?.status === 'pending' ? 1 : 0)} helper={`${openQuestionsCount} open brief question${openQuestionsCount === 1 ? '' : 's'} in baseline`} tone="border-amber-200 bg-amber-50 text-amber-950" />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-violet-600">Change request</p>
          <h2 className="mt-1 text-lg font-bold text-slate-950">Compare original and proposed scope</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">The current brief stays unchanged until you explicitly accept a pending proposal.</p>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Change type">
          <button type="button" aria-pressed={mode === 'modify'} onClick={() => handleMode('modify')} className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${mode === 'modify' ? 'border-violet-300 bg-violet-50 text-violet-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            Modify existing requirement
          </button>
          <button type="button" aria-pressed={mode === 'new'} onClick={() => handleMode('new')} className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${mode === 'new' ? 'border-violet-300 bg-violet-50 text-violet-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            Propose new requirement
          </button>
        </div>

        {mode === 'modify' && (
          <label className="mb-4 block max-w-2xl text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Requirement to change
            <select value={targetId} onChange={event => selectTarget(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-semibold normal-case tracking-normal text-slate-800 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100">
              {!existingItems.length && <option value="">No brief items available</option>}
              {existingItems.map(item => <option key={item.id} value={item.id}>{item.sectionTitle} · {item.title}</option>)}
            </select>
          </label>
        )}
        {mode === 'new' && (
          <label className="mb-4 block max-w-2xl text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Add to brief section
            <select value={newSectionId} onChange={event => setNewSectionId(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-semibold normal-case tracking-normal text-slate-800 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100">
              {document.sections.filter(section => section.id !== 'overview' && section.id !== 'open-questions').map(section => <option key={section.id} value={section.id}>{section.title}</option>)}
            </select>
          </label>
        )}

        <form onSubmit={submitProposal}>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-3">
              {mode === 'modify' ? (
                <>
                  <CompareCard title="Original title" value={selectedItem?.title} />
                  <CompareCard title="Original version" value={selectedItem?.detail} />
                </>
              ) : (
                <div className="flex min-h-40 flex-col justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Original version</p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">This is a new requirement.</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">No existing item will be replaced if the proposal is accepted.</p>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <label className="block rounded-2xl border border-violet-200 bg-white p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Proposed title</span>
                <input value={title} onChange={event => setTitle(event.target.value)} maxLength={160} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100" placeholder="Describe the requirement" />
              </label>
              <label className="block rounded-2xl border border-violet-200 bg-white p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Proposed details</span>
                <textarea value={detail} onChange={event => setDetail(event.target.value)} maxLength={5000} rows={4} className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100" placeholder="Explain what is changing and why." />
              </label>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">Exact text differences</p>
                <p className="mt-1 text-[10px] text-slate-500"><del className="rounded bg-rose-100 px-1 text-rose-800">Removed text</del> · <ins className="rounded bg-emerald-100 px-1 text-emerald-900 no-underline">Added text</ins></p>
              </div>
              <span className="text-[9px] font-semibold text-slate-400">Word-level comparison</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <CompareCard title="Title changes" before={mode === 'modify' ? selectedItem?.title || '' : ''} after={title} side="before" />
              <CompareCard title="Title changes" before={mode === 'modify' ? selectedItem?.title || '' : ''} after={title} side="after" highlight />
              <CompareCard title="Detail changes" before={mode === 'modify' ? selectedItem?.detail || '' : ''} after={detail} side="before" />
              <CompareCard title="Detail changes" before={mode === 'modify' ? selectedItem?.detail || '' : ''} after={detail} side="after" highlight />
            </div>
          </div>

          {formError && <p role="alert" className="mt-3 text-xs font-semibold text-rose-700">{formError}</p>}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] leading-4 text-slate-500">Submitting creates a pending proposal and server-assisted demonstration impact snapshot. It does not update the brief.</p>
            <button type="submit" disabled={isAnalyzing} className="inline-flex shrink-0 items-center justify-center rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60">
              {isAnalyzing ? 'Analyzing change…' : 'Analyze & submit proposal'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-violet-600">Audit trail</p>
            <h2 className="mt-1 text-base font-bold text-slate-950">Change history</h2>
          </div>
          <p className="text-[10px] text-slate-500">{changes.length} proposal{changes.length === 1 ? '' : 's'} saved with this project</p>
        </div>
        {!changes.length ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">No scope changes have been proposed yet.</p>
        ) : (
          <div className="mt-4 grid gap-2">
            {changes.map(change => (
              <article key={change.id} className={`rounded-xl border p-3 transition ${selectedChange?.id === change.id ? 'border-violet-300 bg-violet-50/60' : 'border-slate-200 bg-white'}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <button type="button" onClick={() => setSelectedChangeId(change.id)} className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-slate-900">{change.proposed.title}</p>
                      <ChangeStatus status={change.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">{change.mode === 'new' ? 'New requirement' : `Original: ${change.original.title}`} · {new Date(change.createdAt).toLocaleString()}</p>
                  </button>
                  {change.status === 'pending' && (
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => setConfirming(change)} className="rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-emerald-700">Accept</button>
                      <button type="button" onClick={() => { onRejectChange(change.id); setNotice('Proposal rejected. The project brief was not changed.') }} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-[10px] font-bold text-rose-700 transition hover:bg-rose-50">Reject</button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedChange && activeImpact && (
        <>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]">
            <ImpactGraph key={selectedChange.id} impact={activeImpact} />
            <BriefyInsights change={selectedChange} impact={activeImpact} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ImpactList title="Directly affected requirements" items={activeImpact.directlyAffected} emptyText="No other requirement matched the local rules. This does not prove there is no impact." />
            <ImpactList title="Indirectly affected requirements" items={activeImpact.indirectlyAffected} emptyText="No indirect requirement path was identified by the local rules." />
            <ImpactList title="Indirectly affected dependencies" items={activeImpact.indirectDependencies || []} emptyText="No saved dependency connected to another directly affected requirement." />
            <ImpactList title="Affected existing dependencies" items={activeImpact.affectedDependencies || []} emptyText="No saved dependency relation directly references this requirement." />
            <ImpactList title="Affected technical components" items={activeImpact.affectedTechnicalComponents} emptyText="No existing technical component matched. The demo rules did not infer one." badge="Demo / review" />
            <ImpactList title="Affected deliverables" items={activeImpact.affectedDeliverables} emptyText="No existing deliverable matched the local rules." />
            <ImpactList title="Possible new dependencies" items={activeImpact.newDependencies} emptyText="No new dependency suggestion was triggered." badge="Not confirmed" />
            <ImpactList title="Additional work & testing considerations" items={activeImpact.additionalWork} emptyText="No additional considerations." badge="Review prompt" />
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-violet-600">Proposal snapshot</p>
              <h2 className="mt-1 text-base font-bold text-slate-950">Original and proposed versions</h2>
              {selectedChange.original.status && (
                <p className="mt-1 text-[10px] text-slate-500">Original status: {selectedChange.original.status} · source and evidence are retained on acceptance</p>
              )}
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <CompareCard title="Original" value={selectedChange.mode === 'new' ? 'New requirement; no original item.' : `${selectedChange.original.title}\n\n${selectedChange.original.detail}`} />
              <CompareCard title="Proposed" value={`${selectedChange.proposed.title}\n\n${selectedChange.proposed.detail}`} highlight />
            </div>
          </section>
        </>
      )}

      <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4">
        <button type="button" onClick={onBackToBrief} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800">
          Back to Final Project Brief
        </button>
        <p className="self-center text-[10px] text-slate-400">Accepted changes update the saved project brief.</p>
      </div>
    </div>
  )
}
