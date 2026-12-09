import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi } from '../src/mocks/demoApi.ts';
import { demoPassphrase, demoStudentId } from '../src/mocks/student.ts';
import { createBackendApi } from '../src/services/backend.ts';
import { createHttpClient } from '../src/services/http.ts';
import { normalizeStudentId, validateCredentials } from '../src/utils/credentials.ts';

test('student sign-in validates IDs and preserves password whitespace', () => {
  assert.equal(normalizeStudentId(' st1234 '), demoStudentId);
  assert.equal(validateCredentials(demoStudentId, ' valid '), null);
  assert.match(validateCredentials('AD1234', demoPassphrase), /ST1234/);
  assert.match(validateCredentials(demoStudentId, ' '), /password/);
});

test('demo sign-in only accepts its synthetic account and revokes sign-out', async () => {
  const api = createDemoApi(0);
  await assert.rejects(api.signIn({ username: demoStudentId, password: 'incorrect' }), { status: 401 });
  const session = await api.signIn({ username: demoStudentId, password: demoPassphrase });
  assert.ok(Date.parse(session.expiresAt) > Date.now());
  const profile = await api.profile(session.token);
  assert.equal(profile.registrationNumber, demoStudentId);
  assert.equal(profile.assignedRoom, 'B-204');
  assert.equal(profile.password, undefined);
  await api.signOut(session.token);
  await assert.rejects(api.profile(session.token), { status: 401 });
});

test('backend adapter uses exact session, profile and logout contracts', async (t) => {
  const session = {
    token: 'synthetic-http-fixture',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    registrationNumber: demoStudentId,
  };
  const profile = {
    registrationNumber: demoStudentId, name: 'Synthetic Student', email: null,
    collegeName: null, branch: null, assignedRoom: null, assignedBed: null,
  };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init]);
    if (init.method === 'POST') return Response.json(session);
    if (init.method === 'DELETE') return new Response(null, { status: 204 });
    return Response.json(profile);
  });
  const api = createBackendApi('http://127.0.0.1:8080/');
  const credentials = { username: demoStudentId, password: 'synthetic' };
  assert.deepEqual(await api.signIn(credentials), session);
  assert.deepEqual(await api.profile(session.token), profile);
  await api.signOut(session.token);
  assert.equal(calls[0][0], 'http://127.0.0.1:8080/api/mobile/session');
  assert.deepEqual(JSON.parse(calls[0][1].body), credentials);
  assert.equal(calls[0][1].headers.get('Content-Type'), 'application/json');
  assert.equal(calls[1][0], 'http://127.0.0.1:8080/api/mobile/profile');
  assert.equal(calls[1][1].headers.get('Authorization'), `Bearer ${session.token}`);
  assert.equal(calls[2][0], 'http://127.0.0.1:8080/api/mobile/session');
});

test('backend authentication and connection failures stay errors', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  const api = createBackendApi('http://127.0.0.1:8080');
  await assert.rejects(api.signIn({ username: demoStudentId, password: 'synthetic' }), { status: 403 });
  fetchMock.mock.mockImplementation(async () => { throw new Error('Network down'); });
  await assert.rejects(api.profile('synthetic-http-fixture'), /Cannot reach the backend/);
  await assert.rejects(createBackendApi(undefined).profile('synthetic-http-fixture'), /EXPO_PUBLIC_API_URL/);
});

test('timed-out requests report a timeout and abort the network request', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('Request aborted')), { once: true });
  }));
  const request = createHttpClient('http://127.0.0.1:8080', 5);
  await assert.rejects(request('/api/mobile/profile'), /too long/);
});
