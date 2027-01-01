import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import AdaptiveClarification from './AdaptiveClarification.jsx'
import AnalysisPage from './AnalysisPage.jsx'
import CreateProject from './CreateProject.jsx'
import FinalProjectBriefPage from './FinalProjectBriefPage.jsx'
import { createBriefDocument, refreshBriefDocument } from './services/briefDocument.js'
import {
  createProject as createProjectApi,
  deleteProject as deleteProjectApi,
  getProject,
  listProjects,
  updateProjectWorkspace,
} from './services/api.js'

const DependencyConflictPage = lazy(() => import('./DependencyConflictPage.jsx'))
const ScopeImpactPage = lazy(() => import('./ScopeImpactPage.jsx'))

const iconPaths = {
  overview: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  projects: 'M3 7.5h7l2 2H21v9.5H3zM3 7.5V5h7l2 2h3',
  create: 'M12 5v14M5 12h14',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  profile: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  logout: 'M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M18 6 6 18M6 6l12 12',
  collapse: 'm15 18-6-6 6-6',
  expand: 'm9 18 6-6-6-6',
  arrow: 'M7 17 17 7M7 7h10v10',
  folder: 'M3 7.5h7l2 2H21v9.5H3zM3 7.5V5h7l2 2h3',
  sparkle: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 14l1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14z',
  clock: 'M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'projects', label: 'My Projects', icon: 'projects' },
  { id: 'create', label: 'Create Project', icon: 'create', accent: true },
  { id: 'activity', label: 'Recent Activity', icon: 'activity' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
]

const stats = [
  { label: 'Total projects', icon: 'projects', color: 'bg-violet-100 text-violet-700' },
  { label: 'In progress', icon: 'activity', color: 'bg-indigo-100 text-indigo-700' },
  { label: 'Briefs ready', icon: 'sparkle', color: 'bg-fuchsia-100 text-fuchsia-700' },
]

const pageTitles = {
  projects: 'My projects',
  create: 'Create a project',
  analysis: 'Analyze your idea',
  clarification: 'Adaptive clarification',
  dependency: 'Dependency & Conflict Check',
  'final-brief': 'Final Project Brief',
  'scope-impact': 'Scope Impact Analysis',
  activity: 'Recent activity',
  profile: 'Your profile',
}

function Icon({ name, className = 'h-5 w-5' }) {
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
      <path d={iconPaths[name]} />
    </svg>
  )
}

