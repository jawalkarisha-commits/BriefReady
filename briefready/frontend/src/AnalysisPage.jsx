import { useEffect, useState } from 'react'
import { analyzeRequirements } from './services/requirementAnalysis.js'

const sectionStyles = {
  confirmed: {
    label: 'Confirmed',
    color: 'text-emerald-800',
    badge: 'bg-emerald-100 text-emerald-800',
    panel: 'border-emerald-200 bg-emerald-50/50',
    accent: 'border-l-emerald-500',
  },
  unclear: {
    label: 'Unclear',
    color: 'text-amber-800',
    badge: 'bg-amber-100 text-amber-800',
    panel: 'border-amber-200 bg-amber-50/50',
    accent: 'border-l-amber-500',
  },
  missing: {
    label: 'Missing',
    color: 'text-rose-800',
    badge: 'bg-rose-100 text-rose-800',
    panel: 'border-rose-200 bg-rose-50/50',
    accent: 'border-l-rose-500',
  },
}

function AnalysisProgress({ stage }) {
  const currentStep = stage + 1
  const progress = currentStep === 2 ? 66 : 100

  return (
    <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:w-64">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">Project setup</span>
        <span className="font-medium text-slate-400">Step {currentStep} of 3</span>
      </div>
      <div
        role="progressbar"
        aria-label="Project setup progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-2 text-[11px] text-slate-400">
        {currentStep === 2 ? 'Requirement review' : 'Clarification'}
      </p>
    </div>
  )
}

function DemoNotice({ mode = 'demo', fallbackReason }) {
  const isDemo = mode !== 'gemini'
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-950 sm:px-5">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black">
        i
      </span>
      <div>
        <p className="text-sm font-bold">{isDemo ? 'Demonstration analysis' : 'Gemini-assisted analysis'}</p>
        <p className="mt-1 text-xs leading-5 text-amber-900/80">
          {isDemo
            ? 'The backend used its project-aware demonstration provider. Review every item with the client before treating it as a requirement.'
            : 'Gemini analyzed this project description. Review every item with the client before treating it as a requirement.'}
          {fallbackReason ? ` ${fallbackReason}` : ''}
        </p>
      </div>
    </aside>
  )
}

function CountCard({ label, count, variant }) {
  const style = sectionStyles[variant]
  return (
    <article className={`rounded-2xl border p-4 ${style.panel}`}>
      <div className="flex items-center justify-between gap-3">
        <span className={`text-sm font-semibold ${style.color}`}>{label}</span>
        <span className={`grid h-9 min-w-9 place-items-center rounded-xl px-2 text-sm font-bold ${style.badge}`}>
          {count}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {count === 1 ? 'item identified' : 'items identified'}
      </p>
    </article>
  )
}

function RequirementItem({ item, variant }) {
  const style = sectionStyles[variant]
  return (
    <article className={`rounded-xl border border-slate-200 border-l-4 ${style.accent} bg-white p-4`}>
      <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
      <p className="mt-1.5 text-xs leading-5 text-slate-600">{item.detail}</p>
      {item.evidence && (
        <figure className="mt-3 rounded-lg bg-slate-50 p-3">
          <figcaption className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {item.source === 'CLARIFIED' ? 'Evidence from client clarification' : 'Evidence from project description'}
          </figcaption>
          <blockquote className="mt-1.5 text-xs italic leading-5 text-slate-700">
            “{item.evidence}”
          </blockquote>
          <p className="mt-2 text-[10px] font-medium text-slate-400">
            Source: {item.source === 'CLARIFIED' ? 'Client clarification' : 'Project description'}
          </p>
        </figure>
      )}
      {item.question && (
        <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Clarify with the client</p>
          <p className="mt-1 text-xs leading-5 text-amber-950">{item.question}</p>
        </div>
      )}
      {variant === 'missing' && (
        <p className="mt-3 text-[10px] font-medium text-rose-700">Not found in the provided description</p>
      )}
    </article>
  )
}

function RequirementSection({ variant, items }) {
  const style = sectionStyles[variant]
  return (
    <section className={`rounded-2xl border p-4 sm:p-5 ${style.panel}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`text-base font-bold ${style.color}`}>{style.label}</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${style.badge}`}>{items.length}</span>
      </div>
      <div className="space-y-3">
        {items.map(item => <RequirementItem key={item.id} item={item} variant={variant} />)}
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-violet-100 border-t-violet-600" />
      <h2 className="mt-5 font-semibold text-slate-900">Preparing project analysis</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        The backend will use Gemini when configured, or its project-aware demonstration provider otherwise.
      </p>
    </section>
  )
}

