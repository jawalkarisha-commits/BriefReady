import { useState } from 'react'

const descriptionLimit = 3000
const maxFileSize = 1024 * 1024

const sampleProjects = [
  {
    name: 'Food Delivery Application',
    description:
      'I want to build a food delivery app that helps people discover local restaurants, browse menus, and get meals delivered. It should feel easy to use for customers and simple for restaurants to manage.',
    detail: 'Restaurants, menus, delivery',
    icon: 'food',
    color: 'bg-orange-50 text-orange-600 ring-orange-100',
  },
  {
    name: 'E-commerce Website',
    description:
      'I want to create an online store where customers can browse products, save favorites, and place orders. The experience should be clear, trustworthy, and work smoothly on mobile.',
    detail: 'Products, shopping, checkout',
    icon: 'shop',
    color: 'bg-violet-50 text-violet-600 ring-violet-100',
  },
  {
    name: 'Appointment Booking System',
    description:
      'I want to build a booking system that lets people find available appointments, choose a time, and manage their bookings. Businesses should be able to set their availability and view upcoming appointments.',
    detail: 'Availability, schedules, bookings',
    icon: 'calendar',
    color: 'bg-cyan-50 text-cyan-700 ring-cyan-100',
  },
]

const projectIcons = {
  food: 'M3 11h18M5 11l1 9h12l1-9M8 11V7a4 4 0 0 1 8 0v4M9 15h.01M15 15h.01',
  shop: 'M3 9h18l-1.5 12h-15zM4 9l2-6h12l2 6M9 21v-7h6v7',
  calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  remove: 'M5 7h14M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3',
  arrow: 'M7 17 17 7M7 7h10v10',
  spark: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
}

function ProjectIcon({ name, className = 'h-5 w-5' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      <path d={projectIcons[name]} />
    </svg>
  )
}

