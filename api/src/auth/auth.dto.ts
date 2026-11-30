import { ApiProperty } from '@nestjs/swagger';

// OpenAPI-only response shapes for the auth endpoints. They mirror
// AuthTokenResponse and PublicUser so clients generated from /docs-json
// (the web app uses Orval) get real types instead of `void`.

export class AuthTokenDto {
  @ApiProperty({ type: String, description: 'JWT bearer token' })
  access_token: string;
}

export class PublicUserDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, example: 'ada@example.com' })
  email: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;
}
