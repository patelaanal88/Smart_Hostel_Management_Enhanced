import type { Session, StudentApi } from '../services/contracts.ts';
import { ApiError, sessionExpired } from '../services/http.ts';
import { demoPassphrase, demoStudent, demoStudentId } from './student.ts';

import { createDemoHostel, demoMeals } from './hostel.ts';

export function createDemoApi(delayMs = 300): StudentApi {
  const delay = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));
  let session: Session | null = null;
  let sequence = 0;

  const { complaints, leaves, fees, events } = createDemoHostel();
  const findEvent = (id: number) => {
    const event = events.find((item) => item.id === id);
    if (!event) throw new ApiError('This event is unavailable.', 404);
    return event;
  };
  const requireSession = async (token: string) => {
    await delay();
    if (!session || token !== session.token || Date.parse(session.expiresAt) <= Date.now()) {
      throw new ApiError(sessionExpired, 401);
    }
  };

  return {
    async signIn({ username, password }) {
      await delay();
      if (username !== demoStudentId || password !== demoPassphrase) {
        throw new ApiError('The demo registration number or passphrase is incorrect.', 401);
      }
      session = {
        token: `demo-session-${++sequence}`,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        registrationNumber: demoStudentId,
      };
      return session;
    },
    async profile(token) {
      await requireSession(token);
      return { ...demoStudent };
    },
    async mess(token) {
      await requireSession(token);
      return [...demoMeals];
    },
    async complaints(token) {
      await requireSession(token);
      return [...complaints];
    },
    async submitComplaint(token, input) {
      await requireSession(token);
      const item = {
        id: complaints.length + 1, type: input.type, description: input.description, status: 'PENDING',
        resolutionTime: 'Awaiting Review', submittedAt: new Date().toISOString(), hasImage: Boolean(input.imageData),
      };
      complaints.unshift(item);
      return item;
    },
    async leaves(token) {
      await requireSession(token);
      return [...leaves];
    },
    async submitLeave(token, input) {
      await requireSession(token);
      if (leaves.some(({ status }) => status === 'PENDING')) {
        throw new ApiError('A pending leave application already exists.', 409);
      }
      const item = { ...input, id: leaves.length + 1, status: 'PENDING', submittedAt: new Date().toISOString(), rejectReason: null };
      leaves.unshift(item);
      return item;
    },
    async fees(token) {
      await requireSession(token);
      return fees;
    },
    async events(token) {
      await requireSession(token);
      return {
        upcoming: events.filter((event) => event.registrationOpen).map((event) => ({ ...event })),
        registered: events.filter((event) => event.registered).map((event) => ({ ...event })),
      };
    },
    async event(token, id) {
      await requireSession(token);
      return { ...findEvent(id) };
    },
    async registerEvent(token, id) {
      await requireSession(token);
      const event = findEvent(id);
      if (!event.registered) {
        event.registered = true;
        event.registrationCount++;
      }
      return { ...event };
    },
    async receipt(token, id) {
      await requireSession(token);
      const payment = fees.payments.find((item) => item.id === id && item.status === 'SUCCESSFUL');
      if (!payment) throw new ApiError('This receipt is unavailable.', 404);
      return { ...payment };
    },
    async signOut(token) {
      if (session?.token === token) session = null;
    },
  };
}