function SidebarItem({ item, active, collapsed, onClick }) {
  const activeClasses = active
    ? 'bg-violet-500 text-white shadow-lg shadow-violet-950/30'
    : item.accent
      ? 'bg-white/10 text-violet-100 hover:bg-white/15 hover:text-white'
      : 'text-slate-400 hover:bg-white/5 hover:text-white'

  return (
    <button
      type="button"
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition duration-200 ${activeClasses} ${collapsed ? 'justify-center' : ''}`}
    >
      <Icon name={item.icon} className="h-5 w-5 shrink-0" />
      <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
      {item.accent && !active && !collapsed && (
        <span className="ml-auto rounded-full bg-violet-300/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-200">
          New
        </span>
      )}
    </button>
  )
}

function Sidebar({ activeView, collapsed, mobileOpen, user, onSelect, onLogout, onToggleCollapsed, onCloseMobile }) {
  const initials = user?.name
    ?.split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'BR'

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto border-r border-white/5 bg-[#111128] text-white shadow-2xl shadow-slate-950/20 transition-all duration-300 lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'}`}
        aria-label="Main navigation"
      >
        <div className={`flex h-20 shrink-0 items-center border-b border-white/10 px-5 ${collapsed ? 'lg:justify-center lg:px-3' : 'justify-between'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime-300 text-base font-black text-slate-950">
              B
            </span>
            <span className={collapsed ? 'lg:sr-only' : 'text-lg font-bold tracking-tight'}>
              BriefReady
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className={`px-4 pt-6 ${collapsed ? 'lg:px-2' : ''}`}>
          {!collapsed && (
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Workspace
            </p>
          )}
          <nav className="space-y-1.5">
            {navItems.map(item => (
              <SidebarItem
                key={item.id}
                item={item}
                active={activeView === item.id || (['analysis', 'clarification', 'dependency', 'final-brief', 'scope-impact'].includes(activeView) && item.id === 'create')}
                collapsed={collapsed}
                onClick={() => onSelect(item.id)}
              />
            ))}
          </nav>
        </div>

        <div className="mt-auto space-y-4 p-4">
          <div className={`rounded-2xl border border-white/10 bg-white/5 p-3 ${collapsed ? 'lg:hidden' : ''}`}>
            <p className="text-xs font-semibold text-white">A little progress adds up.</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              Start with one clear project idea.
            </p>
            <button
              type="button"
              onClick={() => onSelect('create')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-lime-300 transition hover:text-lime-200"
            >
              Start a project <Icon name="arrow" className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className={`flex items-center gap-3 border-t border-white/10 pt-4 ${collapsed ? 'lg:justify-center' : ''}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-500 text-xs font-bold text-white">
              {initials}
            </span>
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="truncate text-sm font-semibold text-white">{user?.name || 'Your account'}</p>
              <p className="truncate text-xs text-slate-500">{user?.email || 'Signed in'}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className={`rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 ${collapsed ? 'lg:absolute lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2' : ''}`}
            >
              <Icon name="logout" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600">BriefReady workspace</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  )
}

function PrimaryButton({ children, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${className}`}
    >
      <Icon name="create" className="h-4 w-4" />
      {children}
    </button>
  )
}

function StatCard({ stat, value, helper }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between">
        <span className="text-sm font-medium text-slate-500">{stat.label}</span>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${stat.color}`}>
          <Icon name={stat.icon} />
        </span>
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{helper}</p>
    </article>
  )
}

function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center sm:py-16">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
        <Icon name={icon} className="h-7 w-7" />
      </span>
      <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {action}
    </div>
  )
}

