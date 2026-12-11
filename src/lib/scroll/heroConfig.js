/**
 * Single source of truth for hero scrub stages, soft-snap notches, Lenis
 * clock, and soft-snap commit tunables.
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

/** Soft-snap glide lerp — continue from current velocity instead of restarting. */
export const SNAP_LERP = 0.08

/**
 * Within a segment [a,b], moving down: settle on b if projected >= a + fraction*(b-a).
 * Moving up mirrors. Lower = more eager to advance.
 */
export const COMMIT_FRACTION = 0.25

/**
 * If projected overshoots the next point by this fraction of the segment,
 * treat as intentional fly-through and pick nearest to projected landing.
 */
export const PASS_FRACTION = 0.6

/** After last wheel/touch input with no new events, treat as "released". */
export const RELEASE_GAP_MS = 70

/** New gesture if gap since last input exceeds this. */
export const GESTURE_GAP_MS = 120

/** |delta| growth vs previous that counts as drive (still accelerating). */
export const DRIVE_GROWTH = 1.15

/** Decay: current |delta| must be below this × max of recent window. */
export const DECAY_VS_MAX = 0.85

/** Consecutive non-increasing |delta| events needed to confirm decay. */
export const DECAY_STREAK = 3

/** Recent |delta| window size for decay max. */
export const DECAY_WINDOW = 6

/** Non-wheel scroll debounce before commit. */
export const SCROLL_DEBOUNCE_MS = 140

/** Touch scrollend fallback quiet period. */
export const TOUCH_SCROLLEND_FALLBACK_MS = 120

/** Only commit snaps if user input was seen within this window. */
export const USER_INPUT_MAX_AGE_MS = 1500

/** Tail free-scroll: past lastPoint + this × segment to scrub end. */
export const TAIL_FREE_FRACTION = 0.25
