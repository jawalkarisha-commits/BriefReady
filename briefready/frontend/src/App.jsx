import Dashboard from './Dashboard.jsx'

export default function App({ user, onLogout }) {
  return <Dashboard user={user} onLogout={onLogout} />
}
