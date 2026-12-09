import type { Session, StudentApi } from '../services/contracts.ts';
import { ApiError, sessionExpired } from '../services/http.ts';
import { demoPassphrase, demoStudent, demoStudentId } from './student.ts';

export function createDemoApi(delayMs = 300): StudentApi {
  const delay = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));
  let session: Session | null = null;
  let sequence = 0;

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
      await delay();
      if (!session || token !== session.token || Date.parse(session.expiresAt) <= Date.now()) {
        throw new ApiError(sessionExpired, 401);
      }
      return { ...demoStudent };
    },
    async signOut(token) {
      if (session?.token === token) session = null;
    },
  };
}
