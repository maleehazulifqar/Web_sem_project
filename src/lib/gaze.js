/*
 * Turns a pointer offset (dx, dy in -1..1, relative to the character's center) into one of the
 * 8 poses. Small offsets stay on "center", so the character does not twitch near the middle.
 */
export const DEAD_ZONE = 0.22

export function gazePose(dx, dy, dead = DEAD_ZONE) {
  const left = dx < -dead
  const right = dx > dead
  const up = dy < -dead
  const down = dy > dead

  if (up && left) return 'up-left'
  if (up && right) return 'up-right'
  if (down && left) return 'down-left'
  if (down && right) return 'down' // no separate down-right pose; "down" reads well
  if (left) return 'left'
  if (right) return 'right'
  if (up) return 'up'
  if (down) return 'down'
  return 'center'
}

export const POSES = ['center', 'left', 'right', 'up', 'down', 'up-left', 'up-right', 'down-left']
