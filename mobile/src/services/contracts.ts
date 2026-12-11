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
  mess(token: string): Promise<Meal[]>;
  complaints(token: string): Promise<ComplaintItem[]>;
  submitComplaint(token: string, input: ComplaintInput): Promise<ComplaintItem>;
  leaves(token: string): Promise<LeaveItem[]>;
  submitLeave(token: string, input: LeaveInput): Promise<LeaveItem>;
  fees(token: string): Promise<FeeDetails>;
  events(token: string): Promise<EventLists>;
  event(token: string, id: number): Promise<HostelEvent>;
  registerEvent(token: string, id: number): Promise<HostelEvent>;
  receipt(token: string, id: number): Promise<PaymentItem>;
}

export interface Meal {
  id: number;
  day: string;
  mealType: string;
  itemName: string;
}

export interface ComplaintInput {
  type: string;
  description: string;
  imageData?: string;
}

export interface ComplaintItem {
  id: number;
  type: string;
  description: string;
  status: string;
  resolutionTime: string | null;
  submittedAt: string | null;
  hasImage: boolean;
}

export interface LeaveInput {
  reason: string;
  fromDate: string;
  toDate: string;
  departureTime: string;
  arrivalTime: string;
}

export interface LeaveItem extends LeaveInput {
  id: number;
  status: string;
  rejectReason: string | null;
  submittedAt: string | null;
}

export interface PaymentItem {
  id: number;
  amount: number;
  status: string;
  transactionId: string | null;
  paymentDate: string | null;
}

export interface FeeDetails {
  roomCategory: string | null;
  breakdown: { rent: number; mess: number; electricity: number; maintenance: number; total: number } | null;
  payments: PaymentItem[];
}

export interface HostelEvent {
  id: number;
  title: string;
  description: string | null;
  date: string | null;
  category: string | null;
  registrationCount: number;
  registered: boolean;
  registrationOpen: boolean;
  archived: boolean;
  imageData: string | null;
}

export interface EventLists {
  upcoming: HostelEvent[];
  registered: HostelEvent[];
}
