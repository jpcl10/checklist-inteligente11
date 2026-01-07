import { useAuthStore } from '@/store/authStore';

export function useTelemetry() {
  const token = useAuthStore((s) => s.token);
  const tenantId = useAuthStore((s) => s.tenantId);

  const trackEvent = async (type: string, data: any = {}) => {
    try {
      await fetch('/api/ops/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
        },
        body: JSON.stringify({ type, ...data }),
      });
    } catch {}
  };

  return { trackEvent };
}
