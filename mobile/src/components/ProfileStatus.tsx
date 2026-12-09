import { useAuth } from '../context/AuthContext';
import { AlertMessage, Button, Loading } from './ui';

export function ProfileStatus({ showLoading = true }: { showLoading?: boolean }) {
  const { profile, profileLoading, profileError, refreshProfile } = useAuth();

  if (showLoading && profileLoading && !profile) return <Loading label="Loading student details…" />;
  if (!profileError) return null;
  return (
    <>
      <AlertMessage message={profileError} />
      <Button label="Retry student details" secondary onPress={() => void refreshProfile()} />
    </>
  );
}
