import type { ComplaintItem, FeeDetails, LeaveItem, Meal } from '../services/contracts.ts';

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const todayName = () => weekdays[(new Date().getDay() + 6) % 7];
export const mealsFor = (meals: Meal[], day: string) =>
  meals.filter((meal) => meal.day?.trim().toLowerCase() === day.toLowerCase());
export const money = (amount: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR',
}).format(amount);
export const showTimestamp = (value: string) => new Date(value).toLocaleString();

export function activityItems(complaints: ComplaintItem[], leaves: LeaveItem[], fees: FeeDetails) {
  const entries = [
    ...complaints.map((item) => ({ module: 'complaints', id: item.id, title: item.type,
      date: item.submittedAt, status: item.status })),
    ...leaves.map((item) => ({ module: 'leave', id: item.id, title: 'Leave application',
      date: item.submittedAt, status: item.status })),
    ...fees.payments.map((item) => ({ module: 'fees', id: item.id, title: 'Payment record',
      date: item.paymentDate, status: item.status })),
  ] as const;
  return entries.flatMap((entry) => {
    const date = entry.date;
    if (!date || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date)) return [];
    const timestamp = Date.parse(date);
    return Number.isFinite(timestamp) ? [{ ...entry, date, timestamp }] : [];
  }).sort((a, b) => b.timestamp - a.timestamp);
}
