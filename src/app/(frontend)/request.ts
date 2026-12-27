const API = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')

export async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Error(json.message || json.error || 'Please try again.')
  return json
}

export async function request(data: Record<string, unknown>) {
  const { action } = data
  if (action === 'signup')
    return api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: data.name,
        email: data.email,
        password: data.password,
        businessName: data.businessName,
        termsAccepted: data.termsAccepted === 'on' || data.termsAccepted === true,
        consentVersion: 'v1.0-2026',
      }),
    })
  if (action === 'login')
    return api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: data.email, password: data.password }),
    })
  if (action === 'logout') return api('/api/auth/logout', { method: 'POST', body: '{}' })
  if (action === 'buy') {
    const result = await api('/api/intent', {
      method: 'POST',
      body: JSON.stringify({
        transcript: String(data.product),
        quantity: data.quantity,
        ceilingPaise: data.paise,
        deadlineLabel: 'This week',
      }),
    })
    return { id: String(result.intent?.id || crypto.randomUUID()) }
  }
  if (action === 'decide')
    return api(data.status === 'Approved' ? '/api/approve' : '/api/reject', {
      method: 'POST',
      body: '{}',
    })
  throw Error('Unknown action')
}
