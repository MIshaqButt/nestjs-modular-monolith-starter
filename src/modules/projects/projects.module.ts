import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { InMemoryProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  controllers: [ProjectsController],
  providers: [InMemoryProjectsRepository, ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