function ProjectProgress({ stage }) {
  const steps = [
    { number: '01', label: 'Your idea' },
    { number: '02', label: 'Analysis' },
  ]

  return (
    <ol aria-label="Project setup progress" className="flex items-center gap-3 text-xs font-semibold sm:gap-4">
      {steps.map((step, index) => {
        const complete = index < stage
        const current = index === stage
        return (
          <li key={step.number} className="flex items-center gap-2 sm:gap-3">
            {index > 0 && <span className="h-px w-5 bg-slate-200 sm:w-8" />}
            <span
              aria-current={current ? 'step' : undefined}
              className={`grid h-7 w-7 place-items-center rounded-full text-[10px] ${
                current
                  ? 'bg-violet-600 text-white'
                  : complete
                    ? 'bg-violet-100 text-violet-700'
                    : 'bg-slate-100 text-slate-400'
              }`}
            >
              {step.number}
            </span>
            <span className={current ? 'text-slate-900' : 'text-slate-400'}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function SampleProjectCard({ sample, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-lg hover:shadow-violet-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
        selected ? 'border-violet-500 bg-violet-50/60 ring-2 ring-violet-100' : 'border-slate-200 bg-white'
      }`}
    >
      <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${sample.color}`}>
        <ProjectIcon name={sample.icon} />
      </span>
      <span className="mt-4 block text-sm font-semibold text-slate-900">{sample.name}</span>
      <span className="mt-1.5 block text-xs leading-5 text-slate-500">{sample.detail}</span>
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-700">
        Use this idea
        <ProjectIcon name="arrow" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </button>
  )
}

function NotesUpload({ notes, onFilesSelected, onRemove, error }) {
  return (
    <div>
      <label htmlFor="project-notes" className="mb-2 block text-sm font-semibold text-slate-800">
        Project notes <span className="font-normal text-slate-400">(optional)</span>
      </label>
      <input
        id="project-notes"
        type="file"
        accept=".txt,.md,.markdown,text/plain,text/markdown"
        multiple
        onChange={onFilesSelected}
        className="sr-only"
      />
      <label
        htmlFor="project-notes"
        className="flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition hover:border-violet-400 hover:bg-violet-50/50 focus-within:ring-4 focus-within:ring-violet-100 sm:flex-row sm:gap-4 sm:px-5 sm:text-left"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-violet-700 shadow-sm ring-1 ring-slate-200">
          <ProjectIcon name="upload" />
        </span>
        <span className="mt-3 min-w-0 flex-1 sm:mt-0">
          <span className="block text-sm font-semibold text-slate-800">Add notes or text files</span>
          <span className="mt-1 block text-xs leading-5 text-slate-500">Text and Markdown files, up to 1 MB each. Read locally in your browser.</span>
        </span>
        <span className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 sm:mt-0">
          Choose files
        </span>
      </label>

      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
      {notes.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="Attached project notes">
          {notes.map(note => (
            <li
              key={`${note.name}-${note.size}`}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
                <ProjectIcon name="upload" className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-slate-800">{note.name}</span>
                <span className="block text-[11px] text-slate-400">{Math.max(1, Math.ceil(note.size / 1024))} KB</span>
              </span>
              <button
                type="button"
                onClick={() => onRemove(note.name)}
                aria-label={`Remove ${note.name}`}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <ProjectIcon name="remove" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function CreateProject({ project, onProjectChange, onAnalyze }) {
  const [formError, setFormError] = useState('')
  const [fileError, setFileError] = useState('')
  const [readingFiles, setReadingFiles] = useState(false)
  const [savingProject, setSavingProject] = useState(false)

  const selectSample = sample => {
    onProjectChange(current => ({
      ...current,
      name: sample.name,
      description: sample.description,
    }))
    setFormError('')
  }

  const handleFilesSelected = async event => {
    const selectedFiles = Array.from(event.target.files || [])
    event.target.value = ''
    if (selectedFiles.length === 0) return

    const invalidType = selectedFiles.find(file => !/\.(txt|md|markdown)$/i.test(file.name))
    if (invalidType) {
      setFileError(`${invalidType.name} is not a supported text file. Choose a .txt, .md, or .markdown file.`)
      return
    }

    const oversizedFile = selectedFiles.find(file => file.size > maxFileSize)
    if (oversizedFile) {
      setFileError(`${oversizedFile.name} is larger than 1 MB. Choose a smaller file.`)
      return
    }

    setFileError('')
    setReadingFiles(true)
    try {
      const newNotes = await Promise.all(
        selectedFiles.map(async file => ({
          name: file.name,
          size: file.size,
          content: await file.text(),
        })),
      )
      onProjectChange(current => ({
        ...current,
        notes: [...current.notes.filter(note => !newNotes.some(next => next.name === note.name)), ...newNotes],
      }))
    } catch {
      setFileError('A selected file could not be read. Please try another text file.')
    } finally {
      setReadingFiles(false)
    }
  }

  const analyze = async event => {
    event.preventDefault()
    if (!project.name.trim()) {
      setFormError('Add a project name to continue.')
      return
    }
    if (!project.description.trim()) {
      setFormError('Add a short description of your idea to continue.')
      return
    }
    setFormError('')
    setSavingProject(true)
    try {
      await onAnalyze({
        ...project,
        name: project.name.trim(),
        description: project.description.trim(),
      })
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSavingProject(false)
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Create a project</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Tell us what you have in mind. You can start rough and fill in the details later.
          </p>
        </div>
        <ProjectProgress stage={0} />
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-7 flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
            <ProjectIcon name="spark" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-950">Start with your idea</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              A project name and a few sentences are all you need to get started.
            </p>
          </div>
        </div>

        <div className="mb-7">
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Need a starting point?</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {sampleProjects.map(sample => (
              <SampleProjectCard
                key={sample.name}
                sample={sample}
                selected={project.name === sample.name}
                onSelect={() => selectSample(sample)}
              />
            ))}
          </div>
        </div>

        <form onSubmit={analyze} noValidate className="space-y-5">
          <label htmlFor="project-name" className="block text-sm font-semibold text-slate-800">
            Project name <span className="text-rose-500">*</span>
            <input
              id="project-name"
              value={project.name}
              onChange={event => {
                onProjectChange(current => ({ ...current, name: event.target.value }))
                setFormError('')
              }}
              maxLength={100}
              placeholder="e.g. Community food app"
              aria-invalid={Boolean(formError && !project.name.trim())}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
          </label>

          <label htmlFor="project-description" className="block text-sm font-semibold text-slate-800">
            Describe your project idea <span className="text-rose-500">*</span>
            <textarea
              id="project-description"
              value={project.description}
              onChange={event => {
                onProjectChange(current => ({ ...current, description: event.target.value }))
                setFormError('')
              }}
              rows={8}
              maxLength={descriptionLimit}
              placeholder="What are you hoping to build? Who is it for, and what should it help them do? Write it in your own words - it doesn't need to be complete."
              aria-invalid={Boolean(formError && !project.description.trim())}
              aria-describedby="description-count"
              className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
            <span
              id="description-count"
              aria-live="polite"
              className="mt-2 block text-right text-xs font-medium text-slate-400"
            >
              {project.description.length.toLocaleString()} / {descriptionLimit.toLocaleString()} characters
            </span>
          </label>

          <NotesUpload
            notes={project.notes}
            onFilesSelected={handleFilesSelected}
            onRemove={name => onProjectChange(current => ({
              ...current,
              notes: current.notes.filter(note => note.name !== name),
            }))}
            error={fileError}
          />

          {formError && (
            <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-400">
              Your project is saved to your BriefReady account before analysis.
            </p>
            <button
              type="submit"
              disabled={readingFiles || savingProject}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-wait disabled:opacity-70"
            >
              <ProjectIcon name="spark" className="h-4 w-4" />
              {readingFiles ? 'Reading notes...' : savingProject ? 'Saving project...' : 'Analyze My Idea'}
              {!readingFiles && !savingProject && (
                <ProjectIcon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export function ProjectAnalysisStage({ project, onBackToEdit }) {
  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Next step</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Your idea is ready</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your project details are preserved below for the analysis stage.
          </p>
        </div>
        <ProjectProgress stage={1} />
      </div>

      <section className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50/70 p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Project draft</p>
          <h2 className="mt-2 break-words text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            {project.name}
          </h2>
        </div>
        <div className="space-y-6 p-5 sm:p-7">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Your description</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{project.description}</p>
          </div>
          {project.notes.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Attached notes</h3>
              <ul className="mt-3 space-y-2">
                {project.notes.map(note => (
                  <li key={`${note.name}-${note.size}`} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <ProjectIcon name="upload" className="h-4 w-4 shrink-0 text-violet-600" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{note.name}</span>
                    <span className="shrink-0 text-xs text-slate-400">{Math.max(1, Math.ceil(note.size / 1024))} KB</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-violet-700 shadow-sm">
                <ProjectIcon name="spark" className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-indigo-950">AI analysis is the next stage</h3>
                <p className="mt-1 text-xs leading-5 text-indigo-800/75">
                  The project is saved to your account. The requirement preview remains clearly labeled demonstration analysis until a Gemini request is enabled.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToEdit}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800"
          >
            Back to edit
          </button>
        </div>
      </section>
    </div>
  )
}
