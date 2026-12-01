import { Component, type ReactNode } from 'react'

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  State
> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: unknown) {
    // Surface the error in the console for debugging.
    console.error('App crashed:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-[100dvh] place-items-center bg-slate-100 p-6">
          <div className="card-solid max-w-lg p-8 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-2xl">
              ⚠️
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              The app hit an unexpected error while rendering. The details below
              can help pinpoint it.
            </p>
            <pre className="mt-4 max-h-48 overflow-auto rounded-xl bg-slate-900 p-4 text-left text-xs text-rose-200">
              {this.state.error.message}
            </pre>
            <div className="mt-6 flex justify-center gap-3">
              <button
                className="btn-ghost"
                onClick={() => this.setState({ error: null })}
              >
                Try again
              </button>
              <button
                className="btn-primary"
                onClick={() => window.location.reload()}
              >
                Reload app
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
