import { studentApi } from './index';

export async function loadActivity(token: string) {
  const [complaints, leaves, fees] = await Promise.all([
    studentApi.complaints(token), studentApi.leaves(token), studentApi.fees(token),
  ]);
  return { complaints, leaves, fees };
}

export async function loadDashboard(token: string) {
  const [activity, meals] = await Promise.all([loadActivity(token), studentApi.mess(token)]);
  return { ...activity, meals };
}
