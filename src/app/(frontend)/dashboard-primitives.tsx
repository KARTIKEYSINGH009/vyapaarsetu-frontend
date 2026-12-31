'use client'
/**
 * VyapaarSetu dashboard primitives.
 * Original implementations inspired by licence-checked patterns:
 * shadcn/ui (MIT) button/badge/skeleton, Magic UI (MIT) number-ticker /
 * border-beam. No copied source, no new dependencies.
 * Styled only with landing theme tokens: --paper #f9f6f1, --ink #191815,
 * --accent #fa4e23, --line. Landing page itself is untouched.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import Mascot from './Mascot'
import { agents } from './agents'

const paper = 'var(--paper, #f9f6f1)'
const ink = 'var(--ink, #191815)'
const accent = 'var(--accent, #fa4e23)'
const line = 'var(--line, #19181530)'

export function VsPillButton({
  tone = 'ink',
  style,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'ink' | 'accent' | 'outline'
}) {
  const tones = {
    ink: { background: ink, color: paper, border: `1px solid ${ink}` },
    accent: { background: accent, color: '#fff', border: `1px solid ${accent}` },
    outline: { background: 'transparent', color: ink, border: `1px solid ${ink}50` },
  } as const
  return (
    <button
      {...props}
      style={{
        ...tones[tone],
        borderRadius: 999,
        padding: '12px 22px',
        font: 'inherit',
        fontWeight: 600,
        letterSpacing: '-0.01em',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        opacity: props.disabled ? 0.55 : 1,
        minHeight: 48,
        ...style,
      }}
    />
  )
}

const statusTones = {
  waiting: { background: '#fa4e2318', color: accent, label: 'Waiting for you' },
  approved: { background: '#191815', color: paper, label: 'Approved' },
  blocked: { background: accent, color: '#fff', label: 'Blocked by Guard' },
  done: { background: 'transparent', color: ink, label: 'Done' },
} as const

export function VsStatusPill({
  status,
  children,
}: {
  status: keyof typeof statusTones
  children?: ReactNode
}) {
  const tone = statusTones[status]
  return (
    <span
      style={{
        background: tone.background,
        color: tone.color,
        border: `1px solid ${line}`,
        borderRadius: 999,
        padding: '4px 12px',
        fontSize: 13,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {children ?? tone.label}
    </span>
  )
}

/** Savings number hero. Plain text value; animation is the caller's CSS. */
export function VsNumberHero({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note?: string
}) {
  return (
    <div style={{ textAlign: 'left' }}>
      <p
        style={{
          margin: 0,
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          opacity: 0.65,
        }}
      >
        {label}
      </p>
      <p
        style={{
          margin: '4px 0 0',
          fontSize: 'clamp(40px, 6vw, 64px)',
          fontWeight: 750,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          color: ink,
        }}
      >
        {value}
      </p>
      {note ? <p style={{ margin: '8px 0 0', opacity: 0.75 }}>{note}</p> : null}
    </div>
  )
}

/** Approval-first card: orange edge, plain language, actions supplied. */
export function VsApprovalCard({
  title,
  children,
  actions,
}: {
  title: string
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <section
      aria-label={title}
      style={{
        background: paper,
        border: `1px solid ${line}`,
        borderLeft: `6px solid ${accent}`,
        borderRadius: 20,
        padding: '20px 22px',
        textAlign: 'left',
      }}
    >
      <h3 style={{ margin: '0 0 8px', fontSize: 20, letterSpacing: '-0.02em' }}>
        {title}
      </h3>
      <div style={{ lineHeight: 1.55 }}>{children}</div>
      {actions ? (
        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            marginTop: 16,
          }}
        >
          {actions}
        </div>
      ) : null}
    </section>
  )
}

/** Six agents, names and jobs visible upfront, like the landing team. */
export function VsAgentRoster({ dark = false }: { dark?: boolean }) {
  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 16,
        textAlign: 'left',
      }}
    >
      {agents.map(([name, job], index) => (
        <li key={name}>
          <div style={{ width: 72, height: 72, position: 'relative' }}>
            <Mascot index={index} />
          </div>
          <p
            style={{
              margin: '8px 0 2px',
              fontWeight: 700,
              color: dark ? paper : ink,
            }}
          >
            {name}
          </p>
          <p style={{ margin: 0, fontSize: 14, opacity: 0.75, color: dark ? paper : ink }}>
            {job}
          </p>
        </li>
      ))}
    </ul>
  )
}

export function VsEmptyState({
  title,
  note,
  action,
}: {
  title: string
  note: string
  action?: ReactNode
}) {
  return (
    <section
      style={{
        border: `1px dashed ${ink}40`,
        borderRadius: 20,
        padding: '28px 24px',
        textAlign: 'left',
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontSize: 22, letterSpacing: '-0.02em' }}>
        {title}
      </h3>
      <p style={{ margin: 0, opacity: 0.75, lineHeight: 1.55 }}>{note}</p>
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </section>
  )
}

export function VsSkeleton({ height = 20, width = '100%' }: { height?: number; width?: string }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'block',
        height,
        width,
        borderRadius: 10,
        background: `${ink}14`,
      }}
    />
  )
}
