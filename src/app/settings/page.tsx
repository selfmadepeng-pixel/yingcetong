import { RequireAuth } from '@/components/RequireAuth';
import { SettingsPage } from '@/views/GlobalPages';

export default function Page() {
  return <RequireAuth><SettingsPage /></RequireAuth>;
}
