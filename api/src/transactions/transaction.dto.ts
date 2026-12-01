import { ApiProperty } from '@nestjs/swagger';
import {
  MAX_AMOUNT,
  TRANSACTION_TYPES,
} from './interfaces/transaction.interface';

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

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  importId: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Chosen by the user. Null leaves it to the category rules.',
  })
  categoryId: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}

class TransactionBody {
  @ApiProperty({ type: String, format: 'date', example: '2026-01-31' })
  date: string;

  @ApiProperty({ type: String })
  description: string;

  @ApiProperty({ type: String, nullable: true, required: false })
  merchant?: string | null;

  @ApiProperty({
    type: Number,
    example: 12.99,
    minimum: 0,
    exclusiveMinimum: true,
    maximum: MAX_AMOUNT,
  })
  amount: number;

  @ApiProperty({ type: String, enum: TRANSACTION_TYPES })
  type: string;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    required: false,
    description:
      'Null leaves it to the category rules. Omit it when editing to keep it.',
  })
  categoryId?: string | null;
}

export class CreateTransactionBody extends TransactionBody {
  @ApiProperty({ type: String, example: 'EUR', description: 'ISO 4217 code' })
  currency: string;
}

export class UpdateTransactionBody extends TransactionBody {
  @ApiProperty({
    type: String,
    example: 'EUR',
    description: 'ISO 4217 code. Ignored for imported transactions.',
    nullable: true,
    required: false,
  })
  currency?: string | null;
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
