import type { IconName } from '../components/ui';

export const hostelServices = [
  { id: 'mess', label: 'Mess menu', icon: 'restaurant-outline', detail: 'See the hostel’s weekly meals.' },
  { id: 'complaints', label: 'Complaints', icon: 'chatbubble-ellipses-outline', detail: 'Submit a complaint and check its status.' },
  { id: 'leave', label: 'Leave applications', icon: 'calendar-clear-outline', detail: 'Request leave and review applications.' },
  { id: 'fees', label: 'Hostel fees', icon: 'wallet-outline', detail: 'View your fee breakdown and payment status.' },
  { id: 'room', label: 'Room details', icon: 'bed-outline', detail: 'See your hostel room assignment.' },
  { id: 'events', label: 'Events', icon: 'sparkles-outline', detail: 'Browse upcoming hostel events.' },
] as const satisfies readonly { id: string; label: string; icon: IconName; detail: string }[];

export type HostelService = (typeof hostelServices)[number];
