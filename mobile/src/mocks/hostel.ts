import type { ComplaintItem, FeeDetails, HostelEvent, LeaveItem, Meal } from '../services/contracts.ts';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const demoMeals: Meal[] = days.flatMap((day, index) => [
  { id: index * 2 + 1, day, mealType: 'Breakfast', itemName: index % 2 ? 'Idli and sambar' : 'Poha and fruit' },
  { id: index * 2 + 2, day, mealType: 'Dinner', itemName: index % 2 ? 'Vegetable pulao and dal' : 'Chapati, dal and vegetables' },
]);

function dateFromToday(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const calendarDate = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
  return { calendarDate, timestamp: date.toISOString() };
}

export function createDemoHostel() {
  const complaints: ComplaintItem[] = [
    { id: 2, type: 'Internet/WiFi', description: 'The study room connection drops during evening hours.',
      status: 'PENDING', resolutionTime: 'Awaiting Review', submittedAt: dateFromToday(-1).timestamp, hasImage: false },
    { id: 1, type: 'Room Appliances', description: 'The desk lamp needed a replacement bulb.',
      status: 'RESOLVED', resolutionTime: 'Replaced by the maintenance team.', submittedAt: dateFromToday(-5).timestamp, hasImage: false },
  ];
  const leaves: LeaveItem[] = [
    { id: 2, reason: 'Visit family', fromDate: dateFromToday(-3).calendarDate, toDate: dateFromToday(-2).calendarDate,
      departureTime: '09:00', arrivalTime: '18:00', status: 'APPROVED', submittedAt: dateFromToday(-7).timestamp, rejectReason: null },
    { id: 1, reason: 'Weekend visit', fromDate: dateFromToday(-10).calendarDate, toDate: dateFromToday(-9).calendarDate,
      departureTime: '09:00', arrivalTime: '18:00', status: 'REJECTED', submittedAt: dateFromToday(-12).timestamp,
      rejectReason: 'Please confirm the return time before applying again.' },
  ];
  const fees: FeeDetails = {
    roomCategory: 'NON-AC',
    breakdown: { rent: 8000, mess: 3500, electricity: 500, maintenance: 500, total: 12500 },
    payments: [
      { id: 2, amount: 500, status: 'PENDING', transactionId: 'DEMO-PENDING', paymentDate: dateFromToday(-1).calendarDate },
      { id: 1, amount: 12500, status: 'SUCCESSFUL', transactionId: 'DEMO-VERIFIED', paymentDate: dateFromToday(-6).calendarDate },
    ],
  };
  const events: HostelEvent[] = [
    { id: 1, title: 'Hostel board game evening', description: 'Join other residents for a casual games evening.',
      date: dateFromToday(2).calendarDate, category: 'Recreation', registrationCount: 8,
      registered: false, registrationOpen: true, archived: false, imageData: null },
    { id: 2, title: 'Student sustainability workshop', description: 'Share practical ideas for reducing waste around the hostel.',
      date: dateFromToday(5).calendarDate, category: 'Workshop', registrationCount: 5,
      registered: true, registrationOpen: true, archived: false, imageData: null },
  ];
  return { complaints, leaves, fees, events };
}
