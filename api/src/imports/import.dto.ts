import { ApiProperty } from '@nestjs/swagger';
import { BANKS } from './types/bank';

// OpenAPI-only response shape, mirroring ImportResult.
export class ImportResultDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String })
  fileName: string;

  @ApiProperty({ type: String, enum: BANKS })
  bank: string;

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
