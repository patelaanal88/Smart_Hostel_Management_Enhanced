import type { ComplaintItem, LeaveItem, Session, StudentApi } from '../services/contracts.ts';
import { ApiError, sessionExpired } from '../services/http.ts';
import { demoPassphrase, demoStudent, demoStudentId } from './student.ts';

import { demoFees, demoMeals } from './hostel.ts';

export function createDemoApi(delayMs = 300): StudentApi {
  const delay = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));
  let session: Session | null = null;
  let sequence = 0;

  const complaints: ComplaintItem[] = [];
  const leaves: LeaveItem[] = [];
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
      return demoFees;
    },
    async signOut(token) {
      if (session?.token === token) session = null;
    },
  };
}
