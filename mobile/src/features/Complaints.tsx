import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Choice, Field, ServiceFeedback, Status, Success, useRefreshControl, wrapChoices } from '../components/serviceUi';
import { AlertMessage, Body, Button, Card, Header, Heading, ModeLabel, Page, StatusCard } from '../components/ui';
import { useService } from '../hooks/useService';
import { useSubmission } from '../hooks/useSubmission';
import { studentApi } from '../services';
import { radius } from '../theme';
import { showTimestamp } from '../utils/hostel';

const categories = ['Food Related', 'Room Appliances', 'Plumbing/Washroom', 'Cleaning/Housekeeping', 'Internet/WiFi'];
const maxImage = 2 * 1024 * 1024;

export function ComplaintsScreen() {
  const list = useService(studentApi.complaints);
  const form = useSubmission();
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<{ uri: string; data: string }>();

  async function attach() {
    form.setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset.base64 || (asset.base64.length * 3 / 4 - (asset.base64.endsWith('==') ? 2 : asset.base64.endsWith('=') ? 1 : 0)) > maxImage ||
          asset.width > 4096 || asset.height > 4096) {
        form.setError('Choose an image up to 2 MiB and 4096 pixels per side.');
        return;
      }
      setImage({ uri: asset.uri, data: `data:image/jpeg;base64,${asset.base64}` });
    } catch {
      form.setError('Could not open the photo library. Check access or try again.');
    }
  }

  function submit() {
    if (!type || !description.trim()) {
      form.setError('Choose a category and describe the issue.');
      return;
    }
    void form.submit((token) => studentApi.submitComplaint(token, { type, description: description.trim(), imageData: image?.data }),
      () => { setType(''); setDescription(''); setImage(undefined); void list.refresh(); }, 'Complaint submitted.');
  }

  return (
    <Page belowHeader keyboard refreshControl={useRefreshControl(list.busy && !!list.data, list.refresh)}>
      <ModeLabel />
      <Header title="Complaints" subtitle="Report an issue and track the hostel’s response." />
      <Card>
        <Heading>New complaint</Heading>
        <View style={wrapChoices}>
          {categories.map((category) => <Choice key={category} label={category}
            selected={type === category} onPress={() => setType(category)} />)}
        </View>
        <Field label="Description" multiline maxLength={2000} editable={!form.busy}
          value={description} onChangeText={setDescription} />
        {image ? <><Image source={{ uri: image.uri }} style={styles.preview} accessibilityLabel="Selected attachment" />
          <Button label="Remove image" secondary busy={form.busy} onPress={() => setImage(undefined)} /></>
          : <Button label="Attach photo (optional)" secondary busy={form.busy} onPress={() => void attach()} />}
        {form.error && <AlertMessage message={form.error} />}
        {form.success && <Success message={form.success} />}
        <Button label="Submit complaint" busy={form.busy} onPress={submit} />
      </Card>
      <Heading>Complaint history</Heading>
      <ServiceFeedback busy={list.busy && !list.data} error={list.error} retry={list.refresh} />
      {list.data?.map((item) => <Card key={item.id}>
        <Heading>{item.type}</Heading><Status value={item.status} />
        <Body>{item.description}</Body>
        <Body>{item.submittedAt ? showTimestamp(item.submittedAt) : 'Submission date unavailable'}</Body>
        {item.resolutionTime && <Body>Admin response · {item.resolutionTime}</Body>}
        {item.hasImage && <Body>Photo attached</Body>}
      </Card>)}
      {list.data?.length === 0 && <StatusCard icon="chatbubble-outline" title="No complaints yet"
        detail="Submitted complaints will appear here." />}
    </Page>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 130, borderRadius: radius.field, resizeMode: 'contain' },
});
