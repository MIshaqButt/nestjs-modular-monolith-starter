import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role, Roles } from '../../common/decorators/roles.decorator';
import { QueueService } from './queue.service';

@ApiTags('Jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly queueService: QueueService) {}

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Inspect background job queue telemetry (ADMIN only)' })
  getQueueStats() {
    return this.queueService.getStats();
  }
}
