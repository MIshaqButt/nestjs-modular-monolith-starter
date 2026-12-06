import { Role } from '../../../common/decorators/roles.decorator';

export interface UserEntity {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<UserEntity, 'passwordHash'>;
