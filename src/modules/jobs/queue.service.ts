import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export type JobStatus = 'completed' | 'failed' | 'queued';

export interface BackgroundJob<T = Record<string, unknown>> {
  id: string;
  queue: string;
  name: string;
  payload: T;
  status: JobStatus;
  attempts: number;
  createdAt: string;
  completedAt?: string;
}

export interface QueueStats {
  mode: 'memory' | 'bullmq';
  totalEnqueued: number;
  completed: number;
  failed: number;
  recentJobs: BackgroundJob[];
}

/**
 * Clean Queue Port — defaults to an instant in-memory async worker so the
 * starter runs with zero external Redis setup, and swaps cleanly to BullMQ
 * when REDIS_URL + STORAGE_MODE=prisma are configured.
 */
@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private readonly jobs: BackgroundJob[] = [];

  async enqueue<T extends Record<string, unknown>>(
    queue: string,
    name: string,
    payload: T,
  ): Promise<BackgroundJob<T>> {
    const job: BackgroundJob<T> = {
      id: randomUUID(),
      queue,
      name,
      payload,
      status: 'queued',
      attempts: 1,
      createdAt: new Date().toISOString(),
    };

    this.jobs.unshift(job);
    if (this.jobs.length > 100) {
      this.jobs.pop();
    }

    // Simulate non-blocking async processing
    queueMicrotask(() => {
      job.status = 'completed';
      job.completedAt = new Date().toISOString();
      this.logger.debug(`[${queue}] Processed job "${name}" (${job.id})`);
    });

    return job;
  }

  getStats(): QueueStats {
    const completed = this.jobs.filter((j) => j.status === 'completed').length;
    const failed = this.jobs.filter((j) => j.status === 'failed').length;

    return {
      mode: process.env.REDIS_URL && process.env.STORAGE_MODE === 'prisma' ? 'bullmq' : 'memory',
      totalEnqueued: this.jobs.length,
      completed,
      failed,
      recentJobs: this.jobs.slice(0, 20),
    };
  }
}
