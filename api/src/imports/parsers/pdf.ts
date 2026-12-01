import { fieldOf, isHeaderRow } from './infer-transactions';

const MAX_PAGES = 300;
const MAX_ITEMS = 500_000;

export function isPdf(file: Buffer): boolean {
  // Some writers put a few bytes before the header.
  return file.subarray(0, 1024).includes('%PDF-');
}

type Cell = { text: string; left: number; right: number };
type Line = { y: number; height: number; cells: Cell[] };
type Item = Cell & { y: number; height: number };

/** The PDF's text as rows, with the cells under the header they belong to. */
export async function readPdf(file: Buffer): Promise<string[][]> {
  const pages = await readPages(file);
  if (pages.every((items) => items.length === 0)) {
    throw new Error(
      'This PDF has no text. Scanned statements are not supported',
    );
  }

  return toRows(pages.map(toLines));
}

async function readPages(file: Buffer): Promise<Item[][]> {
  const { getDocumentProxy } = await import('unpdf');

  let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    pdf = await getDocumentProxy(new Uint8Array(file));
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === 'PasswordException'
        ? 'This PDF is protected with a password'
        : 'Could not read this PDF',
      { cause: error },
    );
  }

  try {
    if (pdf.numPages > MAX_PAGES) {
      throw new Error(`This PDF has more than ${MAX_PAGES} pages`);
    }

    const pages: Item[][] = [];
    let total = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      total += items.length;
      if (total > MAX_ITEMS) {
        throw new Error('This PDF has too much text');
      }

      pages.push(
        items.flatMap((item) => {
          if (!('str' in item) || !item.str.trim()) return [];
          const [, , , , left, y] = item.transform as number[];
          return [
            {
              text: item.str,
              left,
              right: left + item.width,
              y,
              height: item.height || 10,
            },
          ];
        }),
      );
      page.cleanup();
    }
    return pages;
  } finally {
    await pdf.loadingTask.destroy();
  }
}

function toLines(items: Item[]): Line[] {
  const lines: { y: number; height: number; items: Item[] }[] = [];
  for (const item of [...items].sort((a, b) => b.y - a.y)) {
    const line = lines.at(-1);
    if (line && line.y - item.y < Math.min(line.height, item.height) * 0.4) {
      line.items.push(item);
    } else {
      lines.push({ y: item.y, height: item.height, items: [item] });
    }
  }

  return lines.map(({ y, height, items: lineItems }) => {
    const cells: Cell[] = [];
    for (const item of lineItems.sort((a, b) => a.left - b.left)) {
      const last = cells.at(-1);
      const gap = last ? item.left - last.right : Infinity;
      // Wider than a space between words: another column.
      if (last && gap < item.height * 0.7) {
        const space = gap > item.height * 0.12 ? ' ' : '';
        last.text += space + item.text;
        last.right = Math.max(last.right, item.right);
      } else {
        cells.push({ text: item.text, left: item.left, right: item.right });
      }
    }
    return {
      y,
      height,
      cells: cells.map((cell) => ({
        ...cell,
        text: cell.text.replace(/\s+/g, ' ').trim(),
      })),
    };
  });
}

// Statements list these apart, in tables with the same columns.
const NOT_COMPLETED =
  /^(pending|reverted|declined|очікують|в обробці|скасован)/i;
const COMPLETED =
  /^(account|completed|booked|all)?\s*transactions\b|^операції/i;

function toRows(pages: Line[][]): string[][] {
  const rows: string[][] = [];
  let header: Cell[] | undefined;
  let isSkipping = false;

  for (const lines of pages) {
    let previous: { row: string[]; y: number } | undefined;

    for (const line of lines) {
      const texts = line.cells.map(({ text }) => text);

      if (isHeaderRow(texts)) {
        if (header && !isSameTable(header, line.cells)) {
          throw new Error('This PDF has tables with different columns');
        }
        // Columns can move between pages.
        if (!header) rows.push(texts);
        header = line.cells;
        previous = undefined;
        continue;
      }

      if (line.cells.length === 1 && NOT_COMPLETED.test(texts[0])) {
        isSkipping = true;
      } else if (line.cells.length === 1 && COMPLETED.test(texts[0])) {
        isSkipping = false;
      }

      if (!header) {
        rows.push(texts);
        continue;
      }
      if (isSkipping) {
        continue;
      }

      const row = placeCells(header, line.cells);
      const fields = header.map(({ text }) => fieldOf(text));
      const textOf = (field: string) =>
        row.filter((_, index) => fields[index] === field).join('');
      const hasMoney = ['amount', 'debit', 'credit'].some((field) =>
        /\d/.test(textOf(field)),
      );

      if (hasMoney) {
        rows.push(row);
        previous = { row, y: line.y };
        continue;
      }

      // The rest of a description that takes several lines.
      const index = fields.indexOf('description');
      const column = header[index];
      const isBelow =
        previous !== undefined && previous.y - line.y < line.height * 1.8;
      const isAligned = line.cells.some(
        ({ left }) => Math.abs(left - column.left) < line.height * 0.5,
      );
      if (previous && isBelow && isAligned && row[index]) {
        previous.row[index] = `${previous.row[index]} ${row[index]}`.trim();
        previous.y = line.y;
      } else {
        previous = undefined;
      }
    }
  }

  return rows;
}

function isSameTable(left: Cell[], right: Cell[]): boolean {
  return (
    left.length === right.length &&
    left.every(({ text }, index) => text === right[index].text)
  );
}

function placeCells(header: Cell[], cells: Cell[]): string[] {
  const row = header.map(() => '');
  for (const cell of cells) {
    const distances = header.map((column) => distance(column, cell));
    const index = distances.indexOf(Math.min(...distances));
    row[index] = `${row[index]} ${cell.text}`.trim();
  }
  return row;
}

/** Text lines up with its header on the left, numbers often on the right. */
function distance(column: Cell, cell: Cell): number {
  return Math.min(
    Math.abs(column.left - cell.left),
    Math.abs(column.right - cell.right),
    Math.abs(column.left + column.right - cell.left - cell.right) / 2,
  );
}
