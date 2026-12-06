export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export interface ProjectEntity {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: ProjectStatus;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}
