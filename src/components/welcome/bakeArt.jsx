import Donut from '../common/Donut'
import Cookie from '../common/Cookie'

/* Small floating pieces. All drawn on a 100 x 100 canvas, in the Sugar Cloud palette. */
const Strawberry = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full">
    <path d="M50 94C20 72 12 42 30 30c9-6 16-2 20 0 4-2 11-6 20 0 18 12 10 42-20 64Z" fill="#CB0E31" />
    <path d="M50 30 36 18l14 5 14-5Z" fill="#BAD62C" />
    <g fill="#FFF9F5"><circle cx="38" cy="46" r="2.4" /><circle cx="56" cy="44" r="2.4" /><circle cx="47" cy="60" r="2.4" /><circle cx="63" cy="60" r="2.4" /><circle cx="52" cy="76" r="2.4" /></g>
  </svg>
)
const Cherry = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full">
    <path d="M32 66C34 40 46 22 70 14M68 66C66 40 60 28 70 14" fill="none" stroke="#2B1B1D" strokeWidth="4" strokeLinecap="round" />
    <circle cx="30" cy="72" r="20" fill="#8E0A22" /><circle cx="70" cy="72" r="20" fill="#CB0E31" />
    <circle cx="23" cy="65" r="4.5" fill="#FFF9F5" opacity=".7" /><circle cx="63" cy="65" r="4.5" fill="#FFF9F5" opacity=".7" />
  </svg>
)
const Brownie = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full">
    <rect x="10" y="14" width="80" height="72" rx="12" fill="#5A3322" />
    <rect x="10" y="14" width="80" height="62" rx="12" fill="#7A4A32" />
    <path d="M18 34c14 10 22-8 36 2s22-8 28 4" fill="none" stroke="#FDA2AC" strokeWidth="6" strokeLinecap="round" />
    <g fill="#FFF9F5"><circle cx="30" cy="56" r="3" /><circle cx="56" cy="60" r="3" /><circle cx="72" cy="50" r="3" /></g>
  </svg>
)
const Slice = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full">
    <path d="M8 62 92 38v30L8 88Z" fill="#FDA2AC" /><path d="M8 62 92 38 80 22 8 44Z" fill="#FFF9F5" />
    <path d="M8 72 92 50" stroke="#CB0E31" strokeWidth="4" /><circle cx="76" cy="20" r="8" fill="#CB0E31" />
  </svg>
)
const GoldDonut = () => <Donut golden size="100%" className="h-full w-full" />
const PinkDonut = () => <Donut size="100%" className="h-full w-full" />
const Choc = () => <Cookie size="100%" className="h-full w-full" />

export const BITS = { strawberry: Strawberry, cherry: Cherry, brownie: Brownie, slice: Slice, gold: GoldDonut, pink: PinkDonut, cookie: Choc }

/* The big centre product of each slide. 200 x 300 canvas. */
const dn = (cy, glaze, spr) => (
  <g key={cy}>
    <ellipse cx="100" cy={cy + 10} rx="84" ry="30" fill="#C98A50" />
    <ellipse cx="100" cy={cy} rx="84" ry="30" fill="#E9B57A" />
    <ellipse cx="100" cy={cy - 2} rx="74" ry="24" fill={glaze} />
    <ellipse cx="100" cy={cy - 2} rx="22" ry="8" fill="#C98A50" />
    <g stroke={spr} strokeWidth="3.5" strokeLinecap="round"><path d={`M52 ${cy - 8}l6-3M140 ${cy - 14}l6 3M146 ${cy + 4}l-6 4M64 ${cy + 8}l-5 -2M100 ${cy + 14}l6 0M118 ${cy - 10}l5 1`} /></g>
  </g>
)
const ck = (cy, dx) => (
  <g key={cy}>
    <rect x={20 + dx} y={cy} width="160" height="14" fill="#B87A44" />
    <ellipse cx={100 + dx} cy={cy + 14} rx="80" ry="24" fill="#B87A44" />
    <ellipse cx={100 + dx} cy={cy} rx="80" ry="24" fill="#D9995C" />
    <g fill="#4A2C1D"><ellipse cx={64 + dx} cy={cy - 6} rx="6" ry="3.5" /><ellipse cx={112 + dx} cy={cy - 10} rx="5" ry="3" /><ellipse cx={142 + dx} cy={cy + 2} rx="6" ry="3.5" /><ellipse cx={92 + dx} cy={cy + 8} rx="5" ry="3" /></g>
  </g>
)
const br = (y) => (
  <g key={y}>
    <path d={`M37 ${y + 22}h110v44H37Z`} fill="#6B3F2A" />
    <path d={`M147 ${y + 22}l16-22v44l-16 22Z`} fill="#4F2D1D" />
    <path d={`M37 ${y + 22}l16-22h110l-16 22Z`} fill="#8A5236" />
    <path d={`M55 ${y + 12}c14 8 22-6 36 2s24-6 36 2`} fill="none" stroke="#FDA2AC" strokeWidth="5" strokeLinecap="round" />
  </g>
)

export const PRODUCTS = {
  cake: () => (
    <svg viewBox="0 0 200 300" aria-hidden="true" className="h-full w-full">
      <ellipse cx="100" cy="284" rx="92" ry="11" fill="#FFF9F5" />
      <rect x="30" y="216" width="140" height="64" rx="14" fill="#FDA2AC" /><rect x="30" y="216" width="140" height="14" rx="7" fill="#FFF9F5" />
      <rect x="50" y="150" width="100" height="68" rx="12" fill="#FFF9F5" /><rect x="50" y="150" width="100" height="14" rx="7" fill="#FDA2AC" /><rect x="50" y="196" width="100" height="5" fill="#2B1B1D" opacity=".85" />
      <rect x="70" y="96" width="60" height="56" rx="10" fill="#FDA2AC" /><rect x="70" y="96" width="60" height="12" rx="6" fill="#FFF9F5" />
      <g fill="#FFF9F5"><circle cx="56" cy="252" r="5" /><circle cx="84" cy="258" r="5" /><circle cx="116" cy="258" r="5" /><circle cx="144" cy="252" r="5" /></g>
      <rect x="96" y="62" width="8" height="36" rx="3" fill="#FFF9F5" /><path d="M100 36c8 8 8 16 0 20-8-4-8-12 0-20Z" fill="#F7C948" />
    </svg>
  ),
  donuts: () => (
    <svg viewBox="0 0 200 300" aria-hidden="true" className="h-full w-full">
      {dn(236, '#CB0E31', '#FFF9F5')}{dn(176, '#FFF9F5', '#CB0E31')}{dn(116, '#BAD62C', '#2B1B1D')}
    </svg>
  ),
  cookies: () => (
    <svg viewBox="0 0 200 300" aria-hidden="true" className="h-full w-full">
      {ck(236, 0)}{ck(198, 8)}{ck(160, -6)}{ck(122, 5)}{ck(84, -3)}
    </svg>
  ),
  brownies: () => (
    <svg viewBox="0 0 200 300" aria-hidden="true" className="h-full w-full">
      {br(212)}{br(157)}{br(102)}{br(47)}
      <circle cx="96" cy="44" r="9" fill="#CB0E31" /><path d="M96 36l-6-6 6 2 6-2Z" fill="#BAD62C" />
    </svg>
  ),
}
