import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { QueueService } from '../jobs/queue.service';
import { ProjectEntity } from './domain/project.entity';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { InMemoryProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly repository: InMemoryProjectsRepository,
    private readonly queueService: QueueService,
  ) {}

  findAll(): Promise<ProjectEntity[]> {
    return this.repository.findAll();
  }

  async findOne(id: string): Promise<ProjectEntity> {
    const project = await this.repository.findById(id);
    if (!project) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    return project;
  }

  async create(dto: CreateProjectDto, ownerId: string): Promise<ProjectEntity> {
    const now = new Date().toISOString();
    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const project: ProjectEntity = {
      id: `prj-${randomUUID().slice(0, 8)}`,
      name: dto.name.trim(),
      slug,
      description: dto.description?.trim() || '',
      status: dto.status ?? 'ACTIVE',
      ownerId,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.repository.save(project);
    await this.queueService.enqueue('audit', 'project.created', {
      projectId: saved.id,
      ownerId,
    });
    return saved;
  }

  async update(id: string, dto: UpdateProjectDto): Promise<ProjectEntity> {
    const existing = await this.findOne(id);
    const updated: ProjectEntity = {
      ...existing,
      name: dto.name !== undefined ? dto.name.trim() : existing.name,
      description:
        dto.description !== undefined
          ? dto.description.trim()
          : existing.description,
      status: dto.status ?? existing.status,
      updatedAt: new Date().toISOString(),
    };
    return this.repository.save(updated);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    const existing = await this.findOne(id);
    await this.repository.delete(existing.id);
    await this.queueService.enqueue('audit', 'project.deleted', {
      projectId: existing.id,
    });
    return { deleted: true, id: existing.id };
  }
}
