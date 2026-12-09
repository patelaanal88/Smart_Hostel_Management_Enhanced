import { createDemoApi } from '../mocks/demoApi';
import { createBackendApi } from './backend';

export const demoMode = process.env.EXPO_PUBLIC_API_MODE === 'demo';
export const studentApi = demoMode ? createDemoApi() : createBackendApi(process.env.EXPO_PUBLIC_API_URL);
