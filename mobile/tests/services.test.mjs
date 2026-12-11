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

test('demo creates a complaint and a leave and exposes them only to a live demo session', async () => {
  const api = createDemoApi(0);
  const { token } = await api.signIn({ username: demoStudentId, password: demoPassphrase });
  const complaint = await api.submitComplaint(token, { type: 'Food Related', description: 'Synthetic issue' });
  assert.deepEqual((await api.complaints(token))[0], complaint);
  const leave = { reason: 'Synthetic leave', fromDate: '2026-12-12', toDate: '2026-12-13',
    departureTime: '08:00', arrivalTime: '18:00' };
  assert.equal((await api.submitLeave(token, leave)).status, 'PENDING');
  await assert.rejects(api.submitLeave(token, leave), { status: 409 });
  assert.equal((await api.leaves(token)).filter(({ status }) => status === 'PENDING').length, 1);
  assert.ok((await api.mess(token)).length > 0);
  assert.equal((await api.fees(token)).payments[0].status, 'PENDING');
  await api.signOut(token);
  await assert.rejects(api.complaints(token), { status: 401 });
});

test('hostel requests carry the session and preserve business-rule errors', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init]);
    if (init.method === 'POST') return Response.json({ message: 'A pending leave application already exists.' }, { status: 409 });
    return Response.json([]);
  });
  const api = createBackendApi('http://127.0.0.1:8080');
  await api.mess('test-session');
  await api.complaints('test-session');
  await api.leaves('test-session');
  await api.fees('test-session');
  const input = { reason: 'Synthetic leave', fromDate: '2026-12-12', toDate: '2026-12-13',
    departureTime: '08:00', arrivalTime: '18:00' };
  await assert.rejects(api.submitLeave('test-session', input), /pending leave application/);
  assert.deepEqual(calls.slice(0, 4).map(([url]) => new URL(url).pathname),
    ['/api/mobile/mess', '/api/mobile/complaints', '/api/mobile/leaves', '/api/mobile/fees']);
  assert.ok(calls.every(([, init]) => init.headers.get('Authorization') === 'Bearer test-session'));
  assert.deepEqual(JSON.parse(calls[4][1].body), input);
});

test('activity uses real dates, omits undated records, and orders latest first', async () => {
  const { activityItems } = await import('../src/utils/hostel.ts');
  const rows = activityItems(
    [{ id: 1, type: 'Food Related', submittedAt: null, status: 'PENDING' }],
    [{ id: 2, submittedAt: '2026-12-10T10:30:00Z', status: 'APPROVED' }],
    { payments: [{ id: 3, paymentDate: '2026-12-11', status: 'FAILED' }] },
  );
  assert.deepEqual(rows.map(({ id }) => id), [3, 2]);
  assert.equal(rows[0].status, 'FAILED');
});

test('synthetic registration is idempotent and verified demo receipts are gated', async () => {
  const api = createDemoApi(0);
  const { token } = await api.signIn({ username: demoStudentId, password: demoPassphrase });
  const { upcoming } = await api.events(token);
  const event = upcoming.find((item) => !item.registered);
  const registration = await api.registerEvent(token, event.id);
  assert.equal(registration.registrationCount, event.registrationCount + 1);
  assert.deepEqual(await api.registerEvent(token, event.id), registration);
  assert.ok((await api.events(token)).registered.some((item) => item.id === event.id));
  assert.equal((await api.receipt(token, 1)).status, 'SUCCESSFUL');
  await assert.rejects(api.receipt(token, 2), { status: 404 });
  await api.signOut(token);
  await assert.rejects(api.events(token), { status: 401 });
});

test('receipt HTML escapes recorded text and labels the synthetic export', async () => {
  const { receiptHtml } = await import('../src/utils/receipt.ts');
  const payment = { id: 1, amount: 120, status: 'SUCCESSFUL', transactionId: 'Example <tag>', paymentDate: null };
  const html = receiptHtml(payment, true);
  assert.match(html, /DEMONSTRATION/);
  assert.match(html, /Example &lt;tag&gt;/);
  assert.match(html, /Unavailable/);
  assert.throws(() => receiptHtml({ ...payment, status: 'FAILED' }, false), /verified payment/);
});
