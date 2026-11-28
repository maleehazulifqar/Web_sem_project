import { useCallback, useEffect, useState } from 'react'

/**
 * Loads data with an async function and tracks loading / error state.
 * - `reload()` runs the loader again
 * - `setData()` updates the list locally after a successful change (no refetch needed)
 * The loader should be a stable reference (for example pastryService.list).
 */
export function useFetch(loader) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    loader()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((err) => alive && setState({ data: null, loading: false, error: err.message }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    setVersion((v) => v + 1)
  }, [])

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  }, [])

  return { ...state, reload, setData }
}
