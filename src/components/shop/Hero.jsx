export default function Hero() {
  return (
    <section className="relative mb-10 overflow-hidden rounded-[2.5rem] bg-espresso p-8 text-cream md:p-16">
      <span className="rounded-full bg-strawberry px-3 py-1 text-xs font-extrabold tracking-wider text-crimson">
        CAKES · COOKIES · DONUTS · BROWNIES
      </span>
      <h1 className="mt-5 max-w-2xl font-display text-5xl font-extrabold leading-[1.05] md:text-7xl">
        Sweet things, <span className="text-strawberry">baked in clouds.</span>
      </h1>
      <p className="mt-4 max-w-md text-cream/80">
        Small-batch treats made fresh every morning. Build a box, grab a time, and pick it up warm.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#box" className="rounded-full bg-crimson px-6 py-3 font-bold text-white shadow-soft transition hover:scale-105">Build a box</a>
        <a href="#menu" className="rounded-full bg-strawberry px-6 py-3 font-bold text-crimson transition hover:scale-105">See the menu</a>
      </div>
      <div className="float pointer-events-none absolute -bottom-6 -right-2 text-[8rem] leading-none opacity-90 md:right-10 md:text-[14rem]">🍪</div>
      <div className="float pointer-events-none absolute right-24 top-6 hidden text-6xl md:block" style={{ animationDelay: '1s' }}>🍩</div>
    </section>
  )
}
