import { Injectable } from '@nestjs/common';
import {
  LearningGoalStatus,
  TaskStatus,
  type DashboardSummary,
  type DashboardTaskItem,
} from '@devtrack/shared';

import { PrismaService } from '../database/prisma.service';
import { ProjectsService } from '../projects/projects.service';

const UPCOMING_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const DASHBOARD_LIST_LIMIT = 6;

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async getSummaryForUser(userId: string): Promise<DashboardSummary> {
    const now = new Date();
    const upcomingLimit = new Date(now.getTime() + UPCOMING_WINDOW_MS);

    const [
      projectCount,
      taskGroups,
      goalGroups,
      overdueCount,
      overdueRows,
      upcomingRows,
      activeGoals,
      recentProjects,
    ] = await Promise.all([
      this.prisma.project.count({ where: { userId } }),
      this.prisma.task.groupBy({
        by: ['status'],
        where: { project: { userId } },
        _count: { _all: true },
      }),
      this.prisma.learningGoal.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.task.count({
        where: {
          project: { userId },
          status: { not: TaskStatus.DONE },
          dueDate: { lt: now },
        },
      }),
      this.prisma.task.findMany({
        where: {
          project: { userId },
          status: { not: TaskStatus.DONE },
          dueDate: { lt: now },
        },
        include: { project: { select: { name: true } } },
        orderBy: { dueDate: 'asc' },
        take: DASHBOARD_LIST_LIMIT,
      }),
      this.prisma.task.findMany({
        where: {
          project: { userId },
          status: { not: TaskStatus.DONE },
          dueDate: { gte: now, lte: upcomingLimit },
        },
        include: { project: { select: { name: true } } },
        orderBy: { dueDate: 'asc' },
        take: DASHBOARD_LIST_LIMIT,
      }),
      this.prisma.learningGoal.findMany({
        where: { userId, status: LearningGoalStatus.ACTIVE },
        include: { project: { select: { id: true, name: true } } },
        orderBy: [{ targetDate: 'asc' }, { updatedAt: 'desc' }],
        take: DASHBOARD_LIST_LIMIT,
      }),
      this.projectsService.listForUser(userId, { limit: 4, offset: 0 }),
    ]);

    let todoTasks = 0;
    let inProgressTasks = 0;
    let doneTasks = 0;
    for (const row of taskGroups) {
      if (row.status === TaskStatus.TODO) todoTasks += row._count._all;
      else if (row.status === TaskStatus.IN_PROGRESS) inProgressTasks += row._count._all;
      else if (row.status === TaskStatus.DONE) doneTasks += row._count._all;
    }

    let activeGoalCount = 0;
    let completedGoals = 0;
    let totalGoals = 0;
    for (const row of goalGroups) {
      totalGoals += row._count._all;
      if (row.status === LearningGoalStatus.ACTIVE) activeGoalCount += row._count._all;
      else if (row.status === LearningGoalStatus.COMPLETED) completedGoals += row._count._all;
    }

    const toTaskItem = (row: (typeof overdueRows)[number]): DashboardTaskItem => ({
      id: row.id,
      title: row.title,
      status: row.status,
      priority: row.priority,
      dueDate: row.dueDate!.toISOString(),
      projectId: row.projectId,
      projectName: row.project.name,
    });

    return {
      counts: {
        projects: projectCount,
        totalTasks: todoTasks + inProgressTasks + doneTasks,
        todoTasks,
        inProgressTasks,
        doneTasks,
        overdueTasks: overdueCount,
        totalGoals,
        activeGoals: activeGoalCount,
        completedGoals,
      },
      overdueTasks: overdueRows.map(toTaskItem),
      upcomingTasks: upcomingRows.map(toTaskItem),
      activeGoals: activeGoals.map((goal) => ({
        ...goal,
        targetDate: goal.targetDate ? goal.targetDate.toISOString() : null,
        createdAt: goal.createdAt.toISOString(),
        updatedAt: goal.updatedAt.toISOString(),
      })),
      recentProjects: recentProjects.map((project) => ({
        ...project,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
      })),
    };
  }
}