function ErrorState({ message, onRetry, onBack }) {
  return (
    <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
      <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
        <h2 className="font-bold">We couldn't prepare the analysis</h2>
        <p className="mt-1 leading-6">{message}</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to project
        </button>
      </div>
    </section>
  )
}

function AnalysisResults({ analysis, project, onAnswerQuestions, onBackToProject }) {
  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
          <h1 className="break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Requirements for {project.name}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            A structured review of the details in your original project description.
          </p>
        </div>
        <AnalysisProgress stage={1} />
      </div>

      <DemoNotice mode={analysis.mode} fallbackReason={analysis.fallbackReason} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Original project description</p>
            <h2 className="mt-1 text-sm font-semibold text-slate-900">{project.name}</h2>
          </div>
          <button
            type="button"
            onClick={onBackToProject}
            className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
          >
            Edit details
          </button>
        </div>
        <p className="mt-4 whitespace-pre-wrap border-l-2 border-violet-200 pl-4 text-sm leading-7 text-slate-600">
          {analysis.originalDescription}
        </p>
        {project.notes.length > 0 && (
          <p className="mt-4 text-xs leading-5 text-slate-400">
            {project.notes.length} note {project.notes.length === 1 ? 'file is' : 'files are'} preserved with this draft; the workflow analyzes the project description.
          </p>
        )}
      </section>

      <section aria-label="Requirement counts" className="grid gap-3 sm:grid-cols-3">
        <CountCard label="Confirmed" count={analysis.counts.confirmed} variant="confirmed" />
        <CountCard label="Unclear" count={analysis.counts.unclear} variant="unclear" />
        <CountCard label="Missing" count={analysis.counts.missing} variant="missing" />
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <RequirementSection variant="confirmed" items={analysis.confirmed} />
        <RequirementSection variant="unclear" items={analysis.unclear} />
        <RequirementSection variant="missing" items={analysis.missing} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-violet-100 bg-gradient-to-r from-violet-50 to-indigo-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-600">AI Suggestions</p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">Ideas to consider</h2>
          </div>
          <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
            {analysis.mode === 'gemini' ? 'Gemini suggestions' : 'Backend demo suggestions'}
          </span>
        </div>
        <div className="p-5 sm:p-6">
          <p className="mb-4 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
            Suggestions are not client-confirmed requirements. Review them before including them in the project brief.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {analysis.suggestions.map(suggestion => (
              <article key={suggestion.id} className="rounded-xl border border-slate-200 p-4">
                <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700">
                  Suggested by AI – Not yet confirmed
                </span>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{suggestion.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-slate-600">{suggestion.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToProject}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          Back to project
        </button>
        <button
          type="button"
          onClick={onAnswerQuestions}
          className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
        >
          Answer Questions
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">-&gt;</span>
        </button>
      </div>
    </div>
  )
}

export default function AnalysisPage({ project, analysis, onAnalysisReady, onAnswerQuestions, onBackToProject }) {
  const [state, setState] = useState(() => (
    analysis ? { status: 'ready', result: analysis, message: '' } : { status: 'loading', result: null, message: '' }
  ))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (analysis) return undefined

    let active = true
    analyzeRequirements(project)
      .then(result => {
        if (!active) return
        onAnalysisReady(result)
        setState({ status: 'ready', result, message: '' })
      })
      .catch(error => {
        if (!active) return
        setState({
          status: 'error',
          result: null,
          message: error instanceof Error ? error.message : 'Please try again.',
        })
      })

    return () => {
      active = false
    }
  }, [analysis, attempt, onAnalysisReady, project])

  const visibleState = analysis
    ? { status: 'ready', result: analysis, message: '' }
    : state.status === 'ready'
      ? { status: 'loading', result: null, message: '' }
      : state

  return (
    <div className="space-y-7">
      {visibleState.status === 'loading' && (
        <>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Analyzing your idea</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">Requesting project analysis from the BriefReady backend.</p>
            </div>
            <AnalysisProgress stage={1} />
          </div>
          <LoadingState />
        </>
      )}
      {visibleState.status === 'error' && (
        <>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Analysis unavailable</h1>
          </div>
          <ErrorState
            message={visibleState.message}
            onRetry={() => {
              setState({ status: 'loading', result: null, message: '' })
              setAttempt(current => current + 1)
            }}
            onBack={onBackToProject}
          />
        </>
      )}
      {visibleState.status === 'ready' && visibleState.result && (
        <AnalysisResults
          analysis={visibleState.result}
          project={project}
          onAnswerQuestions={onAnswerQuestions}
          onBackToProject={onBackToProject}
        />
      )}
    </div>
  )
}
