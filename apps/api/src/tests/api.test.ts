import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { createApp } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { hashToken, randomToken } from '../utils/tokens.js';
import { env } from '../config/env.js';

const app = createApp();
const created = { contacts: [] as string[], companies: [] as string[], leads: [] as string[], deals: [] as string[], tasks: [] as string[], notes: [] as string[], activities: [] as string[], users: [] as string[] };

async function makeAgent(): Promise<TestAgent> {
  return request.agent(app);
}

function csrfTokenFrom(response: request.Response): string {
  const cookies = response.headers['set-cookie'] ?? [];
  const cookie = ([] as string[]).concat(cookies).find((value: string) => value.startsWith('orbit_csrf='));
  return cookie?.split(';')[0].split('=')[1] ?? '';
}

async function signIn(agent: TestAgent, email: string, password: string): Promise<string> {
  const csrfResponse = await agent.get('/api/v1/auth/csrf');
  const csrf = csrfTokenFrom(csrfResponse);
  const response = await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email, password });
  expect(response.status).toBe(200);
  // Login rotates the CSRF cookie; return the fresh token.
  return csrfTokenFrom(response) || csrf;
}

const adminPassword = process.env.SEED_ADMIN_PASSWORD;
const demoPassword = process.env.SEED_DEMO_PASSWORD;
if (!adminPassword || !demoPassword) {
  throw new Error('Set SEED_ADMIN_PASSWORD and SEED_DEMO_PASSWORD in .env (see .env.example) before running API tests.');
}
const admin = { email: 'admin@orbitcrm.dev', password: adminPassword };
const manager = { email: 'manager@orbitcrm.dev', password: demoPassword };
const rep = { email: 'rohan@orbitcrm.dev', password: demoPassword };

