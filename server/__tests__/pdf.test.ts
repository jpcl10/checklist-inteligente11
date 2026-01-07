import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../server.mjs';

describe('Serviço de PDF', () => {
  it('gera PDF com dados mínimos', async () => {
    const login = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'admin123' });
    expect(login.status).toBe(200);
    const token = login.body.token;
    const tenantId = login.body.tenantId;
    const payload = {
      company: { name: 'Empresa Teste', code: 'TST-001', description: 'Desc' },
      sectors: [{ name: 'Setor A', functions: ['Função 1', 'Função 2'] }],
      workers: [{ name: 'João', role: 'Operador' }],
      technicianName: 'Tec Teste',
    };
    const res = await request(app)
      .post('/api/pdf')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Tenant-Id', tenantId)
      .send(payload);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['x-report-id']).toBeDefined();
    expect(res.headers['x-report-hash']).toBeDefined();
    expect(res.headers['x-report-signature']).toBeDefined();
    expect(res.body).toBeInstanceOf(Buffer);
  });
});
