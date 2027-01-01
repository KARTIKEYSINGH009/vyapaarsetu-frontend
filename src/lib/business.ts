export const steps = [
  ['name', 'business', 'role', 'email', 'mobile', 'site'],
  ['registration', 'gstin', 'street', 'locality', 'pin', 'district', 'state'],
  ['product', 'customer', 'inputs', 'spend', 'frequency'],
  ['margin', 'goal', 'target', 'priority'],
] as const
export type Key = (typeof steps)[number][number]
export type Business = Record<Key, string>
export const choices: Partial<Record<Key, string[]>> = {
  registration: ['Registered', 'Not registered'],
  frequency: ['Weekly', 'Monthly', 'Quarterly', 'Seasonal', 'As needed'],
  priority: [
    'More customers',
    'Reliable suppliers',
    'New partners',
    'Save time on business work',
    'Lower delivered cost',
    'Consistent quality',
    'Shorter lead times',
    'Smaller minimum orders',
    'Reliable supply',
  ],
}
export const labels: Record<Key, string> = {
  name: 'Full name',
  business: 'Business name',
  role: 'Your role',
  email: 'Work email',
  mobile: 'Mobile number',
  site: 'Website (optional)',
  registration: 'GST registration',
  gstin: 'GSTIN',
  street: 'Building, street and area',
  locality: 'Locality / post office',
  pin: 'PIN code',
  district: 'District',
  state: 'State / UT',
  product: 'What do you offer?',
  customer: 'Who do you serve?',
  inputs: 'What do you need or want to find?',
  spend: 'Monthly business budget (₹)',
  frequency: 'How often do you need help?',
  margin: 'Current gross margin (%)',
  goal: 'Target gross margin (%)',
  target: 'Business target',
  priority: 'Main priority',
}
export function normalize(raw: unknown): Business {
  const values = raw as Record<string, unknown> | undefined
  const b = Object.fromEntries(
    steps.flat().map((k) => [k, typeof values?.[k] === 'string' ? values[k].trim() : '']),
  ) as Business
  b.mobile = b.mobile.replace(/[\s()-]/g, '').replace(/^\+91/, '')
  b.gstin = b.gstin.toUpperCase()
  return b
}
export function validGST(s: string) {
  if (!/^(0[1-9]|[12]\d|3[0-8])[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s))
    return false
  let sum = 0
  for (let i = 0; i < 14; i++) {
    const n = parseInt(s[i], 36) * (1 + (i % 2))
    sum += Math.floor(n / 36) + (n % 36)
  }
  return (36 - (sum % 36)) % 36 === parseInt(s[14], 36)
}
const states =
  '|Jammu & Kashmir|Himachal Pradesh|Punjab|Chandigarh|Uttarakhand|Haryana|Delhi|Rajasthan|Uttar Pradesh|Bihar|Sikkim|Arunachal Pradesh|Nagaland|Manipur|Mizoram|Tripura|Meghalaya|Assam|West Bengal|Jharkhand|Odisha|Chattisgarh|Madhya Pradesh|Gujarat|Daman & Diu|Dadra & Nagar Haveli|Maharashtra||Karnataka|Goa|Lakshadweep|Kerala|Tamil Nadu|Pondicherry|Andaman & Nicobar|Telangana|Andhra Pradesh|Ladakh'.split(
    '|',
  )
export type Issues = Partial<Record<Key, string>>
export function issues(b: Business) {
  const e: Issues = {}
  for (const k of steps.flat()) {
    const v = b[k]
    if ((k === 'site' && !v) || (k === 'gstin' && b.registration === 'Not registered' && !v))
      continue
    if (
      !v ||
      v.length > 180 ||
      /[\x00-\x1f]/.test(v) ||
      /^(?:test(?:ing)?|fake|dummy|asdf\w*|qwerty\w*|abcd\w*|none|n\/?a|unknown|sample|placeholder|lorem ipsum|xyz)(?:\s+(?:user|name|company|business|address|street|inc|pvt|ltd|road|products?|store|shop|\d+))*$/i.test(
        v,
      ) ||
      /^(.)\1{2,}$/i.test(v)
    )
      e[k] = `Please give me a valid ${labels[k].toLowerCase()}.`
    if (choices[k] && !choices[k]?.includes(v)) e[k] = 'Choose an option.'
  }
  for (const k of [
    'name',
    'business',
    'role',
    'street',
    'locality',
    'product',
    'customer',
    'inputs',
    'target',
  ] as const)
    if (!/\p{L}/u.test(b[k]) || b[k].length < (k === 'street' ? 8 : k === 'target' ? 6 : 2))
      e[k] = 'Please be more specific.'
  if (!/^[\p{L}\p{M} .’'\-]+$/u.test(b.name)) e.name = 'Enter your name without numbers or symbols.'
  if (
    !/^[6-9]\d{9}$/.test(b.mobile) ||
    /^(\d)\1{9}$|^(\d{2})\2{4}$|^(9876543210|9876543219|9999999998)$/.test(b.mobile)
  )
    e.mobile = 'Enter a valid Indian mobile number.'
  if (
    !/^[^@\s]+@(?:[a-z\d-]+\.)+[a-z]{2,}$/i.test(b.email) ||
    /@(?:example\.|test\.|fake\.|mailinator\.)|\.(invalid|test)$/i.test(b.email)
  )
    e.email = 'Use a real contact email.'
  if (b.site)
    try {
      const u = new URL(b.site.includes('://') ? b.site : 'https://' + b.site)
      if (
        !/^https?:$/.test(u.protocol) ||
        u.username ||
        u.password ||
        !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname) ||
        /^(example|test|fake)\.|\.(local|invalid|test)$/.test(u.hostname)
      )
        throw Error()
    } catch {
      e.site = 'Enter a public website or leave this blank.'
    }
  if (
    (b.registration === 'Registered' && !validGST(b.gstin)) ||
    (b.registration === 'Not registered' && b.gstin)
  )
    e.gstin = 'Check the GSTIN format and check digit.'
  if (!/^[1-9]\d{5}$/.test(b.pin)) e.pin = 'Enter six digits.'
  if (!/^[1-9]\d{0,10}$/.test(b.spend)) e.spend = 'Enter whole rupees above zero.'
  for (const k of ['margin', 'goal'] as const)
    if (!/^-?\d{1,3}(\.\d{1,2})?$/.test(b[k]) || Number(b[k]) > 100)
      e[k] = 'Use a percentage up to 100, with at most two decimals.'
  if (b.state && b.gstin && !e.gstin) {
    const code = Number(b.gstin.slice(0, 2))
    if (
      states[code] !== b.state &&
      !(code === 26 && b.state === 'Daman & Diu') &&
      !(code === 38 && b.state === 'Jammu & Kashmir')
    )
      e.gstin = 'GSTIN state and registered office must match.'
  }
  return e
}
export function brief(b: Business) {
  return `Offer: ${b.product}. Customers: ${b.customer}. Needs: ${b.inputs}. Budget: ₹${b.spend}/month, ${b.frequency}. Region: ${b.district}, ${b.state}. Gross margin: ${b.margin}% now, ${b.goal}% target. Objective: ${b.target}. Priority: ${b.priority}.`
}
