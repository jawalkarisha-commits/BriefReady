import { useState } from 'react'
import { createBriefDocument, getBriefSectionCount, getBriefStatusCounts } from './services/briefDocument.js'
import { exportBriefPdf } from './services/briefPdf.js'

const requirementStatuses = ['Client Confirmed', 'AI Inferred', 'Awaiting Confirmation']

const statusStyles = {
  'Client Confirmed': 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  'AI Inferred': 'bg-violet-100 text-violet-800 ring-violet-200',
  'Awaiting Confirmation': 'bg-amber-100 text-amber-900 ring-amber-200',
}

function BriefyAvatar() {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#171738] text-[10px] font-black tracking-wide text-lime-200">
      BR
      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
    </span>
  )
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[status] || statusStyles['Awaiting Confirmation']}`}>
      {status || 'Awaiting Confirmation'}
    </span>
  )
}

function DocumentNavigation({ sections, activeId, onSelect }) {
  return (
    <nav aria-label="Project brief sections" className="flex gap-2 overflow-x-auto pb-2 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible lg:pb-0">
      {sections.map((section, index) => (
        <button
          key={section.id}
          type="button"
          aria-current={activeId === section.id ? 'location' : undefined}
          onClick={() => onSelect(section.id)}
          className={`flex min-w-48 items-center gap-3 rounded-xl border px-3 py-3 text-left transition lg:min-w-0 ${
            activeId === section.id
              ? 'border-violet-300 bg-violet-50 text-violet-950 shadow-sm'
              : 'border-transparent bg-white text-slate-600 hover:border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold ${
            activeId === section.id ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-500'
          }`}>
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs font-semibold">{section.title}</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">
            {getBriefSectionCount(section)}
          </span>
        </button>
      ))}
    </nav>
  )
}

function EditableField({ field, onChange }) {
  const isLong = field.id === 'project-description'
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`brief-field-${field.id}`} className="text-xs font-bold text-slate-800">{field.label}</label>
        <StatusBadge status={field.status} />
      </div>
      {isLong ? (
        <textarea
          id={`brief-field-${field.id}`}
          value={field.value}
          rows={7}
          onChange={event => onChange({ ...field, value: event.target.value })}
          className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
        />
      ) : (
        <input
          id={`brief-field-${field.id}`}
          value={field.value}
          onChange={event => onChange({ ...field, value: event.target.value })}
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
        />
      )}
      <label htmlFor={`brief-field-source-${field.id}`} className="mt-3 block text-[10px] font-semibold text-slate-500">
        Source
        <input
          id={`brief-field-source-${field.id}`}
          value={field.source || ''}
          onChange={event => onChange({ ...field, source: event.target.value })}
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-700 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
        />
      </label>
    </div>
  )
}

function RequirementEditor({ item, onChange, onDelete }) {
  const update = (key, value) => onChange({ ...item, [key]: value })

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-violet-200 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-50 text-[10px] font-bold text-violet-700">
          REQ
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Requirement or item title
              <input
                value={item.title}
                onChange={event => update('title', event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold normal-case tracking-normal text-slate-900 outline-none focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </label>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Status
              <select
                value={item.status}
                onChange={event => update('status', event.target.value)}
                className="mt-1.5 block w-full min-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold normal-case tracking-normal text-slate-700 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              >
                {requirementStatuses.map(status => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Details
            <textarea
              value={item.detail}
              onChange={event => update('detail', event.target.value)}
              rows={3}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-normal normal-case leading-5 tracking-normal text-slate-700 outline-none focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Source
              <input
                value={item.source}
                onChange={event => update('source', event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-normal normal-case tracking-normal text-slate-700 outline-none focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </label>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Evidence
              <input
                value={item.evidence}
                onChange={event => update('evidence', event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-normal normal-case tracking-normal text-slate-700 outline-none focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </label>
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${item.title || 'requirement'}`}
          className="self-end rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 sm:self-start"
        >
          Delete
        </button>
      </div>
    </article>
  )
}

