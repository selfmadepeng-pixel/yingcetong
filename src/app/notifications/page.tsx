import { RequireAuth } from '@/components/RequireAuth';
import { NotificationsPage } from '@/views/GlobalPages';

export default function Page() {
  return <RequireAuth><NotificationsPage /></RequireAuth>;
}
