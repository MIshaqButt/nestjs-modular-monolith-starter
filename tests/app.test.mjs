import test from 'node:test';
import assert from 'node:assert/strict';
import 'reflect-metadata';
import { JwtService } from '@nestjs/jwt';
import { hashPassword, verifyPassword } from '../dist/modules/auth/password.util.js';
import { QueueService } from '../dist/modules/jobs/queue.service.js';
import { AuthService } from '../dist/modules/auth/auth.service.js';
import { InMemoryProjectsRepository } from '../dist/modules/projects/projects.repository.js';
import { ProjectsService } from '../dist/modules/projects/projects.service.js';

test('scrypt password hashing verifies valid passwords and rejects wrong ones', () => {
  const hash = hashPassword('EnterprisePass2026!');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('EnterprisePass2026!', hash), true);
  assert.equal(verifyPassword('WrongPassword!', hash), false);
});

test('AuthService issues JWTs, rotates refresh tokens, and revokes family on token reuse', async () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const queue = new QueueService();
  const auth = new AuthService(jwt, queue);

  const login = await auth.login({
    email: 'admin@modular.dev',
    password: 'Admin123!',
  });
  assert.equal(login.user.role, 'ADMIN');
  assert.ok(login.accessToken.length > 20);
  assert.ok(login.refreshToken.length >= 64);

  const rotated = await auth.refresh(login.refreshToken);
  assert.notEqual(rotated.refreshToken, login.refreshToken);

  // Replaying the old refresh token must fail and revoke the entire session family
  await assert.rejects(
    () => auth.refresh(login.refreshToken),
    /reuse detected/i,
  );
  await assert.rejects(
    () => auth.refresh(rotated.refreshToken),
    /reuse detected/i,
  );
});

test('ProjectsService performs CRUD and enqueues background audit jobs', async () => {
  const repo = new InMemoryProjectsRepository();
  const queue = new QueueService();
  const service = new ProjectsService(repo, queue);

  const initial = await service.findAll();
  assert.equal(initial.length, 2);

  const created = await service.create(
    { name: 'AI Billing Engine', description: 'Usage-based metering' },
    'usr-admin-001',
  );
  assert.equal(created.slug, 'ai-billing-engine');
  assert.equal(created.status, 'ACTIVE');

  const updated = await service.update(created.id, { status: 'PAUSED' });
  assert.equal(updated.status, 'PAUSED');

  const removed = await service.remove(created.id);
  assert.equal(removed.deleted, true);

  // Wait one microtask tick for async queue worker
  await Promise.resolve();
  const stats = queue.getStats();
  assert.ok(stats.totalEnqueued >= 2);
  assert.ok(stats.completed >= 2);
});
