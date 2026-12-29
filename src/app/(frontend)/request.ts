export async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Error(json.message || json.error || 'Please try again.')
  return json
}

export async function request(data: Record<string, unknown>) {
  const res = await fetch('/workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Workspace': '1' },
    body: JSON.stringify(data),
  })
  if (res.status === 401) location.assign('/login')
  const json = await res.json()
  if (!res.ok) throw Error(json.error || 'Please try again.')
  return json
}
