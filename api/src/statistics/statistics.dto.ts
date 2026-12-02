import { ApiProperty } from '@nestjs/swagger';

// OpenAPI-only response shapes, mirroring the statistics interfaces, so
// clients generated from /docs-json get real types instead of `void`.

export class StatisticsSummaryDto {
  @ApiProperty({ type: Number, example: 3200 })
  income: number;

  @ApiProperty({ type: Number, example: 2150 })
  expenses: number;

  @ApiProperty({ type: Number, example: 1050 })
  balance: number;
}

export class CategoryStatisticDto {
  @ApiProperty({ type: String, example: 'GROCERIES' })
  category: string;

  @ApiProperty({ type: Number, example: 450 })
  amount: number;
}

export class MonthlyStatisticDto {
  @ApiProperty({ type: String, example: '2026-06', description: 'YYYY-MM' })
  month: string;

  @ApiProperty({ type: Number, example: 3000 })
  income: number;

  @ApiProperty({ type: Number, example: 1900 })
  expenses: number;
}

export class MonthlyCategoryStatisticDto {
  @ApiProperty({ type: String, example: '2026-06', description: 'YYYY-MM' })
  month: string;

  @ApiProperty({ type: String, example: 'GROCERIES' })
  category: string;

  @ApiProperty({
    type: Number,
    example: 450,
    description: 'Expenses in that category that month.',
  })
  amount: number;
}

export class CurrencyStatisticDto {
  @ApiProperty({ type: String, example: 'UAH' })
  currency: string;

  @ApiProperty({
    type: Number,
    example: 128,
    description: 'How many transactions use it.',
  })
  count: number;
}
