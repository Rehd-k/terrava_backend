import type { UserRole } from '../../generated/client.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}
