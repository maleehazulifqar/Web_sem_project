export default function ConfigError({ message }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-5xl">⚙️</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-crimson">Setup needed</h1>
      <p className="mt-3 text-espresso/70">{message}</p>
    </main>
  )
}
