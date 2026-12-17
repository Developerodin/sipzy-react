import { useRef, useState } from 'react'

const INTENTS = [
  { id: 'stockist', label: 'Stock Sipzy', prompt: 'Tell us about your shop or bar' },
  { id: 'event', label: 'Plan an event', prompt: 'Date, place and rough headcount' },
  { id: 'collab', label: 'Collaborate', prompt: 'What do you have in mind?' },
  { id: 'find', label: 'Find it near me', prompt: 'Which flavour are you after?' },
]

const EMAIL_OK = /^\S+@\S+\.\S+$/

export default function PourCard() {
  const formRef = useRef(null)
  const [intent, setIntent] = useState(INTENTS[0].id)
  const [place, setPlace] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')

  const current = INTENTS.find((entry) => entry.id === intent) ?? INTENTS[0]

  function fieldProps(name) {
    return {
      id: `c-${name}`,
      name,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `e-${name}` : undefined,
    }
  }

  function fieldError(name) {
    if (!errors[name]) return null
    return (
      <span className="pour-error" id={`e-${name}`}>
        {errors[name]}
      </span>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    const next = {}
    if (!String(data.name ?? '').trim()) {
      next.name = 'Add your name so we know who to reply to.'
    }
    if (!EMAIL_OK.test(String(data.email ?? '').trim())) {
      next.email = 'Add an email address like name@example.com.'
    }
    if (!String(data.message ?? '').trim()) {
      next.message = 'Write a line or two about what you need.'
    }
    setErrors(next)

    const first = Object.keys(next)[0]
    if (first) {
      formRef.current?.querySelector(`[name=${first}]`)?.focus()
      return
    }
    if (data.website) return
    setStatus('sent')
  }

  function sendAnother() {
    setMessage('')
    setErrors({})
    setStatus('idle')
  }

  return (
    <section
      id="enquire"
      className="pour-card"
      aria-label="Get in touch"
    >
      <div className="pour-card-copy">
        <h2 className="reveal">
          Let’s make the
          <br />
          next pour pop.
        </h2>
        <p className="pour-lead">
          Stock it, pour it at your event, or make something with us.
        </p>
        <img
          className="pour-card-img"
          src="/assets/steel-cap.webp"
          alt=""
          width={483}
          height={483}
          loading="lazy"
          decoding="async"
        />
      </div>

      {status === 'sent' ? (
        <div className="pour-sent" role="status">
          <h3>Got it, thank you.</h3>
          <p>We’ll reply by email.</p>
          <button type="button" className="pour-btn pour-btn--line" onClick={sendAnother}>
            Send another
          </button>
        </div>
      ) : (
        <form
          ref={formRef}
          className="pour-form"
          noValidate
          onSubmit={handleSubmit}
        >
          <fieldset>
            <legend>What’s it about?</legend>
            <div className="pour-chips">
              {INTENTS.map((entry) => (
                <label className="pour-chip" key={entry.id}>
                  <input
                    type="radio"
                    id={`i-${entry.id}`}
                    name="intent"
                    value={entry.id}
                    checked={intent === entry.id}
                    onChange={() => setIntent(entry.id)}
                  />
                  <span>{entry.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="pour-two">
            <label htmlFor="c-name">
              Name
              <input {...fieldProps('name')} autoComplete="name" />
              {fieldError('name')}
            </label>
            <label htmlFor="c-email">
              Email
              <input
                {...fieldProps('email')}
                type="email"
                autoComplete="email"
              />
              {fieldError('email')}
            </label>
          </div>

          <label htmlFor="c-place">
            City or company (optional)
            <input
              id="c-place"
              name="place"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
            />
          </label>

          <label htmlFor="c-message">
            {current.prompt}
            <textarea
              {...fieldProps('message')}
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
            {fieldError('message')}
          </label>

          <input
            className="pour-sr"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            name="website"
          />

          <button type="submit" className="pour-btn pour-btn--solid">
            Send message
          </button>
        </form>
      )}
    </section>
  )
}
