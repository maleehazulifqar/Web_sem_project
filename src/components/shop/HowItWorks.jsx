import Reveal from '../common/Reveal'

const STEPS = [
  { n: '01', title: 'Build your box', text: 'Pick 4, 6 or 12 treats: cookies, donuts, brownies and more.', tone: 'bg-strawberry text-espresso' },
  { n: '02', title: 'Checkout in 3 steps', text: 'Your details, a pickup slot, done. No account needed.', tone: 'bg-[#F6E3D3] text-espresso' },
  { n: '03', title: 'It lands in the kitchen', text: 'The baker sees your order instantly and starts baking.', tone: 'bg-lime text-limeink' },
]

export default function HowItWorks() {
  return (
    <Reveal className="mb-12 rounded-[2.5rem] bg-espresso p-8 text-cream md:p-14">
      <p className="text-xs font-extrabold tracking-[0.3em] text-strawberry">HOW IT WORKS</p>
      <h2 className="mt-2 max-w-2xl font-display text-4xl font-extrabold leading-tight md:text-5xl">
        From a tap on your phone to a box <span className="text-strawberry">at your door.</span>
      </h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <div key={step.n} className={`rounded-3xl p-6 ${step.tone}`}>
            <span className="font-display text-lg font-bold opacity-60">{step.n}</span>
            <h3 className="mt-2 font-display text-2xl font-bold">{step.title}</h3>
            <p className="mt-1 text-sm opacity-80">{step.text}</p>
          </div>
        ))}
      </div>
    </Reveal>
  )
}
