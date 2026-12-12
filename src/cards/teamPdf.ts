import { PDFDocument, PrintScaling, rgb } from 'pdf-lib';
import { datacardSections } from '../model/datacards';
import type { Team, Unit } from '../model/team';
import { layOutDatacard } from './datacard';
import { embedFonts } from './fonts';
import { embedFitted, embedIcons } from './images';
import { layOutOperatives } from './operativesCard';
import type { Side } from './sides';
import { ORANGE_CSS } from './style';
import { POINTS_PER_MM, Surface } from './Surface';
import { layOutUnitCard, PORTRAIT } from './unitCard';

// A4 with a 3 × 3 grid of 63 × 88 mm cards, the size that fits standard card sleeves.
const PAGE = { width: 210, height: 297 };
const CARD = { width: 63, height: 88 };
const GRID = 3;
const LEFT = (PAGE.width - GRID * CARD.width) / 2;
const TOP = (PAGE.height - GRID * CARD.height) / 2;
const CUT_LINE = 0.1;

type Card = {
  /** Unit cards are landscape, so they lie on their side in the grid. */
  rotated: boolean;
  /** The front, and the sides its content continues on. */
  sides: Side[];
};

/** Lays out the operative selection and every unit, rule, ploy and equipment card for printing. */
export async function createTeamPdf(team: Team): Promise<Blob> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(team.teamName);
  // Print dialogs shrink pages to fit by default, which would make the cards too small.
  pdf.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);

  const cards = await createCards(pdf, team);
  if (cards.length === 0) throw new Error('The team has no cards yet');

  const slots = arrange(cards);
  const slotsPerPage = GRID * GRID;
  for (let start = 0; start < slots.length; start += slotsPerPage) {
    const page = pdf.addPage([PAGE.width * POINTS_PER_MM, PAGE.height * POINTS_PER_MM]);
    slots.slice(start, start + slotsPerPage).forEach((slot, i) => {
      if (!slot) return;
      const x = LEFT + (i % GRID) * CARD.width;
      const y = TOP + Math.floor(i / GRID) * CARD.height;
      Surface.place(page, { x, y, width: CARD.width, rotated: slot.rotated }, slot.side);
    });
    Surface.place(page, { x: 0, y: 0, width: PAGE.width, rotated: false }, drawCutLines);
  }

  const bytes = await pdf.save();
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
}

type Slot = { side: Side; rotated: boolean } | undefined;

/**
 * Puts the sides of a card next to each other, so they can be cut out as one piece and folded. A card that does not
 * fit in the rest of a row lets a later one go first. If there is none, the rest of the row stays empty.
 */
function arrange(cards: Card[]): Slot[] {
  const waiting = [...cards];
  const slots: Slot[] = [];
  while (waiting.length > 0) {
    const free = GRID - (slots.length % GRID);
    const next = waiting.findIndex(({ sides }) => free === GRID || sides.length <= free);
    if (next === -1) {
      slots.push(undefined);
      continue;
    }
    const [{ sides, rotated }] = waiting.splice(next, 1);
    slots.push(...sides.map((side) => ({ side, rotated })));
  }
  return slots;
}

async function createCards(pdf: PDFDocument, team: Team): Promise<Card[]> {
  const [fonts, icons] = await Promise.all([embedFonts(pdf), embedIcons(pdf, ORANGE_CSS)]);

  const units = await Promise.all(team.units.map(async (unit): Promise<Card> => {
    const portrait = await embedPortrait(pdf, unit);
    return { rotated: true, sides: layOutUnitCard(unit, { fonts, icons, portrait, teamName: team.teamName }) };
  }));

  const datacards = datacardSections.flatMap(({ key }) =>
    team[key].map((card): Card => ({ rotated: false, sides: layOutDatacard(card, fonts) })));

  const operatives: Card[] = team.operatives.length > 0
    ? [{ rotated: false, sides: layOutOperatives(team, fonts) }]
    : [];

  return [...operatives, ...units, ...datacards];
}

async function embedPortrait(pdf: PDFDocument, { name, image }: Unit) {
  if (!image) return undefined;
  try {
    return await embedFitted(pdf, image, PORTRAIT.width, PORTRAIT.height);
  } catch {
    throw new Error(`The image of ${name || 'an unnamed unit'} could not be read`);
  }
}

/** Lines run to the edge of the paper, so a ruler can be lined up with them. */
function drawCutLines(surface: Surface) {
  const color = rgb(0, 0, 0);
  for (let i = 0; i <= GRID; i++) {
    surface.rect(LEFT + i * CARD.width - CUT_LINE / 2, 0, CUT_LINE, PAGE.height, color);
    surface.rect(0, TOP + i * CARD.height - CUT_LINE / 2, PAGE.width, CUT_LINE, color);
  }
}
