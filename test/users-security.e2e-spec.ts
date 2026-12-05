import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../src/users/user.entity';

describe('user authorization', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(async () => app.close());

  it('blocks anonymous access to user lookup, listing, creation, update and deletion', async () => {
    for (const [method, path] of [
      ['get', '/users/1'],
      ['get', '/users?email=someone@example.com'],
      ['post', '/users'],
      ['patch', '/users/1'],
      ['delete', '/users/1'],
    ] as const) {
      await request(app.getHttpServer())[method](path).expect(403);
    }
  });

  it('does not let a registered user read, enumerate, update, or delete another account', async () => {
    const agent = request.agent(app.getHttpServer());
    const first = await agent
      .post('/auth/register')
      .send({ name: 'first', email: 'first@example.com', password: 'password' })
      .expect(201);
    const other = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'other', email: 'other@example.com', password: 'password' })
      .expect(201);
    await agent.get(`/users/${other.body.id}`).expect(403);
    await agent.get('/users?email=other@example.com').expect(403);
    await agent
      .patch(`/users/${other.body.id}`)
      .send({ name: 'attacker' })
      .expect(403);
    await agent.delete(`/users/${other.body.id}`).expect(403);
    await agent
      .post('/users')
      .send({
        name: 'unsafe',
        email: 'unsafe@example.com',
        password: 'password',
      })
      .expect(403);
    await agent
      .patch(`/users/${first.body.id}`)
      .send({ isAdmin: true, password: 'hacked', name: 'updated' })
      .expect(200);
    const self = await agent.get(`/users/${first.body.id}`).expect(200);
    expect(self.body.name).toBe('updated');
    expect(self.body.isAdmin).toBeUndefined();
    await agent.get(`/users/${other.body.id}`).expect(403);
  });

  it('does not grant admin privileges to newly registered accounts', async () => {
    const agent = request.agent(app.getHttpServer());
    const registered = await agent
      .post('/auth/register')
      .send({
        name: 'regular',
        email: 'regular@example.com',
        password: 'password',
      })
      .expect(201);
    const repository = app.get<Repository<User>>(getRepositoryToken(User));
    expect(
      (await repository.findOneByOrFail({ id: registered.body.id })).isAdmin,
    ).toBe(false);
    await agent.patch('/items/1').send({ isActive: true }).expect(403);
  });
});