function SectionEditor({ section, onUpdateField, onUpdateItem, onAddItem, onDeleteItem }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-violet-600">Document section</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-950">{section.title}</h2>
        </div>
        {section.id !== 'overview' && section.items.length > 0 && (
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-violet-800 transition hover:bg-violet-50"
          >
            <span aria-hidden="true" className="text-base leading-none">+</span> Add item
          </button>
        )}
      </div>

      {section.id === 'overview' && (
        <p className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-3 text-[11px] leading-5 text-indigo-900/80">
          The project name and original description come from Create Project. Update the working brief here without changing the saved source project data.
        </p>
      )}

      <div className="space-y-3">
        {section.fields.map(field => (
          <EditableField
            key={field.id}
            field={field}
            onChange={next => onUpdateField(field.id, next)}
          />
        ))}
        {section.items.map(item => (
          <RequirementEditor
            key={item.id}
            item={item}
            onChange={next => onUpdateItem(item.id, next)}
            onDelete={() => onDeleteItem(item.id)}
          />
        ))}
      </div>

      {section.fields.length === 0 && section.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-9 text-center">
          <p className="text-sm font-semibold text-slate-700">No information has been provided for this section yet.</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Add a draft item and keep it Awaiting Confirmation until the client provides or verifies the details.</p>
          <button
            type="button"
            onClick={onAddItem}
            className="mt-4 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700"
          >
            Add first item
          </button>
        </div>
      )}
    </section>
  )
}

