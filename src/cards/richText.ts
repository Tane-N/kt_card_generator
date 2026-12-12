import type { Color, PDFFont } from 'pdf-lib';
import { indent, keepWhole, keepWithNext, type Piece, stack } from './blocks';
import { colors } from './style';

export type RichTextStyle = {
  font: PDFFont;
  bold: PDFFont;
  size: number;
  color: Color;
  /** Printed in orange capitals wherever it appears. */
  keyword?: string;
};

type Run = { text: string; font: PDFFont; color: Color };

const LINE_HEIGHT = 1.2;
const BASELINE = 0.92; // of the font size, from the top of the line
const PARAGRAPH_GAP = 0.6;
const BULLET = /^(?:[-•]|\*(?!\*))\s+/;

// Text copied from a PDF has a line break at the end of every printed line. Such a line is too long to be
// a heading, and either does not end a sentence or is followed by a lowercase letter.
const WRAPPED_LINE_LENGTH = 30;
const SENTENCE_END = /[.:;!?]["'”’)*]*$/;

/**
 * Wrapped text. Each line of the input is a paragraph, lines starting with "- ", "• " or "* " are
 * bullets, and **double asterisks** make text bold.
 */
export function richText(text: string, width: number, style: RichTextStyle): Piece[] {
  const paragraphs = splitParagraphs(text);

  return paragraphs.flatMap((paragraph, i) => {
    const isBullet = BULLET.test(paragraph);
    const followsBullet = i > 0 && BULLET.test(paragraphs[i - 1]);
    const gap = i === 0 || (isBullet && followsBullet) ? 0 : PARAGRAPH_GAP * style.size;
    const [first, ...rest] = isBullet
      ? bullet(paragraph.replace(BULLET, ''), width, style)
      : lines(paragraph, width, style);
    const pieces = [{ ...first, gap }, ...rest];
    // Such as "you can do one of the following:".
    return paragraph.endsWith(':') && i < paragraphs.length - 1 ? keepWithNext(pieces) : pieces;
  });
}

function splitParagraphs(text: string): string[] {
  const paragraphs: string[] = [];
  let previous = '';
  for (const line of text.split('\n').map((l) => l.trim())) {
    const continues = previous.length >= WRAPPED_LINE_LENGTH && !BULLET.test(line)
      && (!SENTENCE_END.test(previous) || /^\p{Ll}/u.test(line));
    if (line && continues) paragraphs[paragraphs.length - 1] += ` ${line}`;
    else if (line) paragraphs.push(line);
    previous = line;
  }
  return paragraphs;
}

function bullet(text: string, width: number, style: RichTextStyle): Piece[] {
  const offset = style.size * 0.8;
  const dot = stack(lines('•', offset, { ...style, color: colors.orange }));
  return indent(lines(text, width - offset, style), offset, dot);
}

/** One piece per line. A single first or last line is never left alone on a side. */
function lines(text: string, width: number, style: RichTextStyle): Piece[] {
  const { size } = style;
  const wrapped = wrap(parseRuns(text, style), width, size);
  return keepWhole(wrapped.map((line, i): Piece => ({
    gap: 0,
    bond: wrapped.length > 1 && (i === 0 || i === wrapped.length - 2) ? 'firm' : undefined,
    height: size * LINE_HEIGHT,
    draw: (surface, x, y) => {
      for (const run of line) {
        surface.text(run.text, x, y + size * BASELINE, { ...run, size });
        x += run.font.widthOfTextAtSize(run.text, size);
      }
    },
  })));
}

function parseRuns(text: string, { font, bold, color, keyword }: RichTextStyle): Run[] {
  const keywordPattern = keyword && new RegExp(`(?<!\\w)(${escapeRegExp(keyword)})(?!\\w)`, 'i');

  // Splitting on a captured group puts the matches at the odd positions.
  return text.split(/\*\*(.+?)\*\*/).flatMap((part, i): Run[] => {
    if (i % 2) return [{ text: part, font: bold, color }];
    if (!keywordPattern) return [{ text: part, font, color }];
    return part.split(keywordPattern).map((piece, j) =>
      j % 2 ? { text: piece.toUpperCase(), font: bold, color: colors.orange } : { text: piece, font, color },
    );
  });
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Breaks runs into lines. */
function wrap(runs: Run[], maxWidth: number, size: number): Run[][] {
  const result: Run[][] = [];
  let line: Run[] = [];
  for (const word of splitWords(runs)) {
    const longer = line.length ? append(line, word) : word;
    if (line.length && widthOf(longer, size) > maxWidth) {
      result.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line.length) result.push(line);
  return result;
}

/** A word can span several runs, as in "**Dash**,". */
function splitWords(runs: Run[]): Run[][] {
  const words: Run[][] = [[]];
  for (const run of runs) {
    run.text.split(/\s+/).forEach((text, i) => {
      if (i > 0) words.push([]);
      if (text) words[words.length - 1].push({ ...run, text });
    });
  }
  return words.filter((word) => word.length > 0);
}

/** Adds a word to a line, extending the last run if the style is the same. */
function append(line: Run[], [first, ...rest]: Run[]): Run[] {
  const last = line[line.length - 1];
  const joined = last.font === first.font && last.color === first.color
    ? [{ ...last, text: `${last.text} ${first.text}` }]
    : [{ ...last, text: `${last.text} ` }, first];
  return [...line.slice(0, -1), ...joined, ...rest];
}

const widthOf = (line: Run[], size: number) =>
  line.reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);
