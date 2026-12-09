import type { Session, StudentApi, StudentProfile } from './contracts.ts';
import { ApiError, createHttpClient } from './http.ts';

export function createBackendApi(url: string | undefined): StudentApi {
  const request = createHttpClient(url);
  return {
    async signIn(credentials) {
      const session = await request<Session>('/api/mobile/session', {
        method: 'POST', body: JSON.stringify(credentials),
      });
      if (!session?.token || typeof session.token !== 'string' ||
          session.registrationNumber !== credentials.username ||
          typeof session.expiresAt !== 'string' || !(Date.parse(session.expiresAt) > Date.now())) {
        throw new ApiError('The backend returned an invalid student session.');
      }
      return session;
    },
    async profile(token) {
      const profile = await request<StudentProfile>('/api/mobile/profile', {}, token);
      const fields = [
        profile?.email, profile?.collegeName, profile?.branch, profile?.assignedRoom, profile?.assignedBed,
      ];
      if (typeof profile?.registrationNumber !== 'string' || typeof profile.name !== 'string' ||
          !fields.every((field) => field === null || typeof field === 'string')) {
        throw new ApiError('The backend returned an invalid student profile.');
      }
      return profile;
    },
    signOut: (token) => request<void>('/api/mobile/session', { method: 'DELETE' }, token),
  };
}
