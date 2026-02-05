import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

describe('TaskFlow API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminTokens: any;
  let managerTokens: any;
  let memberTokens: any;

  let projectId: string;
  let taskId: string;
  let memberId: string;

  beforeAll(async () => {
    process.env.JWT_ACCESS_SECRET =
      process.env.JWT_ACCESS_SECRET ?? 'test_access';
    process.env.JWT_REFRESH_SECRET =
      process.env.JWT_REFRESH_SECRET ?? 'test_refresh';
    process.env.JWT_ACCESS_EXPIRES_IN = '15m';
    process.env.JWT_REFRESH_EXPIRES_IN = '7d';

    const modRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);

    // clean DB
    await prisma.activityLog.deleteMany();
    await prisma.comment.deleteMany();
    await prisma.task.deleteMany();
    await prisma.projectMember.deleteMany();
    await prisma.project.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Register + Login flow works (admin)', async () => {
    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'ADMIN',
      })
      .expect(201);

    expect(reg.body.accessToken).toBeDefined();
    expect(reg.body.refreshToken).toBeDefined();

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' })
      .expect(201);

    adminTokens = login.body;
    expect(adminTokens.accessToken).toBeDefined();
  });

  it('Register manager + member', async () => {
    const m1 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Manager',
        email: 'manager@test.com',
        password: 'password123',
        role: 'MANAGER',
      })
      .expect(201);
    managerTokens = m1.body;

    const mem = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Member',
        email: 'member@test.com',
        password: 'password123',
        role: 'MEMBER',
      })
      .expect(201);
    memberTokens = mem.body;

    const member = await prisma.user.findFirst({
      where: { email: 'member@test.com' },
    });
    expect(member).toBeTruthy();
    memberId = member!.id;
  });

  it('RBAC: MEMBER cannot create project (403)', async () => {
    await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${memberTokens.accessToken}`)
      .send({ name: 'Nope' })
      .expect(403);
  });

  it('MANAGER can create project and activity log is created', async () => {
    const res = await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${managerTokens.accessToken}`)
      .send({ name: 'Project A' })
      .expect(201);

    projectId = res.body.id;
    expect(projectId).toBeDefined();

    const log = await prisma.activityLog.findFirst({
      where: { entityType: 'PROJECT', entityId: projectId, action: 'CREATED' },
    });
    expect(log).toBeTruthy();
  });

  it('Task assignment flow: ADMIN assigns task, validates membership rule', async () => {
    // create task (member allowed; but member not in project yet -> service auto-adds creator as member only)
    const taskRes = await request(app.getHttpServer())
      .post(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${managerTokens.accessToken}`)
      .send({
        title: 'Build API',
        description: 'NestJS',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      })
      .expect(201);

    taskId = taskRes.body.id;

    // Add member to project membership manually (simulate company adding them)
    await prisma.projectMember.create({
      data: { projectId, userId: memberId },
    });

    // assign
    const assign = await request(app.getHttpServer())
      .post(`/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ userId: memberId })
      .expect(201);

    expect(assign.body.assignedTo).toBe(memberId);

    const log = await prisma.activityLog.findFirst({
      where: { entityType: 'TASK', entityId: taskId, action: 'ASSIGNED' },
    });
    expect(log).toBeTruthy();
  });

  it('MEMBER can only view tasks assigned to them', async () => {
    const list = await request(app.getHttpServer())
      .get(`/projects/${projectId}/tasks?page=1&limit=10`)
      .set('Authorization', `Bearer ${memberTokens.accessToken}`)
      .expect(200);

    expect(list.body.items.length).toBeGreaterThanOrEqual(1);
    expect(list.body.items[0].assignedTo).toBe(memberId);
  });

  it('Refresh token works (rotation): /auth/refresh returns new tokens', async () => {
    const refreshed = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: adminTokens.refreshToken })
      .expect(201);

    expect(refreshed.body.accessToken).toBeDefined();
    expect(refreshed.body.refreshToken).toBeDefined();
  });
});
