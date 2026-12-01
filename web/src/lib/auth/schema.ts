import * as z from 'zod';
import { AuthControllerLoginBody } from '@/lib/api/generated/zod/auth/auth.zod';

const PASSWORD_LENGTH = 'Password must be 8 to 72 characters';

// Length limits come from the OpenAPI spec. The spec doesn't mark `email` as
// an email format, so that part is added here.
export const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Enter a valid email address')),
  password: z
    .string()
    .refine(
      (value) =>
        AuthControllerLoginBody.shape.password.safeParse(value).success,
      PASSWORD_LENGTH,
    ),
});
