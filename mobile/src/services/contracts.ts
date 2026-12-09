export interface Credentials {
  username: string;
  password: string;
}

export interface Session {
  token: string;
  expiresAt: string;
  registrationNumber: string;
}

export interface StudentProfile {
  registrationNumber: string;
  name: string;
  email: string | null;
  collegeName: string | null;
  branch: string | null;
  assignedRoom: string | null;
  assignedBed: string | null;
}

export interface StudentApi {
  signIn(credentials: Credentials): Promise<Session>;
  profile(token: string): Promise<StudentProfile>;
  signOut(token: string): Promise<void>;
}
