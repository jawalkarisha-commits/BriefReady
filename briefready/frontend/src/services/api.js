const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

async function decodeResponse(response) {
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) return response.json()
  return response.text()
}

async function csrfToken() {
  const response = await fetch(`${apiBaseUrl}/api/auth/csrf`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('Could not establish a secure connection to the BriefReady backend.')
  const body = await response.json()
  return body.token
}

async function request(path, { method = 'GET', body, csrf = false } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (csrf) headers['X-XSRF-TOKEN'] = await csrfToken()

  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('BriefReady backend is unavailable. Start the Spring Boot server and try again.')
  }

  const payload = await decodeResponse(response)
  if (!response.ok) {
    const message = typeof payload === 'object' && payload?.message
      ? payload.message
      : `Request failed (${response.status}).`
    throw new Error(message)
  }
  return payload
}

export function registerAccount(account) {
  return request('/api/auth/register', { method: 'POST', body: account, csrf: true })
}

export function loginAccount(credentials) {
  return request('/api/auth/login', { method: 'POST', body: credentials, csrf: true })
}

export function getCurrentUser() {
  return request('/api/auth/me')
}

export function logoutAccount() {
  return request('/api/auth/logout', { method: 'POST', csrf: true })
}

export function listProjects() {
  return request('/api/projects')
}

export function getProject(id) {
  return request(`/api/projects/${id}`)
}

export function createProject(project) {
  return request('/api/projects', { method: 'POST', body: project, csrf: true })
}

export function updateProjectWorkspace(id, workspace) {
  return request(`/api/projects/${id}/workspace`, {
    method: 'PUT',
    body: { workspace },
    csrf: true,
  })
}

export function deleteProject(id) {
  return request(`/api/projects/${id}`, { method: 'DELETE', csrf: true })
}

export function analyzeProjectWorkflow(id, workflow) {
  return request(`/api/projects/${id}/workflow/analysis`, {
    method: 'POST',
    body: workflow,
    csrf: true,
  })
}

export function validateProjectWorkflow(id, workflow) {
  return request(`/api/projects/${id}/workflow/validation`, {
    method: 'POST',
    body: workflow,
    csrf: true,
  })
}

export function analyzeProjectImpact(id, payload) {
  return request(`/api/projects/${id}/workflow/impact`, {
    method: 'POST',
    body: payload,
    csrf: true,
  })
}
