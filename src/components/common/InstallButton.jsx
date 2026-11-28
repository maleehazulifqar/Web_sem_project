import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

/** Shows "Install app" when the browser allows it (Chrome/Edge/Android). Hidden once installed. */
export default function InstallButton() {
  const [prompt, setPrompt] = useState(null)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setPrompt(e)
    }
    const onInstalled = () => setPrompt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!prompt) return null
  const install = async () => {
    prompt.prompt()
    await prompt.userChoice
    setPrompt(null)
  }
  return (
    <button
      onClick={install}
      className="hidden items-center gap-1 rounded-full bg-lime px-3 py-2 text-sm font-bold text-limeink transition hover:scale-105 sm:flex"
    >
      <Download className="h-4 w-4" /> Install app
    </button>
  )
}
