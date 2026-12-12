import type { OperativeSelection, OperativeSet, Team } from '../model/team';
import { type Block, indent, join, keepWhole, keepWithNext, type Piece } from './blocks';
import type { Fonts } from './fonts';
import { richText, type RichTextStyle } from './richText';
import { ARROW, layOutSides, type Side } from './sides';
import { colors } from './style';
import { shrinkToWidth, type Surface, type TextStyle } from './Surface';

const WIDTH = 63;
const HEIGHT = 88;
const MARGIN = 2.7;
const CONTENT_WIDTH = WIDTH - 2 * MARGIN;
const LIST_TOP = 26.6;
const LIST_BOTTOM = HEIGHT - 3;

/** Lays out the 63 × 88 mm card that says which operatives a team may field. */
export function layOutOperatives(team: Team, fonts: Fonts): Side[] {
  const style: RichTextStyle = {
    font: fonts.body, bold: fonts.bold, size: 2.75, color: colors.text, keyword: team.teamName,
  };
  const sets = team.operatives.map((set) => operativeSet(set, style));

  return layOutSides(join(sets, style.size * 1.2), {
    width: WIDTH,
    height: HEIGHT,
    margin: MARGIN,
    front: { top: LIST_TOP, bottom: LIST_BOTTOM },
    drawFrame: (surface) => drawHeader(surface, team, fonts),
    arrowY: HEIGHT - MARGIN - ARROW.height / 2,
  });
}

// ---- Header ----

function drawHeader(surface: Surface, team: Team, fonts: Fonts) {
  const titleStyle: TextStyle = { font: fonts.title, size: 5.8, color: colors.text };
  const name = team.teamName.toUpperCase();
  surface.text(name, MARGIN, 7, shrinkToWidth(name, titleStyle, CONTENT_WIDTH));
  surface.text('KILL TEAM', MARGIN, 12.4, titleStyle);

  const archetypes = `ARCHETYPES: ${team.archetypes.join(', ').toUpperCase() || '-'}`;
  const barStyle: TextStyle = { font: fonts.title, size: 2.8, color: colors.white };
  surface.rect(0, 14.2, WIDTH, 3.8, colors.orange);
  surface.text(archetypes, MARGIN, 17.1, shrinkToWidth(archetypes, barStyle, CONTENT_WIDTH));

  surface.text('OPERATIVES', MARGIN, 23.2, { font: fonts.title, size: 4.6, color: colors.text });
  surface.rect(MARGIN, 24.2, CONTENT_WIDTH, 0.3, colors.orange);
}

// ---- List ----

function operativeSet({ criteria, operativeSelections }: OperativeSet, style: RichTextStyle): Piece[] {
  const offset = style.size * 1.15;
  const width = CONTENT_WIDTH - offset;
  // The criteria stay with the first operative, so they are never left alone at the end of a side.
  const heading = keepWithNext(indent(richText(criteria, width, style), offset, arrow(style.size)));
  const operatives = operativeSelections.map((selection) => indent(operative(selection, width, style), offset));
  return join([heading, join(operatives, 0)], style.size * 0.3);
}

function operative({ operative: name, options }: OperativeSelection, width: number, style: RichTextStyle): Piece[] {
  const circleX = style.size * 0.8;
  const textX = style.size * 1.1;
  const suffix = options.length > 1 ? ' with one of the following options:' : options.length ? ' with the following:' : '';

  return keepWhole(join([
    // Without the team name as keyword, because operatives are often named after the team.
    richText(`- **${name.toUpperCase()}**${suffix}`, width, { ...style, keyword: undefined }),
    ...options.map((option) =>
      indent(indent(richText(option, width - circleX - textX, style), textX, circle(style.size)), circleX)),
  ], 0));
}

const arrow = (size: number): Block => ({
  height: size,
  draw: (surface, x, y) => {
    const points = [
      [0, 0.1], [0.1, 0], [0.56, 0.46], [0.56, 0.18], [0.7, 0.18], [0.7, 0.7], [0.18, 0.7], [0.18, 0.56], [0.46, 0.56],
    ];
    const path = points.map(([px, py]) => `${px * size} ${py * size}`).join(' L ');
    surface.shape(`M ${path} Z`, x, y + size * 0.27, colors.orange);
  },
});

const circle = (size: number): Block => ({
  height: size,
  draw: (surface, x, y) => surface.circle(x + size * 0.3, y + size * 0.63, size * 0.18, size * 0.06, colors.orange),
});
