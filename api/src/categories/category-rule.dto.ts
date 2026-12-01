import { ApiProperty } from '@nestjs/swagger';

// OpenAPI-only response shape, mirroring CategoryRuleResponse.
export class CategoryRuleDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, example: 'NETFLIX' })
  pattern: string;

  @ApiProperty({ type: String, format: 'uuid' })
  categoryId: string;

  @ApiProperty({ type: String, example: 'SUBSCRIPTIONS' })
  category: string;

  @ApiProperty({ type: Number, example: 0 })
  priority: number;
}
