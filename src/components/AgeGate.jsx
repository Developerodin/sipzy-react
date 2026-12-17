import { useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'age-ok:sipzy'

function readConfirmed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export default function AgeGate() {
  const [open, setOpen] = useState(() => {
    if (typeof document === 'undefined') return false
    return (
      document.documentElement.classList.contains('gated') || !readConfirmed()
    )
  })
  const [refused, setRefused] = useState(false)
  const yesRef = useRef(null)
  const backRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    document.documentElement.classList.add('gated')
    const content = document.getElementById('content')
    if (content) content.inert = true
    const focusTarget = refused ? backRef.current : yesRef.current
    focusTarget?.focus({ preventScroll: true })
    return () => {
      if (content) content.inert = false
    }
  }, [open, refused])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [open])

  function confirm() {
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* private mode: still let this visit through */
    }
    document.documentElement.classList.remove('gated')
    const content = document.getElementById('content')
    if (content) content.inert = false
    setOpen(false)
    document.getElementById('main')?.focus({ preventScroll: true })
  }

  if (!open) return null

  return (
    <div
      className="age-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      <img
        className="age-gate-logo"
        src="/assets/sipzy-logo-white.svg"
        alt="Sipzy"
        width={200}
        height={100}
      />
      <div className="age-gate-body" aria-live="polite">
        <h2 id="age-gate-title">
          {refused
            ? 'Fair enough. See you when you are.'
            : 'ID check, then cocktails.'}
        </h2>
        {refused ? null : (
          <p>Sipzy is alcohol. Are you old enough to drink where you live?</p>
        )}
        <div className="age-gate-actions">
          {refused ? (
            <button
              ref={backRef}
              type="button"
              className="age-gate-btn age-gate-btn--line"
              onClick={() => setRefused(false)}
            >
              Go back
            </button>
          ) : (
            <>
              <button
                ref={yesRef}
                type="button"
                className="age-gate-btn age-gate-btn--solid"
                onClick={confirm}
              >
                Yes, I am
              </button>
              <button
                type="button"
                className="age-gate-btn age-gate-btn--line"
                onClick={() => setRefused(true)}
              >
                Not yet
              </button>
            </>
          )}
        </div>
      </div>
      <p className="age-gate-notice">
        Consumption of alcohol is injurious to health. Be safe, don&apos;t drink
        and drive.
      </p>
    </div>
  )
}
