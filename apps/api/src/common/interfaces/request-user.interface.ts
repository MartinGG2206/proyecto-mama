import { RoleCode } from '@prisma/client';

export interface RequestUser {
  id: string;
  email?: string | null;
  role: RoleCode;
  customerId?: string | null;
}
