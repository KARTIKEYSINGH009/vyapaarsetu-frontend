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
