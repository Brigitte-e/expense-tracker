import { ApiProperty } from '@nestjs/swagger';
import { CATEGORIES } from '../categories/category-rules';
import { TRANSACTION_TYPES } from './interfaces/transaction.interface';

// OpenAPI-only response shapes, mirroring Transaction and TransactionPage, so
// clients generated from /docs-json get real types instead of `void`.

export class TransactionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'date-time' })
  date: string;

  @ApiProperty({ type: String })
  description: string;

  @ApiProperty({ type: String, nullable: true })
  merchant: string | null;

  @ApiProperty({ type: Number, example: 12.99 })
  amount: number;

  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: String, enum: TRANSACTION_TYPES })
  type: string;

  @ApiProperty({ type: String, enum: CATEGORIES })
  category: string;

  @ApiProperty({ type: String, format: 'uuid' })
  accountId: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  importId: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}

export class TransactionPageDto {
  @ApiProperty({ type: [TransactionDto] })
  items: TransactionDto[];

  @ApiProperty({
    type: 'integer',
    description: 'Matching transactions across all pages',
  })
  total: number;

  @ApiProperty({ type: 'integer' })
  page: number;

  @ApiProperty({ type: 'integer' })
  pageSize: number;
}
