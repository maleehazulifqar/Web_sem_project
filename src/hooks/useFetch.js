import { useCallback, useEffect, useState } from 'react'

/**
 * Loads data with an async function and tracks loading / error state.
 * - `deps`: when any value changes, the data reloads (for example a date range)
 * - `reload()`: runs the loader again on demand
 * - `setData()`: updates the list locally after a successful change (no refetch)
 * The loader is read at the time of each load, so it always sees the latest deps.
 */
export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    loader()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((err) => alive && setState({ data: null, loading: false, error: err.message }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  }, [])

  return { ...state, reload, setData }
}
