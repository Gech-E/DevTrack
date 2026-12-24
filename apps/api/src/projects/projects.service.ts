import { Injectable, NotFoundException } from '@nestjs/common';
import type { Project } from '@prisma/client';
import { TaskStatus, type ProjectTaskCounts } from '@devtrack/shared';

import { pageArgs } from '../common/dto/pagination-query.dto';
import { PrismaService } from '../database/prisma.service';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { ListProjectsQueryDto } from './dto/list-projects-query.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';

export type ProjectWithCounts = Project & {
  taskCounts: ProjectTaskCounts;
  goalCount: number;
};

const EMPTY_COUNTS: ProjectTaskCounts = {
  total: 0,
  todo: 0,
  inProgress: 0,
  done: 0,
};

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(
    userId: string,
    query: ListProjectsQueryDto = {},
  ): Promise<ProjectWithCounts[]> {
    const search = query.search?.trim();
    const projects = await this.prisma.project.findMany({
      where: {
        userId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      ...pageArgs(query),
    });

    return this.attachCounts(userId, projects);
  }

  async getForUser(userId: string, projectId: string): Promise<ProjectWithCounts> {
    const project = await this.findOwnedOrThrow(userId, projectId);
    const [enriched] = await this.attachCounts(userId, [project]);
    return enriched!;
  }

  async createForUser(userId: string, dto: CreateProjectDto): Promise<ProjectWithCounts> {
    const project = await this.prisma.project.create({
      data: {
        userId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
      },
    });
    return {
      ...project,
      taskCounts: { ...EMPTY_COUNTS },
      goalCount: 0,
    };
  }

  async updateForUser(
    userId: string,
    projectId: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectWithCounts> {
    await this.findOwnedOrThrow(userId, projectId);

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
      },
    });
    const [enriched] = await this.attachCounts(userId, [updated]);
    return enriched!;
  }

  async deleteForUser(userId: string, projectId: string): Promise<void> {
    await this.findOwnedOrThrow(userId, projectId);
    await this.prisma.project.delete({ where: { id: projectId } });
  }

  private async attachCounts(userId: string, projects: Project[]): Promise<ProjectWithCounts[]> {
    if (projects.length === 0) {
      return [];
    }

    const projectIds = projects.map((project) => project.id);

    const [taskGroups, goalGroups] = await Promise.all([
      this.prisma.task.groupBy({
        by: ['projectId', 'status'],
        where: { projectId: { in: projectIds }, project: { userId } },
        _count: { _all: true },
      }),
      this.prisma.learningGoal.groupBy({
        by: ['projectId'],
        where: { userId, projectId: { in: projectIds } },
        _count: { _all: true },
      }),
    ]);

    const taskCountMap = new Map<string, ProjectTaskCounts>();
    for (const row of taskGroups) {
      const current = taskCountMap.get(row.projectId) ?? { ...EMPTY_COUNTS };
      const count = row._count._all;
      current.total += count;
      if (row.status === TaskStatus.TODO) {
        current.todo += count;
      } else if (row.status === TaskStatus.IN_PROGRESS) {
        current.inProgress += count;
      } else if (row.status === TaskStatus.DONE) {
        current.done += count;
      }
      taskCountMap.set(row.projectId, current);
    }

    const goalCountMap = new Map<string, number>();
    for (const row of goalGroups) {
      if (row.projectId) {
        goalCountMap.set(row.projectId, row._count._all);
      }
    }

    return projects.map((project) => ({
      ...project,
      taskCounts: taskCountMap.get(project.id) ?? { ...EMPTY_COUNTS },
      goalCount: goalCountMap.get(project.id) ?? 0,
    }));
  }

  private async findOwnedOrThrow(userId: string, projectId: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }
}
