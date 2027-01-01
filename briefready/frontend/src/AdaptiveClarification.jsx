import { useEffect, useState } from 'react'
import { getBriefProgress, getNextClarificationQuestion } from './services/clarificationService.js'

function ClarificationIcon({ name, className = 'h-5 w-5' }) {
  const paths = {
    spark: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
    check: 'm5 12 4 4L19 6',
    help: 'M12 18h.01M9.1 9a3 3 0 1 1 5.8 1c-.8 1-2.9 1.5-2.9 3',
    missing: 'M12 8v4M12 16h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.8 3h14.8a2 2 0 0 0 1.8-3l-7.5-13.1a2 2 0 0 0-3.4 0z',
    send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
    back: 'M19 12H5M12 19l-7-7 7-7',
  }

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d={paths[name]} />
    </svg>
  )
}

function DemoModeNotice({ mode, fallbackReason }) {
  const isDemo = mode !== 'gemini'
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-950">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black">i</span>
      <div>
        <p className="text-sm font-bold">{isDemo ? 'Backend demonstration mode' : 'Gemini-assisted clarification'}</p>
        <p className="mt-1 text-xs leading-5 text-amber-900/80">
          {isDemo
            ? 'The backend selects project-aware questions from the description and prior answers.'
            : 'Gemini helps select the next question from the project description and prior answers.'}
          {fallbackReason ? ` ${fallbackReason}` : ''}
        </p>
      </div>
    </aside>
  )
}

function ClarificationProgress({ answeredCount, totalCount }) {
  const completed = Math.min(answeredCount, totalCount)
  const percentage = totalCount === 0 ? 100 : Math.round((completed / totalCount) * 100)

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:w-64">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-700">Clarification progress</span>
        <span className="text-xs font-bold text-violet-700">{completed}/{totalCount}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Clarification progress"
        aria-valuemin={0}
        aria-valuemax={totalCount || 1}
        aria-valuenow={completed}
        className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="mt-2 text-[11px] leading-5 text-slate-400">
        {totalCount === 0 ? 'No open questions' : `${percentage}% of demo questions answered`}
      </p>
    </div>
  )
}

