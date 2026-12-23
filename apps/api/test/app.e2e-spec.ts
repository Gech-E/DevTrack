import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

type Session = {
  email: string;
  agent: ReturnType<typeof request.agent>;
};

const PASSWORD = 'correct-horse-battery';
const runId = Date.now().toString(36);

function extractCookie(setCookie: string[] | string | undefined, name: string): string | undefined {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const match = list.find((cookie) => cookie.startsWith(`${name}=`));
  return match?.split(';')[0]?.slice(name.length + 1);
}

describe('DevTrack API (e2e)', () => {
  let app: NestExpressApplication;
  const sessions: Session[] = [];

  const http = () => request(app.getHttpServer());

  async function register(label: string): Promise<Session> {
    const email = `e2e-${label}-${runId}@devtrack.local`;
    const agent = request.agent(app.getHttpServer());
    const response = await agent
      .post('/api/v1/auth/register')
      .send({ email, password: PASSWORD, name: `E2E ${label}` })
      .expect(201);

    expect(response.body.user.email).toBe(email);
    expect(response.body).not.toHaveProperty('accessToken');
    expect(response.body).not.toHaveProperty('refreshToken');
    expect(extractCookie(response.headers['set-cookie'], 'devtrack_access')).toBeTruthy();
    expect(extractCookie(response.headers['set-cookie'], 'devtrack_refresh')).toBeTruthy();

    const session: Session = { email, agent };
    sessions.push(session);
    return session;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    // Same bootstrap as production, so tests cannot drift from main.ts.
    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    for (const session of sessions) {
      await session.agent
        .delete('/api/v1/auth/me')
        .send({ password: PASSWORD })
        .catch(() => undefined);
    }
    await app.close();
  });

  describe('health and platform headers', () => {
    it('reports liveness without touching the database', async () => {
      const response = await http().get('/health/live').expect(200);
      expect(response.body.status).toBe('ok');
    });

    it('reports readiness with database status', async () => {
      for (const path of ['/health', '/health/ready']) {
        const response = await http().get(path).expect(200);
        expect(response.body).toMatchObject({ service: 'DevTrack', status: 'ok', database: 'up' });
      }
    });

    it('sends security headers, CORS credentials, a request id, and hides the framework', async () => {
      const response = await http()
        .get('/health/live')
        .set('Origin', 'http://localhost:3000')
        .set('X-Request-Id', 'trace-abc-12345');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['content-security-policy']).toContain("default-src 'none'");
      expect(response.headers['access-control-allow-credentials']).toBe('true');
      expect(response.headers['x-request-id']).toBe('trace-abc-12345');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });

    it('returns a consistent error shape with the request id', async () => {
      const response = await http().get('/api/v1/projects').expect(401);

      expect(response.body).toMatchObject({ statusCode: 401 });
      expect(response.body.requestId).toBe(response.headers['x-request-id']);
    });
  });

  describe('authentication', () => {
    it('registers, logs in, rotates httpOnly refresh cookies and logs out', async () => {
      const session = await register('auth');

      await http()
        .post('/api/v1/auth/register')
        .send({ email: session.email, password: PASSWORD, name: 'Duplicate' })
        .expect(409);

      const agent = request.agent(app.getHttpServer());
      const login = await agent
        .post('/api/v1/auth/login')
        .send({ email: session.email.toUpperCase(), password: PASSWORD })
        .expect(200);
      expect(login.body.user.email).toBe(session.email);
      expect(login.body.user).not.toHaveProperty('passwordHash');
      const firstRefresh = extractCookie(login.headers['set-cookie'], 'devtrack_refresh');
      expect(firstRefresh).toBeTruthy();

      const refreshed = await agent.post('/api/v1/auth/refresh').expect(200);
      expect(refreshed.body).toEqual({ ok: true });
      const secondRefresh = extractCookie(refreshed.headers['set-cookie'], 'devtrack_refresh');
      expect(secondRefresh).toBeTruthy();
      expect(secondRefresh).not.toBe(firstRefresh);

      // Replaying the rotated token straight away is treated as a race: rejected, while the new
      // token stays valid.
      await http().post('/api/v1/auth/refresh').send({ refreshToken: firstRefresh }).expect(401);

      await agent.post('/api/v1/auth/refresh').expect(200);

      await agent.post('/api/v1/auth/logout').expect(204);
      await agent.post('/api/v1/auth/refresh').expect(401);
    });

    it('gives the same generic error for unknown emails and wrong passwords', async () => {
      const session = await register('generic');

      const unknown = await http()
        .post('/api/v1/auth/login')
        .send({ email: `nobody-${runId}@devtrack.local`, password: PASSWORD })
        .expect(401);
      const wrong = await http()
        .post('/api/v1/auth/login')
        .send({ email: session.email, password: 'definitely-wrong' })
        .expect(401);

      expect(unknown.body.message).toBe(wrong.body.message);
    });

    it('rejects unauthenticated and forged tokens on every protected route', async () => {
      await http().get('/api/v1/auth/me').expect(401);
      await http().get('/api/v1/dashboard').expect(401);
      await http().get('/api/v1/projects').expect(401);
      await http().get('/api/v1/goals').expect(401);

      const unsigned = [
        Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url'),
        Buffer.from('{"sub":"user_1","email":"x@y.z"}').toString('base64url'),
        '',
      ].join('.');
      await http().get('/api/v1/auth/me').set('Authorization', `Bearer ${unsigned}`).expect(401);
    });

    it('updates profile, changes password with cookie rotation, and deletes account', async () => {
      const session = await register('lifecycle');
      const newPassword = 'a-different-secure-passphrase';

      const profile = await session.agent
        .patch('/api/v1/auth/me')
        .send({ name: 'Renamed Developer' })
        .expect(200);
      expect(profile.body.name).toBe('Renamed Developer');

      await session.agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: 'not-my-password', newPassword })
        .expect(401);

      const changed = await session.agent
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword })
        .expect(200);
      expect(changed.body).toEqual({ ok: true });
      expect(extractCookie(changed.headers['set-cookie'], 'devtrack_access')).toBeTruthy();

      await session.agent.get('/api/v1/auth/me').expect(200);

      await http()
        .post('/api/v1/auth/login')
        .send({ email: session.email, password: PASSWORD })
        .expect(401);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: session.email, password: newPassword })
        .expect(200);

      await session.agent.delete('/api/v1/auth/me').send({ password: 'wrong' }).expect(401);
      const deleted = await session.agent
        .delete('/api/v1/auth/me')
        .send({ password: newPassword })
        .expect(204);
      expect(deleted.headers['set-cookie']).toBeDefined();

      await http()
        .post('/api/v1/auth/login')
        .send({ email: session.email, password: newPassword })
        .expect(401);
    });

    it('answers forgot-password identically for known and unknown emails', async () => {
      const session = await register('forgot');

      const known = await http()
        .post('/api/v1/auth/forgot-password')
        .send({ email: session.email })
        .expect(202);
      const unknown = await http()
        .post('/api/v1/auth/forgot-password')
        .send({ email: `ghost-${runId}@devtrack.local` })
        .expect(202);

      expect(known.body).toEqual(unknown.body);

      await http()
        .post('/api/v1/auth/reset-password')
        .send({ token: 'f'.repeat(64), password: 'a-brand-new-password' })
        .expect(400);
    });
  });

  describe('dashboard, projects, tasks and goals', () => {
    it('supports the full project/task/goal lifecycle and dashboard summary', async () => {
      const owner = await register('owner');

      const project = await owner.agent
        .post('/api/v1/projects')
        .send({ name: 'E2E Project', description: 'From integration test' })
        .expect(201);
      const projectId = project.body.id as string;
      expect(project.body.taskCounts).toEqual({ total: 0, todo: 0, inProgress: 0, done: 0 });

      const task = await owner.agent
        .post(`/api/v1/projects/${projectId}/tasks`)
        .send({ title: 'E2E Task', priority: 'HIGH', dueDate: '2030-01-15' })
        .expect(201);
      expect(task.body.title).toBe('E2E Task');

      const updated = await owner.agent
        .patch(`/api/v1/projects/${projectId}/tasks/${task.body.id as string}`)
        .send({ status: 'DONE', dueDate: null })
        .expect(200);
      expect(updated.body).toMatchObject({ status: 'DONE', dueDate: null });

      const goal = await owner.agent
        .post('/api/v1/goals')
        .send({ title: 'E2E Goal', status: 'ACTIVE', projectId })
        .expect(201);

      const dashboard = await owner.agent.get('/api/v1/dashboard').expect(200);
      expect(dashboard.body.counts).toMatchObject({
        projects: 1,
        totalTasks: 1,
        doneTasks: 1,
        totalGoals: 1,
        activeGoals: 1,
      });

      const filteredGoals = await owner.agent
        .get(`/api/v1/goals?projectId=${projectId}&status=ACTIVE`)
        .expect(200);
      expect(filteredGoals.body).toHaveLength(1);

      await owner.agent.delete(`/api/v1/goals/${goal.body.id as string}`).expect(204);
      await owner.agent
        .delete(`/api/v1/projects/${projectId}/tasks/${task.body.id as string}`)
        .expect(204);
      await owner.agent.delete(`/api/v1/projects/${projectId}`).expect(204);
    });

    it("never exposes one user's data to another", async () => {
      const alice = await register('alice');
      const bob = await register('bob');

      const project = await alice.agent
        .post('/api/v1/projects')
        .send({ name: 'Alice private project' })
        .expect(201);
      const projectId = project.body.id as string;
      const task = await alice.agent
        .post(`/api/v1/projects/${projectId}/tasks`)
        .send({ title: 'Alice private task' })
        .expect(201);
      const taskId = task.body.id as string;
      const goal = await alice.agent
        .post('/api/v1/goals')
        .send({ title: 'Alice private goal' })
        .expect(201);

      await bob.agent.get(`/api/v1/projects/${projectId}`).expect(404);
      await bob.agent.get(`/api/v1/projects/${projectId}/tasks`).expect(404);
      await bob.agent
        .post(`/api/v1/projects/${projectId}/tasks`)
        .send({ title: 'Injected' })
        .expect(404);
      await bob.agent.get(`/api/v1/projects/${projectId}/tasks/${taskId}`).expect(404);
      await bob.agent
        .patch(`/api/v1/projects/${projectId}/tasks/${taskId}`)
        .send({ title: 'Hijacked' })
        .expect(404);
      await bob.agent.delete(`/api/v1/projects/${projectId}/tasks/${taskId}`).expect(404);
      await bob.agent.patch(`/api/v1/projects/${projectId}`).send({ name: 'Hijacked' }).expect(404);
      await bob.agent.delete(`/api/v1/projects/${projectId}`).expect(404);
      await bob.agent.get(`/api/v1/goals/${goal.body.id as string}`).expect(404);

      const bobsProjects = await bob.agent.get('/api/v1/projects').expect(200);
      expect(bobsProjects.body).toEqual([]);

      const intact = await alice.agent
        .get(`/api/v1/projects/${projectId}/tasks/${taskId}`)
        .expect(200);
      expect(intact.body.title).toBe('Alice private task');
    });

    it('validates input, filters and pagination at the HTTP boundary', async () => {
      const user = await register('validation');
      const project = await user.agent
        .post('/api/v1/projects')
        .send({ name: 'Validation' })
        .expect(201);
      const tasksUrl = `/api/v1/projects/${project.body.id as string}/tasks`;

      await user.agent.post(tasksUrl).send({ title: 'x', dueDate: '1' }).expect(400);
      await user.agent.post(tasksUrl).send({ title: 'x', dueDate: 'not-a-date' }).expect(400);
      await user.agent.post(tasksUrl).send({ title: 'x', unexpected: true }).expect(400);
      await user.agent.get(`${tasksUrl}?limit=100000`).expect(400);
      await user.agent.get(`${tasksUrl}?status=NOPE`).expect(400);

      for (const title of ['one', 'two', 'three']) {
        await user.agent.post(tasksUrl).send({ title }).expect(201);
      }
      const firstPage = await user.agent.get(`${tasksUrl}?limit=2`).expect(200);
      const secondPage = await user.agent.get(`${tasksUrl}?limit=2&offset=2`).expect(200);
      const searched = await user.agent.get(`${tasksUrl}?search=two`).expect(200);
      expect(firstPage.body).toHaveLength(2);
      expect(secondPage.body).toHaveLength(1);
      expect(searched.body).toHaveLength(1);
    });
  });
});
