import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomUUID } from 'node:crypto';
import { Role } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { QueueService } from '../jobs/queue.service';
import { PublicUser, UserEntity } from './domain/user.entity';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { hashPassword, verifyPassword } from './password.util';

interface RefreshSession {
  userId: string;
  familyId: string;
  revoked: boolean;
  expiresAt: number;
}

export interface AuthTokensResponse {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

@Injectable()
export class AuthService {
  private readonly users = new Map<string, UserEntity>();
  private readonly refreshSessions = new Map<string, RefreshSession>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly queueService: QueueService,
  ) {
    this.seedDemoUsers();
  }

  private seedDemoUsers(): void {
    const now = new Date().toISOString();
    const demoUsers: UserEntity[] = [
      {
        id: 'usr-admin-001',
        email: 'admin@modular.dev',
        name: 'System Admin',
        role: Role.ADMIN,
        passwordHash: hashPassword('Admin123!'),
        createdAt: now,
      },
      {
        id: 'usr-member-001',
        email: 'member@modular.dev',
        name: 'Product Engineer',
        role: Role.MEMBER,
        passwordHash: hashPassword('Member123!'),
        createdAt: now,
      },
    ];

    for (const user of demoUsers) {
      this.users.set(user.email.toLowerCase(), user);
    }
  }

  async register(dto: RegisterDto): Promise<AuthTokensResponse> {
    const email = dto.email.toLowerCase().trim();
    if (this.users.has(email)) {
      throw new ConflictException('An account with this email already exists');
    }

    const user: UserEntity = {
      id: `usr-${randomUUID().slice(0, 8)}`,
      email,
      name: dto.name.trim(),
      role: dto.role ?? Role.MEMBER,
      passwordHash: hashPassword(dto.password),
      createdAt: new Date().toISOString(),
    };

    this.users.set(email, user);
    await this.queueService.enqueue('notifications', 'user.welcome_email', {
      userId: user.id,
      email: user.email,
    });

    return this.issueTokenPair(user);
  }

  async login(dto: LoginDto): Promise<AuthTokensResponse> {
    const email = dto.email.toLowerCase().trim();
    const user = this.users.get(email);
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokenPair(user);
  }

  /**
   * Rotating Refresh Token with Reuse Detection:
   * - Valid token is immediately revoked and exchanged for a fresh pair.
   * - If a previously revoked token is replayed, the entire token family is revoked.
   */
  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    const session = this.refreshSessions.get(refreshToken);
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (session.revoked) {
      this.revokeFamily(session.familyId);
      throw new UnauthorizedException(
        'Refresh token reuse detected — session family revoked',
      );
    }

    if (Date.now() > session.expiresAt) {
      session.revoked = true;
      throw new UnauthorizedException('Refresh token expired');
    }

    session.revoked = true;

    const user = Array.from(this.users.values()).find(
      (u) => u.id === session.userId,
    );
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return this.issueTokenPair(user, session.familyId);
  }

  logout(refreshToken: string): { revoked: boolean } {
    const session = this.refreshSessions.get(refreshToken);
    if (session) {
      this.revokeFamily(session.familyId);
      return { revoked: true };
    }
    return { revoked: false };
  }

  private revokeFamily(familyId: string): void {
    for (const session of this.refreshSessions.values()) {
      if (session.familyId === familyId) {
        session.revoked = true;
      }
    }
  }

  private async issueTokenPair(
    user: UserEntity,
    familyId: string = randomUUID(),
  ): Promise<AuthTokensResponse> {
    const payload: AuthenticatedUser = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };

    const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-in-prod',
      expiresIn: expiresIn as '15m',
    });

    const refreshToken = randomBytes(32).toString('hex');
    this.refreshSessions.set(refreshToken, {
      userId: user.id,
      familyId,
      revoked: false,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const { passwordHash: _ignored, ...publicUser } = user;
    return {
      user: publicUser,
      accessToken,
      refreshToken,
      expiresIn,
    };
  }
}
