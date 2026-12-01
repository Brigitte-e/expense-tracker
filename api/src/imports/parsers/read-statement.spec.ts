import { BadRequestException } from '@nestjs/common';
import { readStatement } from './read-statement';

const read = async (text: string | Buffer) =>
  (await readStatement(Buffer.from(text as string))).transactions;
const day = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

describe('any spreadsheet layout', () => {
  it('reads semicolons, decimal commas and a Windows-1251 Ukrainian header', async () => {
    const text =
      'Дата операції;Опис операції;Сума в валюті картки (UAH);Сума в валюті операції;Комісія;Залишок\n' +
      '01.02.2026;Сільпо;-1 234,50;-30,00;0,00;100,00\n';
    const bytes = Buffer.from(
      [...text].map((char) => {
        const code = char.charCodeAt(0);
        if (char === 'і') return 0xb3;
        return code >= 0x410 && code <= 0x44f ? code - 0x350 : code;
      }),
    );
    const [transaction] = await read(bytes);
    expect(transaction).toMatchObject({
      description: 'Сільпо',
      amount: 1234.5,
      currency: 'UAH',
      type: 'EXPENSE',
    });
    expect(day(transaction.date)).toBe('2026-2-1');
  });

  it('reads separate columns for money in and out', async () => {
    await expect(
      read(
        'Statement in GBP\nDate,Details,Paid out,Paid in,Balance\n2026-02-01,Shop,5.00,,95.00\n2026-02-02,Salary,,10.00,105.00\n',
      ),
    ).resolves.toMatchObject([
      { amount: 5, type: 'EXPENSE', currency: 'GBP' },
      { amount: 10, type: 'INCOME', currency: 'GBP' },
    ]);
  });

  it('takes the direction from a type column', async () => {
    await expect(
      read(
        'Date,Description,Amount,Type,Currency\n2026-02-01,Shop,5.00,Debit,EUR\n2026-02-02,Pay,9.00,Credit,EUR\n',
      ),
    ).resolves.toMatchObject([{ type: 'EXPENSE' }, { type: 'INCOME' }]);
  });

  it('learns month-first dates from the whole column', async () => {
    const result = await read(
      'Date,Description,Amount USD\n03/04/2026,A,-1.00\n03/31/2026,B,-2.00\n',
    );
    expect(result.map(({ date }) => day(date))).toEqual([
      '2026-3-4',
      '2026-3-31',
    ]);
  });

  it('leaves out what was not completed, totals and balances', async () => {
    await expect(
      read(
        'Date,Description,Amount EUR,Status\n,Total,-9.00,\n01.02.2026,Opening balance,50.00,\n01.02.2026,A,-1.00,Done\n01.02.2026,B,-2.00,Pending\n',
      ),
    ).resolves.toMatchObject([{ description: 'A' }]);
  });

  it.each([
    ['no columns', 'hello', 'Could not find the date'],
    ['date', 'Date,Description,Amount EUR\n03/04/2026,A,-1.00', 'day from the'],
    ['sign', 'Date,Description,Amount EUR\n2026-02-01,A,1.00', 'have no sign'],
    ['currency', 'Date,Description,Amount\n2026-02-01,A,-1.00', 'the currency'],
    [
      'decimals',
      'Date,Description,Amount EUR\n2026-02-01,A,"-1,234"',
      'the decimals',
    ],
    [
      'two amounts',
      'Date,Description,Amount EUR,Amount USD\n2026-02-01,A,-1.00,-2.00',
      'choose between',
    ],
    ['bad date', 'Date,Description,Amount EUR\n31.02.2026,A,-1.00', 'read the'],
    [
      'unreadable amount',
      'Date,Description,Amount EUR\n01.02.2026,A,-1.00\n01.02.2026,B,1-2',
      'read the amount',
    ],
    [
      'inverted signs',
      'Date,Description,Amount EUR,Balance\n01.02.2026,A,1.00,10.00\n02.02.2026,B,2.00,8.00\n03.02.2026,C,3.00,5.00\n04.02.2026,D,-4.00,9.00',
      "don't match the balance",
    ],
  ])('rejects an unclear file: %s', async (_, text, message) => {
    const error: unknown = await read(text).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as Error).message).toContain(message);
  });
});

type Text = [x: number, y: number, text: string];

/** A PDF with the texts placed on its pages. */
function pdf(...pages: Text[][]): Buffer {
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}]>>`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
    ...pages.flatMap((texts, i) => {
      const stream = texts
        .map(([x, y, text]) => `BT /F 10 Tf ${x} ${y} Td (${text}) Tj ET`)
        .join('\n');
      return [
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Resources<</Font<</F 3 0 R>>>>/Contents ${5 + i * 2} 0 R>>`,
        `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
      ];
    }),
  ];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj${object}endobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  return Buffer.from(
    `${body}trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`,
    'latin1',
  );
}

const header = (y: number): Text[] => [
  [40, y, 'Date'],
  [140, y, 'Description'],
  [330, y, 'Money out'],
  [430, y, 'Money in'],
  [520, y, 'Balance'],
];

describe('PDF statements', () => {
  it('reads columns, wrapped descriptions and several pages', async () => {
    const file = pdf(
      [
        [40, 780, 'EUR Statement'],
        ...header(700),
        [40, 680, '1 Feb 2026'],
        [140, 680, 'Lidl'],
        [350, 680, '12.50'],
        [530, 680, '87.50'],
        [140, 667, 'Barcelona'],
        [40, 30, 'Page 1 of 2'],
      ],
      [
        ...header(700),
        [40, 680, '2 Feb 2026'],
        [140, 680, 'Salary'],
        [440, 680, '1,000.00'],
        [520, 680, '1,087.50'],
      ],
    );
    const result = await read(file);
    expect(result).toMatchObject([
      {
        description: 'Lidl Barcelona',
        amount: 12.5,
        currency: 'EUR',
        type: 'EXPENSE',
      },
      { description: 'Salary', amount: 1000, type: 'INCOME' },
    ]);
    expect(day(result[0].date)).toBe('2026-2-1');
  });

  it('leaves out the table of reverted transactions', async () => {
    const row = (y: number, name: string): Text[] => [
      [40, y, '1 Feb 2026'],
      [140, y, name],
      [350, y, '12.50'],
    ];
    const file = pdf([
      [40, 780, 'EUR Statement'],
      [40, 740, 'Reverted transactions'],
      ...header(700),
      ...row(680, 'Reverted'),
      [40, 640, 'Account transactions'],
      ...header(620),
      ...row(600, 'Kept'),
    ]);
    await expect(read(file)).resolves.toMatchObject([{ description: 'Kept' }]);
  });

  it.each([
    ['a scan', pdf([]), 'no text'],
    ['a broken file', Buffer.from('%PDF-1.4 oops'), 'Could not read this PDF'],
    ['other text', pdf([[40, 700, 'A letter']]), 'Could not find the date'],
  ])('explains why it cannot read %s', async (_, file, message) => {
    await expect(read(file)).rejects.toThrow(message);
  });
});
