/*
 * Turn-by-turn helpers (pure functions, no map code here).
 * OSRM gives each step a manoeuvre type, a modifier (left, right, ...) and a location.
 */
const MODIFIER = {
  left: 'left',
  right: 'right',
  'slight left': 'slightly left',
  'slight right': 'slightly right',
  'sharp left': 'sharply left',
  'sharp right': 'sharply right',
  straight: 'straight',
  uturn: 'make a U-turn',
}

export function formatDistance(metres) {
  if (metres < 950) return `${Math.max(10, Math.round(metres / 10) * 10)} m`
  return `${(metres / 1000).toFixed(1)} km`
}

/** One plain English sentence for a step, e.g. "Turn left onto Main Road". */
export function instructionFor(step) {
  const mod = MODIFIER[step.modifier] ?? ''
  const onto = step.name ? ` onto ${step.name}` : ''
  switch (step.type) {
    case 'depart':
      return step.name ? `Start on ${step.name}` : 'Start your trip'
    case 'arrive':
      return 'You have arrived at Sugar Cloud Bakery'
    case 'roundabout':
    case 'rotary':
      return `At the roundabout, take the exit${onto}`
    case 'merge':
      return `Merge ${mod}${onto}`.trim()
    case 'fork':
      return `Keep ${mod}${onto}`.trim()
    case 'end of road':
      return `At the end of the road, turn ${mod}${onto}`.trim()
    case 'on ramp':
    case 'off ramp':
      return `Take the ramp ${mod}${onto}`.trim()
    case 'new name':
    case 'continue':
      return mod === '' || mod === 'straight' ? `Continue straight${onto}` : `Continue ${mod}${onto}`
    default:
      return mod ? `Turn ${mod}${onto}` : `Continue${onto}`
  }
}

/** Turns OSRM steps into the shape the screen uses. The last step is the arrival. */
export function toSteps(osrmSteps) {
  return osrmSteps.map((s) => ({
    type: s.maneuver.type,
    modifier: s.maneuver.modifier ?? '',
    name: s.name ?? '',
    location: { lat: s.maneuver.location[1], lng: s.maneuver.location[0] },
    distance: s.distance,
    instruction: instructionFor({ type: s.maneuver.type, modifier: s.maneuver.modifier ?? '', name: s.name ?? '' }),
  }))
}

/** Index of the step the traveller is on now. Moves forward when they pass a manoeuvre point. */
export function currentStepIndex(steps, position, fromIndex, metresBetween, passRadius = 25) {
  let i = Math.min(fromIndex, steps.length - 1)
  // Move on when the current manoeuvre is behind us, or when the next one is already reached (GPS can skip a point)
  while (i < steps.length - 1 && (
    metresBetween(position, steps[i].location) < passRadius ||
    metresBetween(position, steps[i + 1].location) < passRadius
  )) i++
  return i
}
