# NestJS Modular Monolith Starter (`v1.0.0`)

[![CI](https://github.com/MIshaqButt/nestjs-modular-monolith-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/MIshaqButt/nestjs-modular-monolith-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](LICENSE)
[![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

An enterprise **NestJS 11 Modular Monolith & Clean Architecture** boilerplate with **JWT access + rotating refresh tokens (with reuse-detection revocation)**, **RBAC (`@Roles`)**, **Swagger/OpenAPI**, **Prisma PostgreSQL schema**, **Redis/BullMQ-ready async job queue**, and **Docker Compose** — with a **zero-config in-memory mode** so you can boot and test every endpoint in 10 seconds.

---

## Architecture

```mermaid
flowchart TB
    Client["Web / Mobile / Swagger UI (/docs)"] --> Pipes["Global ValidationPipe + TransformInterceptor + HttpExceptionFilter"]
    Pipes --> Auth["Auth Module<br/>(scrypt + JWT + Refresh Rotation)"]
    Pipes --> Projects["Projects Module<br/>(RBAC + Clean Repository Port)"]
    Pipes --> Jobs["Jobs Module<br/>(Async Queue Port)"]
    Pipes --> Health["Health Module<br/>(/api/v1/health)"]
    Projects --> Repo["In-Memory Adapter (Default)<br/>or Prisma + PostgreSQL"]
    Projects --> Jobs
    Auth --> Jobs
    Jobs --> Worker["In-Memory Worker (Default)<br/>or Redis + BullMQ"]
```

---

## Key Features

- **Zero-Friction Demo Mode:** Boots immediately with `npm install && npm run start:dev` (no Postgres or Redis required to explore Swagger & test every endpoint).
- **JWT Refresh Token Rotation + Reuse Detection:** Rotating opaque refresh tokens grouped by `familyId`; replaying a revoked token immediately invalidates the entire session family.
- **Role-Based Access Control (RBAC):** Custom `@Roles(Role.ADMIN, Role.MEMBER)` decorator + `JwtAuthGuard` & `RolesGuard`.
- **Standardized API Envelopes:** Global `TransformInterceptor` (`{ success, data, timestamp }`) and `GlobalHttpExceptionFilter` with `requestId`.
- **Zero Native Build Traps:** Uses Node.js built-in `crypto.scryptSync` + `timingSafeEqual` for password hashing (no `node-gyp` / `bcrypt` compilation issues).
- **Production Ready:** Includes `prisma/schema.prisma`, multi-stage `Dockerfile`, `docker-compose.yml` (API + PostgreSQL 16 + Redis 7), and GitHub Actions CI.

---

## 3-Command Quick Start

```bash
git clone https://github.com/MIshaqButt/nestjs-modular-monolith-starter.git
cd nestjs-modular-monolith-starter
npm install && npm run start:dev
```

Open Swagger UI at **http://localhost:3000/docs** or check health at **http://localhost:3000/api/v1/health**.

### Seeded Demo Accounts (In-Memory Mode)

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@modular.dev` | `Admin123!` |
| `MEMBER` | `member@modular.dev` | `Member123!` |

### Docker Compose (API + PostgreSQL 16 + Redis 7)

```bash
docker compose up --build
```

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Liveness, storage mode & queue telemetry |
| `POST` | `/api/v1/auth/register` | Public | Register user & enqueue welcome job |
| `POST` | `/api/v1/auth/login` | Public | Issue JWT access + rotating refresh token |
| `POST` | `/api/v1/auth/refresh` | Public | Rotate refresh token (with reuse detection) |
| `POST` | `/api/v1/auth/logout` | Public | Revoke refresh session family |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Return authenticated user profile |
| `GET` | `/api/v1/projects` | Bearer JWT | List all projects |
| `POST` | `/api/v1/projects` | `ADMIN` / `MEMBER` | Create project & enqueue audit job |
| `PATCH` | `/api/v1/projects/:id` | `ADMIN` / `MEMBER` | Update project |
| `DELETE` | `/api/v1/projects/:id` | `ADMIN` only | Delete project & enqueue audit job |
| `GET` | `/api/v1/jobs` | `ADMIN` only | Inspect background job queue stats |

---

## Verification & Tests

```bash
npm run typecheck
npm test
npm run build
```

---

## Author

Built by **Muhammad Ishaq Butt** — Senior Mobile & Full-Stack Engineer (Flutter · Next.js · NestJS · AI).

- Portfolio: https://mishaqbutt-portfolio.vercel.app
- GitHub: https://github.com/MIshaqButt
- LinkedIn: https://www.linkedin.com/in/mishaqbutt/
- Medium: https://medium.com/@ishaq.info1
