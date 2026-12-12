import { type Piece, stack } from './blocks';
import { colors } from './style';
import type { Surface } from './Surface';

/** Draws one side of a card. */
export type Side = (surface: Surface) => void;

type Layout = {
  width: number;
  height: number;
  margin: number;
  /** The space for content on the front, between the header and footer. */
  front: { top: number; bottom: number };
  /** Draws the header and footer of the front. */
  drawFrame: Side;
  /** The height at which an arrow on the right says that the card continues on the other side. */
  arrowY: number;
};

/** The size of the arrow that says a card continues on the other side. */
export const ARROW = { width: 3.6, height: 2.6 };
const ARROW_GAP = 0.6;

// Backs are packed a little tighter than fronts, so that fewer are needed.
const BACK_MARGIN = 1.5; // above and below the content
const BACK_GAP_SCALE = 0.6;

/**
 * Lays out a card's content at full size. What does not fit on the front continues on as many other sides
 * as it takes. Those have no header or footer, so the content can use all of their space.
 */
export function layOutSides(pieces: Piece[], layout: Layout): Side[] {
  const { width, height, margin, front, drawFrame, arrowY } = layout;
  const aboveArrow = Math.min(front.bottom, arrowY - ARROW.height / 2 - ARROW_GAP);
  const sides = stack(pieces).height <= front.bottom - front.top
    ? [pieces]
    : split(pieces, aboveArrow - front.top, height - 2 * BACK_MARGIN);

  return sides.map((side, i) => (surface) => {
    if (i > 0) {
      stack(side, BACK_GAP_SCALE).draw(surface, margin, BACK_MARGIN);
      return;
    }
    drawFrame(surface);
    stack(side).draw(surface, margin, front.top);
    if (sides.length > 1) drawArrow(surface, width - margin, arrowY);
  });
}

/** An arrow pointing right, with its tip at `right`. */
function drawArrow(surface: Surface, right: number, centerY: number) {
  const { width: w, height: h } = ARROW;
  const neck = w * 0.5;
  const path = `M 0 ${h * 0.32} H ${neck} V 0 L ${w} ${h / 2} L ${neck} ${h} V ${h * 0.68} H 0 Z`;
  surface.shape(path, right - w, centerY - h / 2, colors.orange);
}

/** Keeps paragraphs whole, unless splitting them saves a side. */
function split(pieces: Piece[], frontHeight: number, backHeight: number): Piece[][] {
  const whole = fill(pieces, frontHeight, backHeight, ({ bond }) => !bond);
  const tight = fill(pieces, frontHeight, backHeight, ({ bond }) => bond !== 'firm');
  return whole.forced || whole.sides.length > tight.sides.length ? tight.sides : whole.sides;
}

/**
 * Fills side after side, ending each one after a piece that `canEndWith` allows. If a side has no such piece,
 * it ends after the last piece that fits, and the result is marked as `forced`.
 */
function fill(pieces: Piece[], frontHeight: number, backHeight: number, canEndWith: (piece: Piece) => boolean) {
  const sides: Piece[][] = [];
  let forced = false;
  let rest = pieces;
  while (rest.length > 0) {
    const [maxHeight, gapScale] = sides.length === 0 ? [frontHeight, 1] : [backHeight, BACK_GAP_SCALE];
    let fitting = 1;
    while (fitting < rest.length && stack(rest.slice(0, fitting + 1), gapScale).height <= maxHeight) fitting += 1;

    let count = fitting;
    while (count > 0 && count < rest.length && !canEndWith(rest[count - 1])) count -= 1;
    if (count === 0) {
      count = fitting;
      forced = true;
    }
    sides.push(rest.slice(0, count));
    rest = rest.slice(count);
  }
  return { sides, forced };
}
