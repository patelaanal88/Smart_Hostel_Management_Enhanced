import type { StudentProfile } from '../services/contracts.ts';

// These values are public fixtures used exclusively by the local demo.
export const demoStudentId = 'ST1234';
export const demoPassphrase = 'sample-student';

export const demoStudent: StudentProfile = {
  registrationNumber: demoStudentId,
  name: 'Avery Morgan',
  email: 'avery.morgan@example.invalid',
  collegeName: 'Example Institute of Technology',
  branch: 'Computer Science',
  assignedRoom: 'B-204',
  assignedBed: 'A',
};
