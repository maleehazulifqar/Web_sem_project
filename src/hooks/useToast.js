import { useCallback, useEffect, useRef, useState } from 'react'

export function useToast(duration = 2500) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const showToast = useCallback(
    (message, type = 'success') => {
      clearTimeout(timer.current)
      setToast({ message, type })
      timer.current = setTimeout(() => setToast(null), duration)
    },
    [duration],
  )

  return { toast, showToast }
}
