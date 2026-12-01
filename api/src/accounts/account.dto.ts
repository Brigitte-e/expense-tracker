import { ApiProperty } from '@nestjs/swagger';
import { BANKS } from '../imports/types/bank';

// OpenAPI-only response shape, mirroring AccountResponse.
export class AccountDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String, enum: BANKS })
  bank: string;

  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}
