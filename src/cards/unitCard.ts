import type { PDFImage } from 'pdf-lib';
import { formatAP, formatDmg, formatInches, formatRoll, formatWr } from '../model/format';
import type { ActivatedAbility, Unit, Weapon } from '../model/team';
import { type Block, indent, join, keepWhole, type Piece, row, stack } from './blocks';
import type { Fonts } from './fonts';
import type { Icons } from './images';
import { richText, type RichTextStyle } from './richText';
import { ARROW, layOutSides, type Side } from './sides';
import { colors } from './style';
import { shrinkToWidth, type Surface, type TextStyle } from './Surface';

type UnitCardAssets = { fonts: Fonts; icons: Icons; portrait?: PDFImage; teamName: string };

const WIDTH = 88;
const HEIGHT = 63;
const MARGIN = 2.3;
const CONTENT_WIDTH = WIDTH - 2 * MARGIN;

const HEADER_HEIGHT = 8.5;
const BODY_TOP = HEADER_HEIGHT + 0.6;
const FOOTER_SIZE = 2;
const FOOTER_BASELINE = HEIGHT - 2.3;
const FOOTER_CENTER = FOOTER_BASELINE - FOOTER_SIZE * 0.35; // of the capitals and digits
const BODY_BOTTOM = FOOTER_BASELINE - 2.6;
const RULE_GAP = 1.6;

/** The part of the header that shows the unit's image. */
export const PORTRAIT = { x: 32, width: 25.2, height: HEADER_HEIGHT };

/** Lays out an 88 × 63 mm unit card. */
export function layOutUnitCard(unit: Unit, assets: UnitCardAssets): Side[] {
  return layOutSides(body(unit, assets), {
    width: WIDTH,
    height: HEIGHT,
    margin: MARGIN,
    front: { top: BODY_TOP, bottom: BODY_BOTTOM },
    drawFrame: (surface) => {
      drawHeader(surface, unit, assets);
      drawFooter(surface, unit, assets.fonts);
    },
    arrowY: FOOTER_CENTER,
  });
}

// ---- Header and footer ----

function drawHeader(surface: Surface, unit: Unit, { fonts, icons, portrait }: UnitCardAssets) {
  const nameWidth = PORTRAIT.x + PORTRAIT.width;
  surface.rect(0, 0, nameWidth, HEADER_HEIGHT, colors.black);
  if (portrait) surface.image(portrait, PORTRAIT.x, 0, PORTRAIT.width, PORTRAIT.height);

  const name = unit.name.toUpperCase();
  const maxWidth = (portrait ? PORTRAIT.x : nameWidth) - MARGIN - 1;
  const style = shrinkToWidth(name, { font: fonts.title, size: 3.4, color: colors.white }, maxWidth);
  surface.text(name, MARGIN, 5.3, style);
  surface.rect(0, 5.95, MARGIN + style.font.widthOfTextAtSize(name, style.size), 0.25, colors.orange);

  drawStat(surface, 57.8, 6.7, 'APL', icons.apl, `${unit.apl}`, fonts);
  drawStat(surface, 65.05, 6.7, 'MOVE', icons.move, formatInches(unit.move), fonts);
  drawStat(surface, 72.3, 6.7, 'SAVE', icons.save, formatRoll(unit.save), fonts);
  drawStat(surface, 79.55, WIDTH - 79.55, 'WOUNDS', icons.wounds, `${unit.wounds}`, fonts);
}

/** A black box with the label above the icon and value, which are centred as a pair. */
function drawStat(
  surface: Surface, x: number, width: number, label: string, icon: PDFImage, value: string, fonts: Fonts,
) {
  const iconSize = 2.3;
  const gap = 0.4;
  const padding = 0.4;
  const center = x + width / 2;
  const maxValueWidth = width - 2 * padding - iconSize - gap;
  const style = shrinkToWidth(value, { font: fonts.title, size: 3.7, color: colors.white }, maxValueWidth);
  const left = center - (iconSize + gap + style.font.widthOfTextAtSize(value, style.size)) / 2;

  surface.rect(x, 0, width, HEADER_HEIGHT, colors.black);
  surface.text(label, center, 3.6, { font: fonts.title, size: 2.2, color: colors.white }, 'center');
  surface.image(icon, left, 4.95, iconSize, iconSize);
  surface.text(value, left + iconSize + gap, 7.4, style);
}

/** The base size in mm, inside a circle like the base itself, and the types. The right side is left free for the arrow. */
function drawFooter(surface: Surface, unit: Unit, fonts: Fonts) {
  const style: TextStyle = { font: fonts.body, size: FOOTER_SIZE, color: colors.gray };
  const radius = 1.8;
  const center = MARGIN + radius;
  const baseSize = `${unit.baseSize}`;
  surface.circle(center, FOOTER_CENTER, radius, 0.15, colors.gray);
  surface.text(baseSize, center, FOOTER_BASELINE, shrinkToWidth(baseSize, style, radius * 1.5), 'center');

  const types = unit.types.join(', ').toUpperCase();
  const left = center + radius + 1.2;
  const maxWidth = WIDTH - MARGIN - ARROW.width - 1.5 - left;
  surface.text(types, left, FOOTER_BASELINE, shrinkToWidth(types, style, maxWidth));
}

// ---- Body ----