function Overview({ firstName, projects, projectsError, onCreate, onProjects, onOpen }) {
  const readyCount = projects.filter(project => project.briefReady).length
  const statsWithValues = [
    { ...stats[0], value: projects.length, helper: 'Saved to your account' },
    { ...stats[1], value: projects.length - readyCount, helper: 'Projects still being shaped' },
    { ...stats[2], value: readyCount, helper: 'Projects with a saved final brief' },
  ]
  const recentProjects = projects.slice(0, 3)
  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Here's a quick look at your project workspace."
        action={<PrimaryButton onClick={onCreate}>Create new project</PrimaryButton>}
      />

      <section aria-label="Project statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statsWithValues.map(stat => <StatCard key={stat.label} stat={stat} value={stat.value} helper={stat.helper} />)}
      </section>

      {projectsError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{projectsError}</p>}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="font-semibold text-slate-950">Recent projects</h2>
            <p className="mt-1 text-xs text-slate-500">Pick up where your ideas take you.</p>
          </div>
          <button
            type="button"
            onClick={onProjects}
            className="text-sm font-semibold text-violet-700 transition hover:text-violet-900"
          >
            View all
          </button>
        </div>
        {recentProjects.length ? (
          <ul className="divide-y divide-slate-100">
            {recentProjects.map(project => (
              <li key={project.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-6">
                <button type="button" onClick={() => onOpen(project.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-bold text-slate-900">{project.name}</span>
                  <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-500">{project.description}</span>
                  <span className="mt-2 block text-[10px] text-slate-400">Updated {new Date(project.updatedAt).toLocaleString()}</span>
                </button>
                <button type="button" onClick={() => onOpen(project.id)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700">Open</button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="folder"
            title="Your project list is wide open"
            description="Create your first project to start turning an idea into a clear, buildable brief."
            action={<PrimaryButton onClick={onCreate} className="mt-5">Create a project</PrimaryButton>}
          />
        )}
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#171738] via-indigo-950 to-violet-900 p-6 text-white shadow-lg shadow-indigo-950/10 sm:p-8">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-fuchsia-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-100">
              <Icon name="sparkle" className="h-3.5 w-3.5" /> Your next step
            </span>
            <h2 className="mt-4 text-xl font-bold sm:text-2xl">Got an idea bouncing around?</h2>
            <p className="mt-2 text-sm leading-6 text-indigo-100/70">
              Give it a name and a few details. Your first project starts with a single thought.
            </p>
          </div>
          <PrimaryButton onClick={onCreate} className="shrink-0 bg-white text-indigo-950 shadow-none hover:bg-lime-200">
            Start with an idea
          </PrimaryButton>
        </div>
      </section>
    </div>
  )
}

function ProjectsView({ projects, onCreate, onOpen, onDelete }) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="My projects"
        description="Every idea you are shaping, in one place."
        action={<PrimaryButton onClick={onCreate}>Create new project</PrimaryButton>}
      />
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {!projects.length ? (
          <EmptyState
            icon="folder"
            title="No projects yet"
            description="Create a project to save its brief and workflow to your account."
            action={<PrimaryButton onClick={onCreate} className="mt-5">Start a project</PrimaryButton>}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {projects.map(projectItem => (
              <li key={projectItem.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-6">
                <button type="button" onClick={() => onOpen(projectItem.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-bold text-slate-900">{projectItem.name}</span>
                  <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-500">{projectItem.description}</span>
                  <span className="mt-2 block text-[10px] text-slate-400">Updated {new Date(projectItem.updatedAt).toLocaleString()}</span>
                </button>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => onOpen(projectItem.id)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700">Open</button>
                  <button type="button" onClick={() => onDelete(projectItem.id)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function ActivityView({ projects, projectsError, onOpen }) {
  return (
    <div className="space-y-8">
      <PageHeader title="Recent activity" description="Keep up with the latest changes in your workspace." />
      {projectsError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{projectsError}</p>}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {projects.length ? (
          <ul className="divide-y divide-slate-100">
            {projects.map(project => (
              <li key={project.id} className="flex items-center gap-3 p-4 sm:px-6">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Icon name="clock" className="h-4 w-4" /></span>
                <button type="button" onClick={() => onOpen(project.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold text-slate-900">Project workspace updated: {project.name}</span>
                  <span className="mt-1 block text-[10px] text-slate-500">{new Date(project.updatedAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="clock" title="No activity to show" description="When you start working on projects, updates will appear here." />
        )}
      </section>
    </div>
  )
}

function ProfileView({ user }) {
  return (
    <div className="space-y-8">
      <PageHeader title="Your profile" description="Your BriefReady account details." />
      <section className="max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-lg font-bold text-white">
            {user?.name?.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'BR'}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-slate-950">{user?.name || 'Your account'}</h2>
            <p className="truncate text-sm text-slate-500">{user?.email || 'Signed in'}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Full name</dt>
            <dd className="mt-2 text-sm font-medium text-slate-800">{user?.name || 'Not provided'}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email address</dt>
            <dd className="mt-2 break-all text-sm font-medium text-slate-800">{user?.email || 'Not provided'}</dd>
          </div>
        </dl>
        <p className="mt-7 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          Your account and project records are stored by the BriefReady backend. AI-assisted analysis remains in demo mode until configured.
        </p>
      </section>
    </div>
  )
}

export default function Dashboard({ user, onLogout }) {
  const [activeView, setActiveView] = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [project, setProject] = useState({ name: '', description: '', notes: [] })
  const [analysis, setAnalysis] = useState(null)
  const [clarification, setClarification] = useState({ answers: [], history: [] })
  const [validationDecisions, setValidationDecisions] = useState({})
  const [validationResult, setValidationResult] = useState(null)
  const [briefDocument, setBriefDocument] = useState(null)
  const [scopeChanges, setScopeChanges] = useState([])
  const [projectId, setProjectId] = useState(null)
  const [projects, setProjects] = useState([])
  const [projectsError, setProjectsError] = useState('')
  const [workspaceError, setWorkspaceError] = useState('')
  const [workspaceInitialized, setWorkspaceInitialized] = useState(false)
  const workspaceSaveQueue = useRef(Promise.resolve())
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
  const title = activeView === 'overview' ? `Welcome back, ${firstName}` : pageTitles[activeView]

  const selectView = view => {
    setActiveView(view)
    setMobileOpen(false)
  }

  const refreshProjects = useCallback(async () => {
    const savedProjects = await listProjects()
    setProjects(savedProjects)
    setProjectsError('')
  }, [])

  useEffect(() => {
    let active = true
    listProjects()
      .then(savedProjects => {
        if (active) setProjects(savedProjects)
      })
      .catch(error => {
        if (active) setProjectsError(error.message)
      })
    return () => { active = false }
  }, [])

  const startNewProject = () => {
    setProjectId(null)
    setProject({ name: '', description: '', notes: [] })
    setAnalysis(null)
    setClarification({ answers: [], history: [] })
    setValidationDecisions({})
    setValidationResult(null)
    setBriefDocument(null)
    setScopeChanges([])
    setWorkspaceInitialized(false)
    setWorkspaceError('')
    selectView('create')
  }

  const analyzeProject = async nextProject => {
    const created = await createProjectApi({ name: nextProject.name, description: nextProject.description })
    setProjectId(created.id)
    setProject({ ...nextProject, id: created.id })
    setAnalysis(null)
    setClarification({ answers: [], history: [] })
    setValidationDecisions({})
    setValidationResult(null)
    setBriefDocument(null)
    setScopeChanges([])
    setWorkspaceInitialized(true)
    setWorkspaceError('')
    selectView('analysis')
    await refreshProjects()
  }

  const openProject = async id => {
    try {
      const saved = await getProject(id)
      const workspace = saved.workspace || {}
      setProjectId(saved.id)
      setProject({
        id: saved.id,
        name: saved.name,
        description: saved.description,
        notes: workspace.project?.notes || [],
      })
      setAnalysis(workspace.analysis || null)
      setClarification(workspace.clarification || { answers: [], history: [] })
      setValidationDecisions(workspace.validationDecisions || {})
      setValidationResult(workspace.validationResult || null)
      setBriefDocument(workspace.briefDocument || null)
      setScopeChanges(workspace.scopeChanges || [])
      setWorkspaceInitialized(true)
      setWorkspaceError('')
      const allowedViews = ['analysis', 'clarification', 'dependency', 'final-brief', 'scope-impact']
      const restoredView = allowedViews.includes(workspace.activeView)
        ? workspace.activeView
        : workspace.analysis
          ? 'analysis'
          : 'create'
      selectView(restoredView)
    } catch (error) {
      setProjectsError(error.message)
    }
  }

  const removeProject = async id => {
    try {
      await deleteProjectApi(id)
      setProjects(current => current.filter(item => item.id !== id))
      if (projectId === id) startNewProject()
      setProjectsError('')
    } catch (error) {
      setProjectsError(error.message)
    }
  }

  useEffect(() => {
    if (!projectId || !workspaceInitialized) return undefined
    let active = true
    const snapshot = {
      project,
      analysis,
      clarification,
      validationDecisions,
      validationResult,
      briefDocument,
      scopeChanges,
      activeView,
    }
    const timer = setTimeout(() => {
      const nextSave = workspaceSaveQueue.current
        .catch(() => {})
        .then(() => updateProjectWorkspace(projectId, snapshot))
      workspaceSaveQueue.current = nextSave
      nextSave
        .then(() => {
          if (active) setWorkspaceError('')
        })
        .catch(error => {
          if (active) setWorkspaceError(error.message)
        })
    }, 500)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [projectId, workspaceInitialized, project, analysis, clarification, validationDecisions, validationResult, briefDocument, scopeChanges, activeView])

  const openFinalBrief = () => {
    const sourceDocument = createBriefDocument({
      project,
      analysis,
      answers: clarification.answers,
      validation: validationResult,
      decisions: validationDecisions,
    })
    setBriefDocument(current => current
      ? refreshBriefDocument(current, sourceDocument)
      : sourceDocument)
    selectView('final-brief')
  }

  const recordValidationDecision = useCallback((conflictId, decision) => {
    setValidationDecisions(current => ({ ...current, [conflictId]: decision }))
  }, [])

  const recordQuestion = useCallback(question => {
    setClarification(current => {
      const messageId = `assistant:${question.id}`
      if (current.history.some(message => message.id === messageId)) return current
      return {
        ...current,
        history: [...current.history, { id: messageId, speaker: 'assistant', text: question.prompt }],
      }
    })
  }, [])

  const recordAnswer = useCallback(answer => {
    setClarification(current => ({
      answers: [...current.answers, answer],
      history: [
        ...current.history,
        {
          id: `client:${answer.questionId}:${current.answers.length}`,
          speaker: 'client',
          text: answer.text,
        },
      ],
    }))
  }, [])

  const proposeScopeChange = useCallback(change => {
    setScopeChanges(current => [change, ...current])
  }, [])

  const acceptScopeChange = useCallback(changeId => {
    const change = scopeChanges.find(item => item.id === changeId)
    if (!change || change.status !== 'pending' || !briefDocument) return false

    if (change.mode === 'modify') {
      if (!briefDocument.sections.some(section => section.items.some(item => item.id === change.targetId))) return false
    } else if (!briefDocument.sections.some(section => section.id === change.sectionId)) {
      return false
    }

    const acceptedAt = new Date().toISOString()
    setBriefDocument(current => {
      if (!current) return current
      const sections = current.sections.map(section => {
        if (change.mode === 'new') {
          if (section.id !== change.sectionId) return section
          return {
            ...section,
            items: [...section.items, {
              id: `scope-change:${change.id}`,
              title: change.proposed.title,
              detail: change.proposed.detail,
              status: 'Client Confirmed',
              source: 'Client-approved scope change',
              evidence: `Approved in change request ${change.id}.`,
              changeHistory: [{
                id: change.id,
                acceptedAt,
                previous: null,
                proposed: change.proposed,
              }],
              edited: true,
            }],
          }
        }
        if (!section.items.some(item => item.id === change.targetId)) return section
        return {
          ...section,
          items: section.items.map(item => item.id !== change.targetId
            ? item
            : {
              ...item,
              title: change.proposed.title,
              detail: change.proposed.detail,
              status: 'Client Confirmed',
              source: [item.source, 'Client-approved scope change'].filter(Boolean).join(' · '),
              evidence: [
                item.evidence,
                `Approved change request ${change.id}: ${change.proposed.title} — ${change.proposed.detail}`,
              ].filter(Boolean).join('\n\n'),
              edited: true,
              changeHistory: [...(item.changeHistory || []), {
                id: change.id,
                acceptedAt,
                previous: {
                  title: item.title,
                  detail: item.detail,
                  status: item.status,
                  source: item.source,
                  evidence: item.evidence,
                },
                proposed: change.proposed,
              }],
            }),
        }
      })
      return { ...current, sections, revision: current.revision + 1 }
    })
    setScopeChanges(current => current.map(item => (
      item.id === changeId ? { ...item, status: 'accepted', acceptedAt } : item
    )))
    return true
  }, [scopeChanges, briefDocument])

  const rejectScopeChange = useCallback(changeId => {
    setScopeChanges(current => current.map(item => (
      item.id === changeId && item.status === 'pending'
        ? { ...item, status: 'rejected', rejectedAt: new Date().toISOString() }
        : item
    )))
  }, [])

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        user={user}
        onSelect={view => view === 'create' ? startNewProject() : selectView(view)}
        onLogout={onLogout}
        onToggleCollapsed={() => setCollapsed(current => !current)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-violet-700 lg:hidden"
              aria-label="Open navigation"
            >
              <Icon name="menu" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
              <p className="hidden text-xs text-slate-400 sm:block">Your ideas, moving forward.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => selectView('profile')}
            className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pr-3 transition hover:border-violet-200 hover:bg-violet-50"
            aria-label="Open profile"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
              {user?.name?.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'BR'}
            </span>
            <span className="hidden max-w-32 truncate text-xs font-semibold text-slate-700 sm:block">
              {user?.name || 'My account'}
            </span>
          </button>
        </header>

        <main className="w-full flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl">
            {activeView === 'overview' && (
              <Overview
                firstName={firstName}
                projects={projects}
                projectsError={projectsError}
                onCreate={startNewProject}
                onProjects={() => selectView('projects')}
                onOpen={openProject}
              />
            )}
            {activeView === 'projects' && (
              <div className="space-y-4">
                {projectsError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{projectsError}</p>}
                <ProjectsView projects={projects} onCreate={startNewProject} onOpen={openProject} onDelete={removeProject} />
              </div>
            )}
            {activeView === 'create' && (
              <CreateProject project={project} onProjectChange={setProject} onAnalyze={analyzeProject} />
            )}
            {activeView === 'analysis' && (
              <AnalysisPage
                project={project}
                analysis={analysis}
                onAnalysisReady={setAnalysis}
                onAnswerQuestions={() => selectView('clarification')}
                onBackToProject={() => selectView('create')}
              />
            )}
            {activeView === 'clarification' && analysis && (
              <AdaptiveClarification
                project={project}
                analysis={analysis}
                answers={clarification.answers}
                history={clarification.history}
                onQuestionLoaded={recordQuestion}
                onSubmitAnswer={recordAnswer}
                onFinish={() => selectView('dependency')}
                onBackToAnalysis={() => selectView('analysis')}
                user={user}
              />
            )}
            {activeView === 'dependency' && analysis && (
              <Suspense fallback={<p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading dependency check…</p>}>
                <DependencyConflictPage
                  project={project}
                  analysis={analysis}
                  answers={clarification.answers}
                  decisions={validationDecisions}
                  onDecision={recordValidationDecision}
                  onValidationReady={setValidationResult}
                  onBackToClarification={() => selectView('clarification')}
                  onContinueToFinalBrief={openFinalBrief}
                />
              </Suspense>
            )}
            {activeView === 'final-brief' && analysis && (
              <FinalProjectBriefPage
                project={project}
                analysis={analysis}
                answers={clarification.answers}
                validation={validationResult}
                decisions={validationDecisions}
                document={briefDocument}
                onDocumentChange={setBriefDocument}
                onBackToValidation={() => selectView('dependency')}
                onScopeImpact={() => selectView('scope-impact')}
              />
            )}
            {activeView === 'scope-impact' && briefDocument && (
              <Suspense fallback={<p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading scope impact analysis...</p>}>
                <ScopeImpactPage
                  projectId={projectId}
                  analysis={analysis}
                  answers={clarification.answers}
                  document={briefDocument}
                  validation={validationResult}
                  changes={scopeChanges}
                  onProposeChange={proposeScopeChange}
                  onAcceptChange={acceptScopeChange}
                  onRejectChange={rejectScopeChange}
                  onBackToBrief={() => selectView('final-brief')}
                />
              </Suspense>
            )}
            {workspaceError && activeView !== 'projects' && (
              <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                Workspace save failed: {workspaceError}
              </p>
            )}
            {activeView === 'activity' && <ActivityView projects={projects} projectsError={projectsError} onOpen={openProject} />}
            {activeView === 'profile' && <ProfileView user={user} />}
          </div>
        </main>
      </div>
    </div>
  )
}
