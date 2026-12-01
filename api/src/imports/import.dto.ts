import { ApiProperty } from '@nestjs/swagger';
import { BANKS } from './types/bank';
import { IMPORT_STATUSES } from './types/import-status';

// OpenAPI-only response shape, mirroring ImportResult.
export class ImportResultDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String })
  fileName: string;

  @ApiProperty({ type: String, enum: BANKS, nullable: true })
  bank: string | null;

  @ApiProperty({ type: String, enum: ['COMPLETED'] })
  status: string;

  @ApiProperty({ type: 'integer', description: 'New transactions added' })
  imported: number;

  @ApiProperty({
    type: 'integer',
    description: 'Transactions skipped as duplicates',
  })
  skipped: number;

  @ApiProperty({ type: 'integer' })
  total: number;
}

// OpenAPI-only response shape, mirroring ImportResponse.
export class ImportDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String })
  fileName: string;

  @ApiProperty({ type: String, enum: BANKS, nullable: true })
  bank: string | null;

  @ApiProperty({ type: String, enum: IMPORT_STATUSES })
  status: string;

  @ApiProperty({
    type: 'integer',
    description: 'Transactions that came from this import',
  })
  transactionCount: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}
