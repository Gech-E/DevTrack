import { Test, type TestingModule } from '@nestjs/testing';
import { LearningGoalStatus, TaskPriority, TaskStatus } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let prisma: {
    project: { count: jest.Mock };
    task: { groupBy: jest.Mock; count: jest.Mock; findMany: jest.Mock };
    learningGoal: { groupBy: jest.Mock; findMany: jest.Mock };
  };
  let projectsService: { listForUser: jest.Mock };

  beforeEach(async () => {
    prisma = {
      project: { count: jest.fn().mockResolvedValue(2) },
      task: {
        groupBy: jest.fn().mockResolvedValue([
          { status: TaskStatus.TODO, _count: { _all: 3 } },
          { status: TaskStatus.IN_PROGRESS, _count: { _all: 1 } },
          { status: TaskStatus.DONE, _count: { _all: 4 } },
        ]),
        count: jest.fn().mockResolvedValue(1),
        findMany: jest
          .fn()
          .mockResolvedValueOnce([
            {
              id: 'task_overdue',
              title: 'Finish migration',
              status: TaskStatus.TODO,
              priority: TaskPriority.HIGH,
              dueDate: new Date('2026-01-01T12:00:00.000Z'),
              projectId: 'proj_1',
              project: { name: 'DevTrack' },
            },
          ])
          .mockResolvedValueOnce([]),
      },
      learningGoal: {
        groupBy: jest.fn().mockResolvedValue([
          { status: LearningGoalStatus.ACTIVE, _count: { _all: 2 } },
          { status: LearningGoalStatus.COMPLETED, _count: { _all: 1 } },
        ]),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'goal_1',
            userId: 'user_1',
            projectId: 'proj_1',
            project: { id: 'proj_1', name: 'DevTrack' },
            title: 'Ship v1',
            description: null,
            status: LearningGoalStatus.ACTIVE,
            targetDate: new Date('2027-01-01T12:00:00.000Z'),
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          },
        ]),
      },
    };
    projectsService = {
      listForUser: jest.fn().mockResolvedValue([
        {
          id: 'proj_1',
          userId: 'user_1',
          name: 'DevTrack',
          description: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          taskCounts: { total: 8, todo: 3, inProgress: 1, done: 4 },
          goalCount: 1,
        },
      ]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prisma },
        { provide: ProjectsService, useValue: projectsService },
      ],
    }).compile();

    service = module.get(DashboardService);
  });

  it('aggregates workspace metrics, overdue tasks, active goals, and recent projects', async () => {
    const summary = await service.getSummaryForUser('user_1');

    expect(summary.counts).toEqual({
      projects: 2,
      totalTasks: 8,
      todoTasks: 3,
      inProgressTasks: 1,
      doneTasks: 4,
      overdueTasks: 1,
      totalGoals: 3,
      activeGoals: 2,
      completedGoals: 1,
    });
    expect(summary.overdueTasks).toEqual([
      {
        id: 'task_overdue',
        title: 'Finish migration',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: '2026-01-01T12:00:00.000Z',
        projectId: 'proj_1',
        projectName: 'DevTrack',
      },
    ]);
    expect(summary.activeGoals[0]?.title).toBe('Ship v1');
    expect(summary.recentProjects[0]?.taskCounts?.done).toBe(4);
    expect(projectsService.listForUser).toHaveBeenCalledWith('user_1', { limit: 4, offset: 0 });
  });
});
