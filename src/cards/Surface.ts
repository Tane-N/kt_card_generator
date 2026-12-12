import {
  concatTransformationMatrix, popGraphicsState, pushGraphicsState,
  type Color, type PDFFont, type PDFImage, type PDFPage,
} from 'pdf-lib';

export const POINTS_PER_MM = 72 / 25.4;

export type TextStyle = { font: PDFFont; size: number; color: Color };
type Align = 'left' | 'center' | 'right';

/** Where a card goes, in mm from the page's top left corner. `width` is the space it takes on the page. */
export type Placement = { x: number; y: number; width: number; rotated: boolean };

/** Draws in mm with the origin at the card's top left corner and y pointing down. */
export class Surface {
  private readonly page: PDFPage;

  private constructor(page: PDFPage) {
    this.page = page;
  }

  /** Runs `draw` with the origin moved onto a card. A rotated card reads from top to bottom. */
  static place(page: PDFPage, { x, y, width, rotated }: Placement, draw: (surface: Surface) => void) {
    const k = POINTS_PER_MM;
    const top = page.getHeight() - y * k;
    page.pushOperators(
      pushGraphicsState(),
      rotated
        ? concatTransformationMatrix(0, -k, k, 0, (x + width) * k, top)
        : concatTransformationMatrix(k, 0, 0, k, x * k, top),
    );
    draw(new Surface(page));
    page.pushOperators(popGraphicsState());
  }

  rect(x: number, y: number, width: number, height: number, color: Color) {
    this.page.drawRectangle({ x, y: -y - height, width, height, color });
  }

  outline(x: number, y: number, width: number, height: number, thickness: number, color: Color) {
    this.page.drawRectangle({ x, y: -y - height, width, height, borderWidth: thickness, borderColor: color });
  }

  /** An unfilled circle around (x, y). */
  circle(x: number, y: number, radius: number, thickness: number, color: Color) {
    this.page.drawCircle({ x, y: -y, size: radius, borderWidth: thickness, borderColor: color });
  }

  /** A filled shape, given as an SVG path relative to (x, y). */
  shape(path: string, x: number, y: number, color: Color) {
    this.page.drawSvgPath(path, { x, y: -y, color });
  }

  image(image: PDFImage, x: number, y: number, width: number, height: number) {
    this.page.drawImage(image, { x, y: -y - height, width, height });
  }

  /** `x` is the left edge, centre or right edge of the text, depending on `align`. */
  text(text: string, x: number, baseline: number, { font, size, color }: TextStyle, align: Align = 'left') {
    const width = font.widthOfTextAtSize(text, size);
    const left = { left: x, center: x - width / 2, right: x - width }[align];
    this.page.drawText(text, { x: left, y: -baseline, font, size, color });
  }
}

/** The style, with its size reduced if that is needed to keep the text within `maxWidth`. */
export function shrinkToWidth(text: string, style: TextStyle, maxWidth: number): TextStyle {
  const width = style.font.widthOfTextAtSize(text, style.size);
  return width > maxWidth ? { ...style, size: (style.size * maxWidth) / width } : style;
}
