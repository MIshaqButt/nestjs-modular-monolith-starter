import { Injectable } from '@nestjs/common';
import { ProjectEntity } from './domain/project.entity';

export interface IProjectsRepository {
  findAll(): Promise<ProjectEntity[]>;
  findById(id: string): Promise<ProjectEntity | undefined>;
  save(project: ProjectEntity): Promise<ProjectEntity>;
  delete(id: string): Promise<boolean>;
}

/**
 * In-Memory Repository Adapter (implements Clean Architecture Port).
 * Swap with a PrismaProjectsRepository when STORAGE_MODE=prisma.
 */
@Injectable()
export class InMemoryProjectsRepository implements IProjectsRepository {
  private readonly store = new Map<string, ProjectEntity>();

  constructor() {
    const now = new Date().toISOString();
    const seed: ProjectEntity[] = [
      {
        id: 'prj-001',
        name: 'Core Identity Service',
        slug: 'core-identity-service',
        description: 'JWT refresh rotation, RBAC policies & audit logging',
        status: 'ACTIVE',
        ownerId: 'usr-admin-001',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'prj-002',
        name: 'Async Webhook Dispatcher',
        slug: 'async-webhook-dispatcher',
        description: 'BullMQ-backed event fan-out with exponential retries',
        status: 'ACTIVE',
        ownerId: 'usr-member-001',
        createdAt: now,
        updatedAt: now,
      },
    ];
    for (const item of seed) {
      this.store.set(item.id, item);
    }
  }

  async findAll(): Promise<ProjectEntity[]> {
    return Array.from(this.store.values());
  }

  async findById(id: string): Promise<ProjectEntity | undefined> {
    return this.store.get(id);
  }

  async save(project: ProjectEntity): Promise<ProjectEntity> {
    this.store.set(project.id, project);
    return project;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}
