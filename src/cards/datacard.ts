import type { Datacard } from '../model/team';
import { join } from './blocks';
import type { Fonts } from './fonts';
import { richText } from './richText';
import { ARROW, layOutSides, type Side } from './sides';
import { colors } from './style';
import { shrinkToWidth, type Surface, type TextStyle } from './Surface';

const WIDTH = 63;
const HEIGHT = 88;
const MARGIN = 2.7;
const CONTENT_WIDTH = WIDTH - 2 * MARGIN;
const HEADER_HEIGHT = 11.7;
const BODY_TOP = 20.4;
const BODY_BOTTOM = HEIGHT - 3;

const typeTitles: Record<Datacard['type'], string> = {
  factionRule: 'FACTION RULE',
  strategyPloy: 'STRATEGY PLOY',
  firefightPloy: 'FIREFIGHT PLOY',
  factionEquipment: 'FACTION EQUIPMENT',
};

/** Lays out a 63 × 88 mm rule, ploy or equipment card. */
export function layOutDatacard(card: Datacard, fonts: Fonts): Side[] {
  const flavor = richText(card.flavorText, CONTENT_WIDTH, {
    font: fonts.flavor, bold: fonts.title, size: 2.95, color: colors.flavor,
  });
  const description = richText(card.description, CONTENT_WIDTH, {
    font: fonts.body, bold: fonts.bold, size: 2.85, color: colors.text, keyword: card.teamName,
  });

  return layOutSides(join([flavor, description], 1.8), {
    width: WIDTH,
    height: HEIGHT,
    margin: MARGIN,
    front: { top: BODY_TOP, bottom: BODY_BOTTOM },
    drawFrame: (surface) => {
      drawHeader(surface, card, fonts);
      drawName(surface, card, fonts);
    },
    arrowY: HEIGHT - MARGIN - ARROW.height / 2,
  });
}

function drawHeader(surface: Surface, card: Datacard, fonts: Fonts) {
  const teamName = card.teamName.toUpperCase();
  const teamStyle: TextStyle = { font: fonts.bold, size: 3.3, color: colors.orange };
  surface.rect(0, 0, WIDTH, HEADER_HEIGHT, colors.black);
  surface.text(teamName, WIDTH / 2, 4.1, shrinkToWidth(teamName, teamStyle, CONTENT_WIDTH), 'center');
  surface.text(typeTitles[card.type], WIDTH / 2, 9.5, { font: fonts.title, size: 5.4, color: colors.white }, 'center');
}

/** Each type of card frames its name differently, so they are easy to tell apart on the table. */
function drawName(surface: Surface, card: Datacard, fonts: Fonts) {
  const name = card.name.toUpperCase();
  const top = 14.9;
  const height = 4.5;

  if (card.type === 'factionRule') {
    const style: TextStyle = { font: fonts.title, size: 4.6, color: colors.orange };
    surface.text(name, MARGIN, 17.5, shrinkToWidth(name, style, CONTENT_WIDTH));
    surface.rect(MARGIN, 18.2, CONTENT_WIDTH, 0.3, colors.orange);
    return;
  }

  const isEquipment = card.type === 'factionEquipment';
  if (isEquipment) {
    surface.outline(MARGIN, top, CONTENT_WIDTH, height, 0.15, colors.text);
  } else {
    // A filled bar with a thin second edge along its top and right side.
    const color = card.type === 'strategyPloy' ? colors.strategy : colors.black;
    surface.rect(MARGIN, top, CONTENT_WIDTH, height, color);
    surface.rect(MARGIN, top + 0.25, CONTENT_WIDTH - 0.25, 0.2, colors.white);
    surface.rect(WIDTH - MARGIN - 0.45, top + 0.25, 0.2, height - 0.25, colors.white);
  }
  const style: TextStyle = { font: fonts.mono, size: 3.9, color: isEquipment ? colors.text : colors.white };
  surface.text(name, MARGIN + 0.8, top + 3.65, shrinkToWidth(name, style, CONTENT_WIDTH - 2));
}
