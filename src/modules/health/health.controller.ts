import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueueService } from '../jobs/queue.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly queueService: QueueService) {}

  @Get()
  @ApiOperation({ summary: 'Service liveness, storage mode & queue telemetry' })
  check() {
    const queue = this.queueService.getStats();
    return {
      status: 'ok',
      service: 'nestjs-modular-monolith-starter',
      version: '1.0.0',
      storageMode: process.env.STORAGE_MODE || 'memory',
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      queue: {
        mode: queue.mode,
        totalEnqueued: queue.totalEnqueued,
        completed: queue.completed,
      },
    };
  }
}