function ChatMessage({ message, clientName }) {
  const isClient = message.speaker === 'client'
  return (
    <div className={`flex items-end gap-2.5 ${isClient ? 'justify-end' : 'justify-start'}`}>
      {!isClient && (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-[10px] font-black text-violet-700">
          BR
        </span>
      )}
      <div className={`max-w-[85%] ${isClient ? 'items-end' : 'items-start'}`}>
        <p className={`mb-1 px-1 text-[10px] font-semibold ${isClient ? 'text-right text-slate-400' : 'text-slate-500'}`}>
          {isClient ? clientName || 'You' : 'BriefReady demo'}
        </p>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
            isClient
              ? 'rounded-br-md bg-[#171738] text-white'
              : 'rounded-bl-md border border-violet-100 bg-violet-50 text-slate-800'
          }`}
        >
          {message.text}
        </div>
      </div>
      {isClient && (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[10px] font-bold text-white">
          {(clientName || 'You').trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  )
}

function AnswerComposer({ question, onSubmit, disabled }) {
  const [selected, setSelected] = useState('')
  const [customAnswer, setCustomAnswer] = useState('')
  const [error, setError] = useState('')
  const isCustom = question.options.some(option => option.value === selected && option.custom)

  const submit = event => {
    event.preventDefault()
    const option = question.options.find(item => item.value === selected)
    const text = option?.custom ? customAnswer.trim() : option?.label
    if (!text) {
      setError('Choose an option or write a short answer to continue.')
      return
    }
    setError('')
    onSubmit(text, Boolean(option?.unresolved))
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900">Choose an answer</h3>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">One question at a time</span>
      </div>
      {question.contextNote && (
        <p className="mt-2 rounded-lg bg-indigo-50 px-3 py-2 text-[11px] leading-5 text-indigo-900/80">
          Context carried forward: {question.contextNote}
        </p>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {question.options.map(option => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected === option.value}
            onClick={() => {
              setSelected(option.value)
              setError('')
            }}
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
              selected === option.value
                ? 'border-violet-500 bg-violet-50 text-violet-900 ring-2 ring-violet-100'
                : 'border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50/50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {isCustom && (
        <label htmlFor="custom-clarification-answer" className="mt-3 block text-xs font-semibold text-slate-700">
          Your answer
          <textarea
            id="custom-clarification-answer"
            value={customAnswer}
            onChange={event => {
              setCustomAnswer(event.target.value)
              setError('')
            }}
            rows={3}
            maxLength={1000}
            placeholder="Write your answer in your own words..."
            className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100"
          />
        </label>
      )}
      {error && <p role="alert" className="mt-3 text-xs font-medium text-rose-700">{error}</p>}
      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-5 text-slate-400">Your answer is saved with this project in your account.</p>
        <button
          type="submit"
          disabled={disabled}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-600/15 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60"
        >
          <ClarificationIcon name="send" className="h-4 w-4" />
          Submit answer
        </button>
      </div>
    </form>
  )
}

function BriefProgressPanel({ progress }) {
  const groups = [
    { key: 'confirmed', title: 'Confirmed', icon: 'check', color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { key: 'unclear', title: 'Still unclear', icon: 'help', color: 'text-amber-700', bg: 'bg-amber-50' },
    { key: 'missing', title: 'Missing', icon: 'missing', color: 'text-rose-700', bg: 'bg-rose-50' },
  ]

  return (
    <aside className="self-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-24">
      <div className="border-b border-slate-100 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Live brief</p>
        <h2 className="mt-1 text-base font-bold text-slate-950">Requirement progress</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">Statuses update as answers are submitted.</p>
      </div>
      <div className="mt-4 space-y-3">
        {groups.map(group => (
          <details key={group.key} open={group.key === 'unclear' || group.key === 'missing'} className={`rounded-xl ${group.bg}`}>
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3">
              <ClarificationIcon name={group.icon} className={`h-4 w-4 shrink-0 ${group.color}`} />
              <span className={`min-w-0 flex-1 text-xs font-semibold ${group.color}`}>{group.title}</span>
              <span className={`rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold ${group.color}`}>
                {progress[group.key].length}
              </span>
            </summary>
            <ul className="space-y-2 px-3 pb-3">
              {progress[group.key].length === 0 ? (
                <li className="rounded-lg bg-white/70 px-2.5 py-2 text-[11px] text-slate-500">
                  Nothing here right now.
                </li>
              ) : (
                progress[group.key].map(item => (
                  <li key={item.id} className="rounded-lg bg-white/75 px-2.5 py-2">
                    <p className="text-[11px] font-semibold text-slate-700">{item.title}</p>
                    {group.key === 'confirmed' && item.source === 'Client clarification' && (
                      <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">{item.detail}</p>
                    )}
                  </li>
                ))
              )}
            </ul>
          </details>
        ))}
      </div>
      <p className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2.5 text-[10px] leading-4 text-indigo-900/80">
        Demo statuses are provisional. Confirm them with the client before finalizing requirements.
      </p>
    </aside>
  )
}

function LoadingQuestion() {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-5 text-sm text-slate-600 shadow-sm">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-100 border-t-violet-600" />
      Finding the next relevant demo question...
    </div>
  )
}

function QuestionError({ message, onRetry, onBack }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm">
      <p role="alert" className="rounded-xl bg-rose-50 px-3 py-3 text-sm text-rose-800">{message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to analysis
        </button>
      </div>
    </div>
  )
}

export default function AdaptiveClarification({
  project,
  analysis,
  answers,
  history,
  onQuestionLoaded,
  onSubmitAnswer,
  onFinish,
  onBackToAnalysis,
  user,
}) {
  const [questionState, setQuestionState] = useState({ status: 'loading', question: null, message: '' })
  const [attempt, setAttempt] = useState(0)
  const progress = getBriefProgress(analysis, answers)

  useEffect(() => {
    let active = true
    getNextClarificationQuestion({ project, analysis, answers })
      .then(question => {
        if (!active) return
        setQuestionState({
          status: question ? 'ready' : 'complete',
          question,
          message: '',
        })
        if (question) onQuestionLoaded(question)
      })
      .catch(error => {
        if (!active) return
        setQuestionState({
          status: 'error',
          question: null,
          message: error instanceof Error ? error.message : 'Please try again.',
        })
      })

    return () => {
      active = false
    }
  }, [analysis, answers, attempt, onQuestionLoaded, project])

  const submitAnswer = (text, unresolved) => {
    const question = questionState.question
    if (!question) return
    onSubmitAnswer({
      questionId: question.id,
      requirementId: question.requirementId,
      requirementTitle: question.requirementTitle,
      category: question.category,
      question: question.prompt,
      text,
      unresolved,
    })
    setQuestionState({ status: 'loading', question: null, message: '' })
    setAttempt(current => current + 1)
  }

  const finishButton = (
    <button
      type="button"
      onClick={onFinish}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171738] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
    >
      Finish Clarification
    </button>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Adaptive clarification</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Resolve open questions for <span className="font-semibold text-slate-700">{project.name}</span>, one at a time.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <ClarificationProgress answeredCount={progress.answeredCount} totalCount={progress.totalCount} />
          {finishButton}
        </div>
      </div>

      <DemoModeNotice mode={analysis.mode} fallbackReason={analysis.fallbackReason} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#171738] text-xs font-black text-lime-200">BR</span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-950">Clarification chat</h2>
              <p className="text-xs text-slate-400">Questions based on your project brief</p>
            </div>
            <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
              Demo mode
            </span>
          </div>

          <div
            aria-live="polite"
            aria-relevant="additions text"
            className="mt-4 max-h-[28rem] space-y-4 overflow-y-auto rounded-xl bg-slate-50/70 p-3 sm:p-4"
          >
            {history.length === 0 && (
              <div className="rounded-xl border border-violet-100 bg-white px-4 py-3 text-xs leading-5 text-slate-500">
                The demo will ask about open items from the analysis. Your answers update the brief progress panel.
              </div>
            )}
            {history.map(message => (
              <ChatMessage key={message.id} message={message} clientName={user?.name} />
            ))}
          </div>

          <div className="mt-4">
            {questionState.status === 'loading' && <LoadingQuestion />}
            {questionState.status === 'error' && (
              <QuestionError
                message={questionState.message}
                onRetry={() => {
                  setQuestionState({ status: 'loading', question: null, message: '' })
                  setAttempt(current => current + 1)
                }}
                onBack={onBackToAnalysis}
              />
            )}
            {questionState.status === 'ready' && questionState.question && (
              <AnswerComposer
                key={questionState.question.id}
                question={questionState.question}
                onSubmit={submitAnswer}
              />
            )}
            {questionState.status === 'complete' && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <h3 className="text-sm font-semibold text-emerald-900">You reached the end of the demo questions</h3>
                <p className="mt-1 text-xs leading-5 text-emerald-800/80">
                  Review the live brief progress, then finish clarification to continue.
                </p>
              </div>
            )}
          </div>
        </section>

        <BriefProgressPanel progress={progress} />
      </div>
    </div>
  )
}
