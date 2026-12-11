/**
 * Single source of truth for hero scrub stages, soft-snap notches, and Lenis
 * clock tunables. Soft-snap commit fractions live here too so they cannot drift
 * from the progress values used for stage selection.
 */

/** Scrub video assumed frame rate for quantized seeks. */
export const HERO_FPS = 24

/**
 * Progress breaks for copy stages (index = last break <= progress).
 * Equal thirds: Fruit → Easy drift → Meet the moods.
 */
export const STAGE_BREAKS = Object.freeze([0, 1 / 3, 2 / 3])

/** Soft-snap progress notches — must stay in lockstep with STAGE_BREAKS. */
export const SNAP_POINTS = STAGE_BREAKS

/** Lenis constructor lerp (default smooth scroll feel). */
export const LENIS_LERP = 0.1

export const LENIS_SMOOTH_WHEEL = true
export const LENIS_SYNC_TOUCH = false
