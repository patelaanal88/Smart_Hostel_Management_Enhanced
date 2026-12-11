import { Redirect, useLocalSearchParams } from 'expo-router';
import { EventDetail } from '../../../features/Events';

export default function EventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = Number(id);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return <Redirect href={{ pathname: '/service/[module]', params: { module: 'events' } }} />;
  }
  return <EventDetail key={value} id={value} />;
}