function DocumentPreview({ document }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-100/70 p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Live preview</p>
          <h2 className="mt-1 text-sm font-bold text-slate-900">Document preview</h2>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-slate-500">A4 layout</span>
      </div>
      <article aria-label="Project brief document preview" className="max-h-[34rem] overflow-y-auto rounded-lg border border-slate-200 bg-white px-4 py-5 shadow-md sm:px-5">
        <p className="text-[8px] font-bold tracking-[0.18em] text-violet-700">BRIEFREADY / PROJECT BRIEF</p>
        <h3 className="mt-3 break-words font-serif text-lg font-bold leading-tight text-[#171738]">{document.projectName || 'Untitled project'}</h3>
        <p className="mt-1 text-[9px] text-slate-400">Editable frontend draft</p>
        {document.sections.map((section, index) => (
          <section key={section.id} className="mt-4 border-t border-violet-100 pt-3">
            <h4 className="font-serif text-[10px] font-bold text-violet-900">{String(index + 1).padStart(2, '0')} · {section.title}</h4>
            {section.fields.map(field => (
              <div key={field.id} className="mt-2">
                <p className="text-[8px] font-bold text-slate-700">{field.label}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-4 text-slate-600">{field.value || 'Not provided yet.'}</p>
                <StatusBadge status={field.status} />
              </div>
            ))}
            {section.items.length === 0 && section.fields.length === 0 && (
              <p className="mt-1 text-[8px] italic text-slate-400">No information provided yet.</p>
            )}
            {section.items.map(item => (
              <div key={item.id} className="mt-2 border-l-2 border-violet-200 pl-2">
                <p className="break-words text-[8px] font-bold text-slate-800">{item.title || 'Untitled item'}</p>
                {item.detail && <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-4 text-slate-600">{item.detail}</p>}
                <span className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[7px] font-bold ${statusStyles[item.status] || statusStyles['Awaiting Confirmation']}`}>
                  {item.status || 'Awaiting Confirmation'}
                </span>
                {item.source && <p className="mt-0.5 break-words text-[7px] leading-3 text-slate-400">Source: {item.source}</p>}
                {item.evidence && <p className="mt-0.5 break-words text-[7px] leading-3 text-slate-400">Evidence: {item.evidence}</p>}
              </div>
            ))}
          </section>
        ))}
        <p className="mt-5 border-t border-slate-100 pt-3 text-[7px] text-slate-400">BriefReady · frontend draft · not AI-generated</p>
      </article>
    </section>
  )
}

function BriefyInsights({ document, validation, onSelectSection }) {
  const openCount = document.sections.find(section => section.id === 'open-questions')?.items.length || 0
  const openConflictCount = document.sections.find(section => section.id === 'conflicts')?.items
    .filter(item => item.status !== 'Client Confirmed').length || 0
  const dependencyCount = validation?.dependencies?.length || 0
  const insights = [
    {
      id: 'open-questions',
      title: openCount ? `${openCount} item${openCount === 1 ? '' : 's'} await client confirmation` : 'No open questions are listed',
      detail: openCount
        ? 'Keep these items separate from confirmed requirements until the client responds.'
        : 'Review the sources before treating this brief as complete.',
      section: 'open-questions',
    },
    {
      id: 'dependencies',
      title: dependencyCount
        ? `${dependencyCount} ${dependencyCount === 1 ? 'demo dependency' : 'demo dependencies'} to review`
        : 'No demo dependency rules matched',
      detail: dependencyCount
        ? 'Check prerequisite order and affected features with the delivery team.'
        : 'The local rules do not establish that the project has no dependencies.',
      section: 'dependencies',
    },
    {
      id: 'conflicts',
      title: openConflictCount ? `${openConflictCount} conflict decision${openConflictCount === 1 ? '' : 's'} still need attention` : 'Conflict decisions are up to date',
      detail: openConflictCount
        ? 'An unresolved conflict should remain visible in the final brief.'
        : 'Keep any confirmed resolution linked to the client decision that supports it.',
      section: 'conflicts',
    },
  ]

  return (
    <aside className="rounded-2xl border border-violet-200 bg-gradient-to-br from-white to-violet-50 p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-3 border-b border-violet-100 pb-4">
        <BriefyAvatar />
        <div>
          <h2 className="text-sm font-bold text-slate-950">Briefy’s Final Insights</h2>
          <p className="mt-1 text-[10px] text-slate-500">BR demo guide · no AI service connected</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2.5">
        {insights.map(insight => (
          <li key={insight.id} className="rounded-xl border border-white bg-white/90 p-3 shadow-sm">
            <p className="text-[11px] font-bold leading-5 text-slate-800">{insight.title}</p>
            <p className="mt-1 text-[10px] leading-4 text-slate-600">{insight.detail}</p>
            <button
              type="button"
              onClick={() => onSelectSection(insight.section)}
              className="mt-2 text-[10px] font-bold text-violet-700 hover:text-violet-900"
            >
              Review section
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-xl bg-violet-100/60 px-3 py-2.5 text-[9px] leading-4 text-violet-950/75">
        These are template observations based on the saved sections, not real AI-generated advice.
      </p>
    </aside>
  )
}

function DemoNotice() {
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-950">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black">i</span>
      <div>
        <p className="text-xs font-bold">Saved workspace · demonstration analysis</p>
        <p className="mt-1 text-[10px] leading-5 text-amber-900/80">
          Project data is saved to your account. This analysis used local demo rules; no Gemini request was made. Client Confirmed labels are tied to the original description, submitted client answers, or changes explicitly approved in Scope Impact Analysis; demo suggestions remain AI Inferred and unconfirmed.
        </p>
      </div>
    </aside>
  )
}

function SaveStatus({ document }) {
  if (document.revision === document.savedRevision) {
    return (
      <span role="status" className="text-[10px] font-medium text-emerald-700">
        {document.savedAt ? `Saved to this account at ${new Date(document.savedAt).toLocaleTimeString()}` : 'No unsaved changes'}
      </span>
    )
  }
  return <span role="status" className="text-[10px] font-semibold text-amber-700">Unsaved changes</span>
}

export default function FinalProjectBriefPage({
  project,
  analysis,
  answers,
  validation,
  decisions,
  document: savedDocument,
  onDocumentChange,
  onBackToValidation,
  onScopeImpact,
}) {
  const [activeSectionId, setActiveSectionId] = useState('overview')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [exportMessage, setExportMessage] = useState('')
  const document = savedDocument || createBriefDocument({ project, analysis, answers, validation, decisions })
  const activeSection = document.sections.find(section => section.id === activeSectionId) || document.sections[0]
  const statusCounts = getBriefStatusCounts(document)

  const commitDocument = update => {
    const updated = update(document)
    onDocumentChange({ ...updated, revision: document.revision + 1 })
    setExportMessage('')
  }

  const updateSection = (sectionId, transform) => {
    commitDocument(current => ({
      ...current,
      sections: current.sections.map(section => (
        section.id === sectionId ? transform(section) : section
      )),
    }))
  }

  const updateField = (fieldId, nextField) => {
    const editedField = { ...nextField, edited: true }
    commitDocument(current => ({
      ...current,
      projectName: activeSection.id === 'overview' && fieldId === 'project-name'
        ? editedField.value
        : current.projectName,
      sections: current.sections.map(section => section.id === activeSection.id
        ? {
            ...section,
            fields: section.fields.map(field => field.id === fieldId ? editedField : field),
          }
        : section),
    }))
  }

  const updateItem = (itemId, nextItem) => {
    updateSection(activeSection.id, section => ({
      ...section,
      items: section.items.map(item => item.id === itemId ? { ...nextItem, edited: true } : item),
    }))
  }

  const addItem = () => {
    const id = `manual:${activeSection.id}:${Date.now()}:${document.revision}`
    updateSection(activeSection.id, section => ({
      ...section,
      items: [...section.items, {
        id,
        title: '',
        detail: '',
        status: 'Awaiting Confirmation',
        source: '',
        evidence: '',
      }],
    }))
  }

  const deleteItem = itemId => {
    commitDocument(current => ({
      ...current,
      deletedItemIds: [...new Set([...(current.deletedItemIds || []), itemId])],
      sections: current.sections.map(section => section.id === activeSection.id
        ? { ...section, items: section.items.filter(item => item.id !== itemId) }
        : section),
    }))
  }

  const saveChanges = () => {
    onDocumentChange({
      ...document,
      savedRevision: document.revision,
      savedAt: new Date().toISOString(),
    })
  }

  const handleExport = async () => {
    setExporting(true)
    setExportError('')
    setExportMessage('')
    try {
      await exportBriefPdf(document)
      setExportMessage('Your PDF was generated and downloaded.')
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'The PDF could not be generated.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Final Project Brief</h1>
          <p className="mt-2 break-words text-sm leading-6 text-slate-500">
            Edit the project document for <span className="font-semibold text-slate-700">{document.projectName || project.name}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToValidation}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50"
          >
            Back to validation
          </button>
          <button
            type="button"
            onClick={saveChanges}
            disabled={document.revision === document.savedRevision}
            className="rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-violet-800 transition hover:bg-violet-50 disabled:cursor-default disabled:opacity-50"
          >
            Save Changes
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-md shadow-violet-600/15 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60"
          >
            {exporting ? 'Preparing PDF...' : 'Export PDF'}
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <SaveStatus document={document} />
        <div className="flex flex-wrap gap-2 text-[9px] font-bold">
          {requirementStatuses.map(status => (
            <span key={status} className={`rounded-full px-2 py-1 ${statusStyles[status]}`}>
              {status}: {statusCounts[status] || 0}
            </span>
          ))}
        </div>
      </div>

      <DemoNotice />

      {exportError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {exportError}
        </p>
      )}
      {exportMessage && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {exportMessage}
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[220px_minmax(0,1fr)_330px]">
        <DocumentNavigation
          sections={document.sections}
          activeId={activeSection.id}
          onSelect={setActiveSectionId}
        />

        <main className="min-w-0">
          <SectionEditor
            section={activeSection}
            onUpdateField={updateField}
            onUpdateItem={updateItem}
            onAddItem={addItem}
            onDeleteItem={deleteItem}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-[10px] leading-4 text-slate-500">
              You can edit labels, details, status, sources, and evidence. New items start Awaiting Confirmation.
            </p>
            <button
              type="button"
              onClick={onScopeImpact}
              className="rounded-lg px-2 py-2 text-[10px] font-bold text-violet-700 transition hover:bg-violet-50"
            >
              Continue to Scope Impact Analysis →
            </button>
          </div>
        </main>

        <div className="space-y-4">
          <DocumentPreview document={document} />
          <BriefyInsights
            document={document}
            validation={validation}
            onSelectSection={setActiveSectionId}
          />
        </div>
      </div>
    </div>
  )
}