function body(unit: Unit, { fonts, icons, teamName }: UnitCardAssets): Piece[] {
  const style: RichTextStyle = {
    font: fonts.body, bold: fonts.bold, size: 2.1, color: colors.text, keyword: teamName,
  };
  const table = weaponTable(unit.weapons, fonts, icons);
  const rules = (width: number) => [
    ...unit.abilities.map(({ name, effect }) => richText(name ? `**${name}:** ${effect}` : effect, width, style)),
    ...unit.activatedAbilities.map((ability) => action(ability, width, style, fonts)),
  ];

  const fits = (pieces: Piece[]) => stack(pieces).height <= BODY_BOTTOM - BODY_TOP;
  const fullWidth = join([table, ...rules(CONTENT_WIDTH)], RULE_GAP);
  if (fits(fullWidth) || rules(CONTENT_WIDTH).length === 0) return fullWidth;

  const inColumns = join([table, [{ gap: 0, ...twoColumns(rules) }]], RULE_GAP);
  return fits(inColumns) ? inColumns : fullWidth;
}

/** Two columns split as evenly as possible. Short rules take less space this way. */
function twoColumns(build: (width: number) => Piece[][]): Block {
  const gutter = 2.5;
  const width = (CONTENT_WIDTH - gutter) / 2;
  const rules = build(width);
  const splits = rules.map((_, i) => row([
    { x: 0, block: stack(join(rules.slice(0, i + 1), RULE_GAP)) },
    { x: width + gutter, block: stack(join(rules.slice(i + 1), RULE_GAP)) },
  ]));
  return splits.reduce((best, option) => (option.height < best.height ? option : best));
}

function weaponTable(weapons: Weapon[], fonts: Fonts, icons: Icons): Piece[] {
  if (weapons.length === 0) return [];
  const size = 2.4;
  const x = { name: 5.7, atk: 32, hit: 36.9, dmg: 41.6, wr: 45.7 };
  const textStyle: TextStyle = { font: fonts.body, size, color: colors.text };
  const wrapped: RichTextStyle = { ...textStyle, bold: fonts.bold };
  const headStyle: TextStyle = { ...textStyle, font: fonts.title };

  const rule: Block = {
    height: 0.2,
    draw: (surface, left, top) => surface.rect(left, top, CONTENT_WIDTH, 0.2, colors.orange),
  };

  const head: Block = {
    height: size * 1.25,
    draw: (surface, left, top) => {
      const baseline = top + size * 0.95;
      surface.text('NAME', left + x.name, baseline, headStyle);
      surface.text('ATK', left + x.atk, baseline, headStyle, 'center');
      surface.text('HIT', left + x.hit, baseline, headStyle, 'center');
      surface.text('DMG', left + x.dmg, baseline, headStyle, 'center');
      surface.text('WR', left + x.wr, baseline, headStyle);
    },
  };

  const weaponRow = (weapon: Weapon): Block => {
    const stats: Block = {
      height: size * 1.2,
      draw: (surface, left, top) => {
        const iconSize = size * 1.15;
        const baseline = top + size * 0.92;
        surface.image(icons[weapon.type], left + 1, top, iconSize, iconSize);
        surface.text(`${weapon.atk}`, left + x.atk, baseline, textStyle, 'center');
        surface.text(formatRoll(weapon.hit), left + x.hit, baseline, textStyle, 'center');
        surface.text(formatDmg(weapon.dmg), left + x.dmg, baseline, textStyle, 'center');
      },
    };
    return row([
      { x: 0, block: stats },
      { x: x.name, block: stack(richText(weapon.name, x.atk - x.name - 2.5, wrapped)) },
      { x: x.wr, block: stack(richText(formatWr(weapon.wr) || '-', CONTENT_WIDTH - x.wr, wrapped)) },
    ]);
  };

  const lastRow = weapons.length - 1;
  return [
    { ...head, gap: 0, bond: 'firm' },
    { ...rule, gap: 0.5, bond: 'firm' },
    ...weapons.map((weapon, i): Piece => ({
      ...weaponRow(weapon), gap: i === 0 ? 0.5 : 0.4, bond: i === lastRow ? 'firm' : 'loose',
    })),
    { ...rule, gap: 0.5 },
  ];
}

/** An orange bar with the name and cost, then the effects (green ▶) and restrictions (red ◆). */
function action(ability: ActivatedAbility, width: number, style: RichTextStyle, fonts: Fonts): Piece[] {
  const { size } = style;
  const name = ability.name.toUpperCase();

  const bar: Piece = {
    gap: 0,
    bond: 'firm',
    height: size * 1.4,
    draw: (surface, x, y) => {
      const titleStyle: TextStyle = { font: fonts.title, size, color: colors.white };
      const baseline = y + size * 1.05;
      surface.rect(x, y, width, size * 1.4, colors.orange);
      surface.text(name, x + 0.8, baseline, shrinkToWidth(name, titleStyle, width - 5.5));
      surface.text(formatAP(ability.cost), x + width - 0.8, baseline, titleStyle, 'right');
    },
  };

  const s = size * 0.9;
  const marker = (path: string, color: typeof colors.green): Block => ({
    height: s,
    draw: (surface, x, y) => surface.shape(path, x, y + size * 0.15, color),
  });
  const effectMarker = marker(`M 0 0 L ${s} ${s / 2} L 0 ${s} Z`, colors.green);
  const restrictionMarker = marker(`M ${s / 2} 0 L ${s} ${s / 2} L ${s / 2} ${s} L 0 ${s / 2} Z`, colors.red);

  const offset = size * 1.2;
  const marked = (text: string, icon: Block) => indent(richText(text, width - offset, style), offset, icon);

  return keepWhole(join([
    [bar],
    ...ability.effects.map((text) => marked(text, effectMarker)),
    ...ability.restrictions.map((text) => marked(text, restrictionMarker)),
  ], size * 0.35));
}
