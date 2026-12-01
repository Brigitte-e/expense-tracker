import { ApiProperty } from '@nestjs/swagger';

// OpenAPI-only response shapes, mirroring CategoryResponse.

export class CategoryPatternDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, example: 'NETFLIX' })
  pattern: string;

  @ApiProperty({ type: Number, example: 0 })
  priority: number;
}

export class CategoryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, example: 'SUBSCRIPTIONS' })
  name: string;

  @ApiProperty({ type: [CategoryPatternDto] })
  rules: CategoryPatternDto[];
}
