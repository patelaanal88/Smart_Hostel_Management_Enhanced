import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Choice, ServiceFeedback, Status, Success, useRefreshControl, wrapChoices } from '../components/serviceUi';
import { AlertMessage, Body, Button, Card, Header, Heading, ModeLabel, Page, StatusCard } from '../components/ui';
import { useService } from '../hooks/useService';
import { useSubmission } from '../hooks/useSubmission';
import { studentApi } from '../services';
import type { HostelEvent } from '../services/contracts';
import { radius } from '../theme';

function eventStatus(event: HostelEvent) {
  if (event.archived) return 'Archived';
  if (event.registered) return 'Registered';
  return event.registrationOpen ? 'Registration open' : 'Registration closed';
}

export function EventsScreen() {
  const router = useRouter();
  const events = useService(studentApi.events);
  const [view, setView] = useState<'upcoming' | 'registered'>('upcoming');
  const items = events.data?.[view];

  return (
    <Page belowHeader refreshControl={useRefreshControl(events.busy && !!events.data, events.refresh)}>
      <ModeLabel />
      <Header title="Hostel events" />
      <View style={wrapChoices}>
        <Choice label="Upcoming" selected={view === 'upcoming'} onPress={() => setView('upcoming')} />
        <Choice label="My registrations" selected={view === 'registered'} onPress={() => setView('registered')} />
      </View>
      <ServiceFeedback busy={events.busy && !events.data} error={events.error} retry={events.refresh} />
      {items?.map((event) => <Card key={event.id}>
        <Heading>{event.title}</Heading>
        <Body>{event.date || 'Date unavailable'}{event.category ? ` · ${event.category}` : ''}</Body>
        {event.description && <Body>{event.description}</Body>}
        <Status value={eventStatus(event)} />
        <Button label="View event" secondary
          onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} />
      </Card>)}
      {items?.length === 0 && <StatusCard icon="calendar-outline"
        title={view === 'upcoming' ? 'No upcoming events' : 'No registrations'}
        detail={view === 'upcoming' ? 'New events will appear when they are posted.' : 'Events you register for in the app will appear here.'} />}
    </Page>
  );
}

export function EventDetail({ id }: { id: number }) {
  const load = useCallback((token: string) => studentApi.event(token, id), [id]);
  const result = useService(load);
  const form = useSubmission();
  const [registered, setRegistered] = useState(false);
  const event = result.data;

  return (
    <Page belowHeader refreshControl={useRefreshControl(result.busy && !!event, result.refresh)}>
      <ModeLabel />
      <Header title={event?.title || 'Event details'} />
      <ServiceFeedback busy={result.busy && !event} error={result.error} retry={result.refresh} />
      {event && <Card>
        {event.imageData && <Image source={{ uri: event.imageData }} style={styles.image} accessibilityLabel="Event image" />}
        <Body>{event.date || 'Date unavailable'}{event.category ? ` · ${event.category}` : ''}</Body>
        {event.description && <Body>{event.description}</Body>}
        <Body>{event.registrationCount} registrations recorded</Body>
        <Status value={registered && !event.archived ? 'Registered' : eventStatus(event)} />
        {event.archived && event.registered && <Body>Your registration is recorded.</Body>}
        {form.error && <AlertMessage message={form.error} />}
        {form.success && <Success message={form.success} />}
        {event.registrationOpen && !event.registered && !registered && <Button label="Register for event" busy={form.busy}
          onPress={() => void form.submit((token) => studentApi.registerEvent(token, id),
            () => { setRegistered(true); void result.refresh(); }, 'Event registration confirmed.')} />}
      </Card>}
    </Page>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: 180, borderRadius: radius.field, resizeMode: 'contain' },
});
