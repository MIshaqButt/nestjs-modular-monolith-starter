import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { ProjectsModule } from './modules/projects/projects.module';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-in-prod',
      signOptions: { expiresIn: '15m' },
    }),
    JobsModule,
    HealthModule,
    AuthModule,
    ProjectsModule,
  ],
})
export class AppModule {}
