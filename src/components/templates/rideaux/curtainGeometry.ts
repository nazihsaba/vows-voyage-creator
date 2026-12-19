// Shared measurements for the Rideaux drapes, used by the shader and by the tiebacks drawn over it.

/** How long the drapes take to be drawn aside. */
export const CURTAIN_OPEN_MS = 2600;
/** Where the tiebacks hold the drapes, as fractions of the box: x from each side (times `curtainWide`), y from the top. */
export const TIE_Y = 0.6;
export const TIE_X = 0.095;
/** On wide screens the drawn-back drapes take a smaller share of the width. */
export const curtainWide = (w: number, h: number) => Math.min(1, Math.max(0.42, (0.62 * h) / Math.max(1, w)));
/** How far the swag hangs at its centre, as a fraction of the box height. */
export const swagDrop = (w: number, h: number) => Math.min(0.15, Math.max(0.085, (0.27 * w) / Math.max(1, h)));
