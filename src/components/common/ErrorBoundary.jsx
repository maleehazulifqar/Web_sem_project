import { Component } from 'react'

/** Catches a render error and shows a message and a reload button, instead of a blank page. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Sugar Cloud render error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-5xl">🧁</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-crimson">Something went wrong</h1>
        <p className="mt-3 text-espresso/70">Please reload the page. If it happens again, send us this message:</p>
        <p className="mt-3 rounded-2xl bg-white p-3 font-mono text-xs text-crimson">{String(this.state.error?.message ?? this.state.error)}</p>
        <button onClick={() => window.location.reload()} className="mt-6 rounded-full bg-crimson px-6 py-3 font-bold text-white">Reload</button>
      </main>
    )
  }
}
