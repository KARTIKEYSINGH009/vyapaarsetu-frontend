export async function request(data: Record<string, unknown>) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30000)
  try {
    const res = await fetch('/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Workspace': '1' },
      body: JSON.stringify(data),
      signal: controller.signal,
    })
    if (res.status === 401) {
      location.assign('/login')
      throw new Error('Sign in again to continue.')
    }
    const json = await res.json().catch(() => null)
    if (!json || typeof json !== 'object') throw new Error('Unexpected server response. Try again.')
    if (!res.ok) throw new Error(json.error || 'Please try again.')
    return json
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Request timed out. Check your connection and try again.')
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}
