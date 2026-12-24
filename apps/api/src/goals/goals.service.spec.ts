import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { LearningGoalStatus } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { GoalsService } from './goals.service';

describe('GoalsService', () => {
  let service: GoalsService;
  let prisma: {
    learningGoal: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    project: {
      findFirst: jest.Mock;
    };
  };

  const goal = {
    id: 'goal_1',
    userId: 'user_1',
    projectId: null,
    title: 'Master NestJS',
    description: null,
    status: LearningGoalStatus.ACTIVE,
    targetDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    project: null,
  };

  beforeEach(async () => {
    prisma = {
      learningGoal: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      project: {
        findFirst: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [GoalsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(GoalsService);
  });

  it('lists goals for the authenticated user with project include', async () => {
    prisma.learningGoal.findMany.mockResolvedValue([goal]);

    const result = await service.listForUser('user_1');

    expect(prisma.learningGoal.findMany).toHaveBeenCalledWith({
      where: { userId: 'user_1' },
      include: { project: { select: { id: true, name: true } } },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      take: 100,
      skip: 0,
    });
    expect(result).toEqual([goal]);
  });

  it('applies status, projectId, and search filters when listing goals', async () => {
    prisma.learningGoal.findMany.mockResolvedValue([]);

    await service.listForUser('user_1', {
      status: LearningGoalStatus.ACTIVE,
      projectId: 'proj_1',
      search: ' nest ',
    });

    expect(prisma.learningGoal.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user_1',
        status: LearningGoalStatus.ACTIVE,
        projectId: 'proj_1',
        OR: [
          { title: { contains: 'nest', mode: 'insensitive' } },
          { description: { contains: 'nest', mode: 'insensitive' } },
        ],
      },
      include: { project: { select: { id: true, name: true } } },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      take: 100,
      skip: 0,
    });
  });

  it('rejects access to another user goal', async () => {
    prisma.learningGoal.findFirst.mockResolvedValue(null);

    await expect(service.getForUser('user_1', 'goal_other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