describe('Orbit CRM API', () => {
  let adminAgent: TestAgent;
  let managerAgent: TestAgent;
  let repAgent: TestAgent;
  let adminCsrf = '';
  let managerCsrf = '';
  let repCsrf = '';
  let adminId = '';

  beforeAll(async () => {
    adminAgent = await makeAgent();
    managerAgent = await makeAgent();
    repAgent = await makeAgent();
    adminCsrf = await signIn(adminAgent, admin.email, admin.password);
    managerCsrf = await signIn(managerAgent, manager.email, manager.password);
    repCsrf = await signIn(repAgent, rep.email, rep.password);

    const adminUser = await prisma.user.findUnique({ where: { email: admin.email } });
    adminId = adminUser!.id;
  });

  afterAll(async () => {
    await prisma.note.deleteMany({ where: { id: { in: created.notes } } });
    await prisma.activity.deleteMany({ where: { id: { in: created.activities } } });
    await prisma.deal.deleteMany({ where: { id: { in: created.deals } } });
    await prisma.task.deleteMany({ where: { id: { in: created.tasks } } });
    await prisma.lead.deleteMany({ where: { id: { in: created.leads } } });
    await prisma.contact.deleteMany({ where: { id: { in: created.contacts } } });
    await prisma.company.deleteMany({ where: { id: { in: created.companies } } });
    await prisma.session.deleteMany({ where: { userId: { in: created.users } } });
    await prisma.user.deleteMany({ where: { id: { in: created.users } } });
    await prisma.$disconnect();
  });

  describe('authentication', () => {
    it('rejects unauthenticated API access', async () => {
      const response = await request(app).get('/api/v1/contacts');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects state changing requests without a CSRF token', async () => {
      const response = await adminAgent.post('/api/v1/contacts').send({ firstName: 'No', lastName: 'Csrf', email: 'nocsrf@test.dev' });
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('CSRF_FAILED');
    });

    it('rejects a wrong password', async () => {
      const agent = await makeAgent();
      const csrf = csrfTokenFrom(await agent.get('/api/v1/auth/csrf'));
      const response = await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email: admin.email, password: 'wrong-password' });
      expect(response.status).toBe(401);
    });

    it('rejects deactivated accounts', async () => {
      const agent = await makeAgent();
      const csrf = csrfTokenFrom(await agent.get('/api/v1/auth/csrf'));
      const response = await agent.post('/api/v1/auth/login').set('x-csrf-token', csrf).send({ email: 'sana@orbitcrm.dev', password: demoPassword });
      expect(response.status).toBe(403);
    });

    it('returns the signed in user without exposing password hashes', async () => {
      const response = await adminAgent.get('/api/v1/auth/me');
      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(admin.email);
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    });
  });

  describe('contacts', () => {
    let contactId = '';

    it('creates a contact that persists in PostgreSQL', async () => {
      const response = await adminAgent
        .post('/api/v1/contacts')
        .set('x-csrf-token', adminCsrf)
        .send({ firstName: 'Test', lastName: 'Contact', email: 'api.contact@test.dev', status: 'PROSPECT', jobTitle: 'QA Lead' });

      expect(response.status).toBe(201);
      expect(response.body.data.id).toBeTruthy();
      contactId = response.body.data.id;
      created.contacts.push(contactId);

      const row = await prisma.contact.findUnique({ where: { id: contactId } });
      expect(row?.email).toBe('api.contact@test.dev');
    });

    it('rejects duplicate emails', async () => {
      const response = await adminAgent
        .post('/api/v1/contacts')
        .set('x-csrf-token', adminCsrf)
        .send({ firstName: 'Copy', lastName: 'Contact', email: 'api.contact@test.dev' });
      expect(response.status).toBe(409);
    });

    it('validates required fields', async () => {
      const response = await adminAgent.post('/api/v1/contacts').set('x-csrf-token', adminCsrf).send({ firstName: '' });
      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('searches and paginates contacts', async () => {
      const response = await adminAgent.get('/api/v1/contacts?search=api.contact&page=1&pageSize=5&sort=firstName&order=asc');
      expect(response.status).toBe(200);
      expect(response.body.meta.total).toBeGreaterThanOrEqual(1);
      expect(response.body.data[0].email).toBe('api.contact@test.dev');
    });

    it('updates a contact', async () => {
      const response = await adminAgent.patch(`/api/v1/contacts/${contactId}`).set('x-csrf-token', adminCsrf).send({ status: 'ACTIVE' });
      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('ACTIVE');
    });

    it('deletes a contact', async () => {
      const response = await adminAgent.delete(`/api/v1/contacts/${contactId}`).set('x-csrf-token', adminCsrf);
      expect(response.status).toBe(200);
      const row = await prisma.contact.findUnique({ where: { id: contactId } });
      expect(row).toBeNull();
    });
  });

  describe('companies', () => {
    it('performs company CRUD', async () => {
      const createResponse = await adminAgent
        .post('/api/v1/companies')
        .set('x-csrf-token', adminCsrf)
        .send({ name: 'API Test Company', industry: 'Software', employeeCount: 42, annualRevenue: 1000000 });
      expect(createResponse.status).toBe(201);
      const id = createResponse.body.data.id;
      created.companies.push(id);
      expect(createResponse.body.data.name).toBe('API Test Company');

      const updateResponse = await adminAgent.patch(`/api/v1/companies/${id}`).set('x-csrf-token', adminCsrf).send({ industry: 'Services' });
      expect(updateResponse.body.data.industry).toBe('Services');

      const deleteResponse = await adminAgent.delete(`/api/v1/companies/${id}`).set('x-csrf-token', adminCsrf);
      expect(deleteResponse.status).toBe(200);
    });
  });

  describe('leads and conversion', () => {
    it('creates a lead and converts it transactionally', async () => {
      const createResponse = await managerAgent
        .post('/api/v1/leads')
        .set('x-csrf-token', managerCsrf)
        .send({ firstName: 'Convert', lastName: 'Me', email: 'api.convert@test.dev', companyName: 'Convert Co', source: 'REFERRAL', status: 'QUALIFIED', value: 500000 });
      expect(createResponse.status).toBe(201);
      const leadId = createResponse.body.data.id;
      created.leads.push(leadId);

      const convertResponse = await managerAgent
        .post(`/api/v1/leads/${leadId}/convert`)
        .set('x-csrf-token', managerCsrf)
        .send({ createDeal: true, dealTitle: 'Converted deal', dealValue: 500000, dealStage: 'PROPOSAL', contactStatus: 'ACTIVE' });

      expect(convertResponse.status).toBe(201);
      expect(convertResponse.body.data.contact.email).toBe('api.convert@test.dev');
      expect(convertResponse.body.data.deal.title).toBe('Converted deal');
      created.contacts.push(convertResponse.body.data.contact.id);
      created.deals.push(convertResponse.body.data.deal.id);

      const leadRow = await prisma.lead.findUnique({ where: { id: leadId } });
      expect(leadRow?.convertedContactId).toBe(convertResponse.body.data.contact.id);

      const secondConvert = await managerAgent
        .post(`/api/v1/leads/${leadId}/convert`)
        .set('x-csrf-token', managerCsrf)
        .send({ createDeal: false });
      expect(secondConvert.status).toBe(409);
    });
  });

  describe('deals and pipeline', () => {
    it('creates a deal, moves stage and reflects it in the pipeline', async () => {
      const createResponse = await adminAgent
        .post('/api/v1/deals')
        .set('x-csrf-token', adminCsrf)
        .send({ title: 'API Pipeline Deal', value: 250000, stage: 'QUALIFICATION' });
      expect(createResponse.status).toBe(201);
      const dealId = createResponse.body.data.id;
      created.deals.push(dealId);

      const stageResponse = await adminAgent.patch(`/api/v1/deals/${dealId}/stage`).set('x-csrf-token', adminCsrf).send({ stage: 'NEGOTIATION' });
      expect(stageResponse.status).toBe(200);
      expect(stageResponse.body.data.stage).toBe('NEGOTIATION');

      const pipelineResponse = await adminAgent.get('/api/v1/deals/pipeline');
      const negotiation = pipelineResponse.body.data.stages.find((stage: { stage: string }) => stage.stage === 'NEGOTIATION');
      expect(negotiation.deals.some((deal: { id: string }) => deal.id === dealId)).toBe(true);

      const wonResponse = await adminAgent.patch(`/api/v1/deals/${dealId}/stage`).set('x-csrf-token', adminCsrf).send({ stage: 'WON' });
      expect(wonResponse.body.data.closedAt).toBeTruthy();
    });

    it('records a reason when a deal is lost', async () => {
      const createResponse = await adminAgent.post('/api/v1/deals').set('x-csrf-token', adminCsrf).send({ title: 'API Lost Deal', value: 100000 });
      const dealId = createResponse.body.data.id;
      created.deals.push(dealId);

      const response = await adminAgent
        .patch(`/api/v1/deals/${dealId}/stage`)
        .set('x-csrf-token', adminCsrf)
        .send({ stage: 'LOST', lostReason: 'No budget' });
      expect(response.body.data.lostReason).toBe('No budget');
    });
  });

  describe('tasks', () => {
    it('creates and completes a task', async () => {
      const createResponse = await adminAgent
        .post('/api/v1/tasks')
        .set('x-csrf-token', adminCsrf)
        .send({ title: 'API task', priority: 'HIGH', status: 'TODO', dueDate: new Date(Date.now() + 86_400_000).toISOString() });
      expect(createResponse.status).toBe(201);
      const taskId = createResponse.body.data.id;
      created.tasks.push(taskId);

      const completeResponse = await adminAgent.patch(`/api/v1/tasks/${taskId}/status`).set('x-csrf-token', adminCsrf).send({ status: 'COMPLETED' });
      expect(completeResponse.status).toBe(200);
      expect(completeResponse.body.data.status).toBe('COMPLETED');
      expect(completeResponse.body.data.completedAt).toBeTruthy();
    });
  });

  describe('dashboard and reports', () => {
    it('computes dashboard metrics from the database', async () => {
      const response = await adminAgent.get('/api/v1/dashboard');
      expect(response.status).toBe(200);
      const metrics = response.body.data.metrics;
      expect(metrics.totalContacts).toBeGreaterThan(0);
      expect(typeof metrics.pipelineValue).toBe('number');

      const dbContacts = await prisma.contact.count();
      expect(metrics.totalContacts).toBe(dbContacts);
    });

    it('reflects a new won deal in revenue', async () => {
      const before = await adminAgent.get('/api/v1/dashboard');
      const beforeRevenue = before.body.data.metrics.wonRevenue;

      const createResponse = await adminAgent
        .post('/api/v1/deals')
        .set('x-csrf-token', adminCsrf)
        .send({ title: 'Dashboard Revenue Deal', value: 777000, stage: 'WON' });
      created.deals.push(createResponse.body.data.id);

      const after = await adminAgent.get('/api/v1/dashboard');
      expect(after.body.data.metrics.wonRevenue).toBe(beforeRevenue + 777000);
    });

    it('serves each report type', async () => {
      for (const type of ['sales-performance', 'lead-conversion', 'revenue', 'deal-performance', 'employee-performance', 'customer-growth', 'pipeline']) {
        const response = await adminAgent.get(`/api/v1/reports/${type}`);
        expect(response.status).toBe(200);
        expect(response.body.data.metrics.length).toBeGreaterThan(0);
      }
    });

    it('exports report CSV', async () => {
      const response = await adminAgent.get('/api/v1/reports/revenue/export');
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
    });
  });

  describe('authorization', () => {
    it('prevents representatives from opening team management APIs', async () => {
      const response = await repAgent.get('/api/v1/users');
      expect(response.status).toBe(403);
    });

    it('prevents representatives from creating employees', async () => {
      const response = await repAgent
        .post('/api/v1/users')
        .set('x-csrf-token', repCsrf)
        .send({ name: 'Hacker', email: 'hacker@test.dev', password: 'StrongPass@123', role: 'ADMIN' });
      expect(response.status).toBe(403);
    });

    it('scopes representative records to their ownership', async () => {
      const adminContact = await adminAgent
        .post('/api/v1/contacts')
        .set('x-csrf-token', adminCsrf)
        .send({ firstName: 'Admin', lastName: 'Owned', email: 'admin.owned@test.dev', ownerId: adminId });
      created.contacts.push(adminContact.body.data.id);

      const forbidden = await repAgent.get(`/api/v1/contacts/${adminContact.body.data.id}`);
      expect(forbidden.status).toBe(403);

      const list = await repAgent.get('/api/v1/contacts?pageSize=100');
      const ids = list.body.data.map((contact: { id: string }) => contact.id);
      expect(ids).not.toContain(adminContact.body.data.id);
    });

    it('prevents representatives from changing workspace settings', async () => {
      const response = await repAgent.patch('/api/v1/settings').set('x-csrf-token', repCsrf).send({ currency: 'USD' });
      expect(response.status).toBe(403);
    });

    it('blocks a representative from attaching records to another user records (notes, activities, deals, tasks)', async () => {
      const stamp = Date.now().toString();
      // Records owned by the admin (another user than the rep)
      const adminContact = await adminAgent.post('/api/v1/contacts').set('x-csrf-token', adminCsrf).send({ firstName: 'Other', lastName: 'Contact', email: `other.contact.${stamp}@test.dev`, ownerId: adminId });
      created.contacts.push(adminContact.body.data.id);
      const adminCompany = await adminAgent.post('/api/v1/companies').set('x-csrf-token', adminCsrf).send({ name: `Other Company ${stamp}`, ownerId: adminId });
      created.companies.push(adminCompany.body.data.id);
      const adminLead = await adminAgent.post('/api/v1/leads').set('x-csrf-token', adminCsrf).send({ firstName: 'Other', lastName: 'Lead', email: `other.lead.${stamp}@test.dev`, ownerId: adminId });
      created.leads.push(adminLead.body.data.id);
      const adminDeal = await adminAgent.post('/api/v1/deals').set('x-csrf-token', adminCsrf).send({ title: `Other Deal ${stamp}`, value: 12345, ownerId: adminId });
      created.deals.push(adminDeal.body.data.id);

      // Note on each foreign record type must be rejected
      for (const key of ['contactId', 'companyId', 'leadId', 'dealId'] as const) {
        const id = { contactId: adminContact.body.data.id, companyId: adminCompany.body.data.id, leadId: adminLead.body.data.id, dealId: adminDeal.body.data.id }[key];
        const note = await repAgent.post('/api/v1/notes').set('x-csrf-token', repCsrf).send({ body: 'should be blocked', [key]: id });
        expect(note.status, `note via ${key}`).toBe(403);
      }

      // Activity create via each foreign record
      for (const key of ['contactId', 'companyId', 'leadId', 'dealId'] as const) {
        const id = { contactId: adminContact.body.data.id, companyId: adminCompany.body.data.id, leadId: adminLead.body.data.id, dealId: adminDeal.body.data.id }[key];
        const act = await repAgent.post('/api/v1/activities').set('x-csrf-token', repCsrf).send({ type: 'CALL', subject: 'blocked', [key]: id });
        expect(act.status, `activity via ${key}`).toBe(403);
      }

      // Deal create/update linking to foreign contact/company
      const dealCreate = await repAgent.post('/api/v1/deals').set('x-csrf-token', repCsrf).send({ title: 'Blocked deal', value: 1, contactId: adminContact.body.data.id });
      expect(dealCreate.status).toBe(403);
      const dealCreate2 = await repAgent.post('/api/v1/deals').set('x-csrf-token', repCsrf).send({ title: 'Blocked deal 2', value: 1, companyId: adminCompany.body.data.id });
      expect(dealCreate2.status).toBe(403);

      // Rep own deal, then try to re-link it to the foreign contact
      const ownDeal = await repAgent.post('/api/v1/deals').set('x-csrf-token', repCsrf).send({ title: `Rep Own Deal ${stamp}`, value: 10 });
      expect(ownDeal.status).toBe(201);
      created.deals.push(ownDeal.body.data.id);
      const dealUpdate = await repAgent.patch(`/api/v1/deals/${ownDeal.body.data.id}`).set('x-csrf-token', repCsrf).send({ contactId: adminContact.body.data.id });
      expect(dealUpdate.status).toBe(403);

      // Task create/update linking to foreign records
      const taskCreate = await repAgent.post('/api/v1/tasks').set('x-csrf-token', repCsrf).send({ title: 'Blocked task', contactId: adminContact.body.data.id });
      expect(taskCreate.status).toBe(403);
      const taskCreate2 = await repAgent.post('/api/v1/tasks').set('x-csrf-token', repCsrf).send({ title: 'Blocked task 2', dealId: adminDeal.body.data.id });
      expect(taskCreate2.status).toBe(403);
      const taskCreate3 = await repAgent.post('/api/v1/tasks').set('x-csrf-token', repCsrf).send({ title: 'Blocked task 3', leadId: adminLead.body.data.id });
      expect(taskCreate3.status).toBe(403);

      const ownTask = await repAgent.post('/api/v1/tasks').set('x-csrf-token', repCsrf).send({ title: `Rep Own Task ${stamp}` });
      expect(ownTask.status).toBe(201);
      created.tasks.push(ownTask.body.data.id);
      const taskUpdate = await repAgent.patch(`/api/v1/tasks/${ownTask.body.data.id}`).set('x-csrf-token', repCsrf).send({ contactId: adminContact.body.data.id });
      expect(taskUpdate.status).toBe(403);

      // Activity update: rep own activity, re-link to foreign contact
      const ownContact = await repAgent.post('/api/v1/contacts').set('x-csrf-token', repCsrf).send({ firstName: 'Rep', lastName: 'Own', email: `rep.own.${stamp}@test.dev` });
      expect(ownContact.status).toBe(201);
      created.contacts.push(ownContact.body.data.id);
      const ownActivity = await repAgent.post('/api/v1/activities').set('x-csrf-token', repCsrf).send({ type: 'CALL', subject: 'own activity', contactId: ownContact.body.data.id });
      expect(ownActivity.status).toBe(201);
      created.activities.push(ownActivity.body.data.id);
      const actUpdate = await repAgent.patch(`/api/v1/activities/${ownActivity.body.data.id}`).set('x-csrf-token', repCsrf).send({ contactId: adminContact.body.data.id });
      expect(actUpdate.status).toBe(403);

      // Positive control: note on own contact still works
      const okNote = await repAgent.post('/api/v1/notes').set('x-csrf-token', repCsrf).send({ body: 'allowed', contactId: ownContact.body.data.id });
      expect(okNote.status).toBe(201);
      created.notes.push(okNote.body.data.id);
    });

    it('blocks lead conversion that would update another user contact', async () => {
      const stamp = Date.now().toString();
      // Contact owned by admin; lead owned by rep with same email
      const adminContact = await adminAgent.post('/api/v1/contacts').set('x-csrf-token', adminCsrf).send({ firstName: 'Victim', lastName: 'Contact', email: `victim.${stamp}@test.dev`, ownerId: adminId });
      created.contacts.push(adminContact.body.data.id);
      const repLead = await repAgent.post('/api/v1/leads').set('x-csrf-token', repCsrf).send({ firstName: 'Rep', lastName: 'Lead', email: `victim.${stamp}@test.dev`, status: 'QUALIFIED' });
      expect(repLead.status).toBe(201);
      created.leads.push(repLead.body.data.id);

      const convert = await repAgent.post(`/api/v1/leads/${repLead.body.data.id}/convert`).set('x-csrf-token', repCsrf).send({ createDeal: false });
      expect(convert.status).toBe(403);

      const leadRow = await prisma.lead.findUnique({ where: { id: repLead.body.data.id } });
      expect(leadRow?.convertedAt).toBeNull();
    });

    it('scopes report activities to the caller for representatives', async () => {
      const stamp = Date.now().toString();
      const ownContact = await repAgent.post('/api/v1/contacts').set('x-csrf-token', repCsrf).send({ firstName: 'Rep', lastName: 'Report', email: `rep.report.${stamp}@test.dev` });
      created.contacts.push(ownContact.body.data.id);
      const act = await repAgent.post('/api/v1/activities').set('x-csrf-token', repCsrf).send({ type: 'CALL', subject: `rep-report-${stamp}`, contactId: ownContact.body.data.id });
      expect(act.status).toBe(201);
      created.activities.push(act.body.data.id);

      // Manager (sees all) should count it; rep should count own activity
      const mgrReport = await managerAgent.get('/api/v1/reports/employee-performance');
      expect(mgrReport.status).toBe(200);
      const mgrMetric = mgrReport.body.data.metrics.find((m: { key: string }) => m.key === 'activities');
      expect(mgrMetric.value).toBeGreaterThan(0);

      const repReport = await repAgent.get('/api/v1/reports/employee-performance');
      expect(repReport.status).toBe(200);
      const repMetric = repReport.body.data.metrics.find((m: { key: string }) => m.key === 'activities');
      // Rep sees only own activities; just ensure endpoint works and count is a number >=1
      expect(repMetric.value).toBeGreaterThanOrEqual(1);
      // Rep total must not exceed manager total
      expect(repMetric.value).toBeLessThanOrEqual(mgrMetric.value);
    });

    it('scopes sales-performance rows to the rep in reports and options', async () => {
      const repReport = await repAgent.get('/api/v1/reports/sales-performance');
      expect(repReport.status).toBe(200);
      const names = (repReport.body.data.table.rows as Array<{ name: string }>).map((r) => r.name);
      expect(names.length).toBe(1);
      const opts = await repAgent.get('/api/v1/meta/options');
      expect(opts.status).toBe(200);
      const optUsers = opts.body.data.users as Array<{ id: string; email?: string }>;
      expect(optUsers.length).toBe(1);
      expect(optUsers[0].email).toBeUndefined();
      const mgrOpts = await managerAgent.get('/api/v1/meta/options');
      expect(mgrOpts.status).toBe(200);
      expect((mgrOpts.body.data.users as Array<{ email?: string }>).length).toBeGreaterThan(1);
    });

    it('rejects expired sessions and sessions of deactivated users', async () => {
      const repUser = await prisma.user.findUnique({ where: { email: rep.email } });
      const expiredToken = randomToken(32);
      await prisma.session.create({ data: { tokenHash: hashToken(expiredToken), userId: repUser!.id, expiresAt: new Date(Date.now() - 60000) } });
      const agent = await makeAgent();
      agent.set('Cookie', `${env.cookieName}=${expiredToken}`);
      const r1 = await agent.get('/api/v1/contacts');
      expect(r1.status).toBe(401);

      // Deactivate a throwaway user, then try its live session.
      const stamp = Date.now().toString();
      const deact = await adminAgent.post('/api/v1/users').set('x-csrf-token', adminCsrf).send({ name: 'To Deactivate', email: `deact.${stamp}@test.dev`, password: 'StrongPass@123', role: 'SALES_REP' });
      expect(deact.status).toBe(201);
      created.users.push(deact.body.data.id);
      const victim = await makeAgent();
      await signIn(victim, deact.body.data.email, 'StrongPass@123');
      const upd = await adminAgent.patch(`/api/v1/users/${deact.body.data.id}`).set('x-csrf-token', adminCsrf).send({ isActive: false });
      expect(upd.status).toBe(200);
      const r2 = await victim.get('/api/v1/contacts');
      expect(r2.status).toBe(401);
    });

    it('invalidates other sessions after password change', async () => {
      const stamp = Date.now().toString();
      const cu = await adminAgent.post('/api/v1/users').set('x-csrf-token', adminCsrf).send({ name: 'Pw Change', email: `pwchange.${stamp}@test.dev`, password: 'StrongPass@123', role: 'SALES_REP' });
      expect(cu.status).toBe(201);
      created.users.push(cu.body.data.id);
      const a1 = await makeAgent(); const c1 = await signIn(a1, cu.body.data.email, 'StrongPass@123');
      const a2 = await makeAgent(); await signIn(a2, cu.body.data.email, 'StrongPass@123');
      const ch = await a1.post('/api/v1/auth/me/password').set('x-csrf-token', c1).send({ currentPassword: 'StrongPass@123', newPassword: 'NewStrong@456' });
      expect(ch.status).toBe(200);
      const still = await a1.get('/api/v1/auth/me');
      expect(still.status).toBe(200);
      const other = await a2.get('/api/v1/auth/me');
      expect(other.status).toBe(401);
    });

    it('rejects weak passwords on user creation', async () => {
      const weak = await adminAgent.post('/api/v1/users').set('x-csrf-token', adminCsrf).send({ name: 'Weak', email: `weak.${Date.now()}@test.dev`, password: 'weak', role: 'SALES_REP' });
      expect(weak.status).toBe(422);
    });

    it('scopes dashboard deal revenue to the rep', async () => {
      const repDash = await repAgent.get('/api/v1/dashboard?from=2000-01-01T00:00:00.000Z&to=2100-01-01T00:00:00.000Z');
      expect(repDash.status).toBe(200);
      const repUser = await prisma.user.findUnique({ where: { email: rep.email } });
      const expected = await prisma.deal.aggregate({ where: { ownerId: repUser!.id, stage: 'WON', closedAt: { gte: new Date('2000-01-01T00:00:00Z'), lte: new Date('2100-01-01T00:00:00Z') } }, _sum: { value: true } });
      expect(Number(repDash.body.data.metrics.wonRevenue)).toBe(Number(expected._sum.value ?? 0));
    });

    it('allows administrators to update settings', async () => {
      const response = await adminAgent.patch('/api/v1/settings').set('x-csrf-token', adminCsrf).send({ currency: 'INR' });
      expect(response.status).toBe(200);
      expect(response.body.data.currency).toBe('INR');
    });
  });
});
