import type { FeeDetails, Meal } from '../services/contracts.ts';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const demoMeals: Meal[] = days.flatMap((day, index) => [
  { id: index * 2 + 1, day, mealType: 'Breakfast', itemName: index % 2 ? 'Idli and sambar' : 'Poha and fruit' },
  { id: index * 2 + 2, day, mealType: 'Dinner', itemName: index % 2 ? 'Vegetable pulao and dal' : 'Chapati, dal and vegetables' },
]);
export const demoFees: FeeDetails = {
  roomCategory: 'NON-AC',
  breakdown: { rent: 8000, mess: 3500, electricity: 500, maintenance: 500, total: 12500 },
  payments: [{ id: 1, amount: 12500, status: 'PENDING', transactionId: 'DEMO-REFERENCE', paymentDate: null }],
};
