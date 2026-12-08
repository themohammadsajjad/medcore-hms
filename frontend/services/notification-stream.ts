import type { User } from '@medcore/types';
import { io } from 'socket.io-client';
import { z } from 'zod';
import type { Notification } from '@/store/notification-store';

// This proposed envelope must be agreed with the backend before enabling live notifications.
const eventSchema = z.object({
  recipientId: z.string().min(1),
  hospitalId: z.string().min(1),
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  message: z.string().max(1000),
  createdAt: z.string().datetime({ offset: true }),
});

export function scopedNotification(raw: unknown, user: User): Notification | null {
  const parsed = eventSchema.safeParse(raw);
  if (
    !parsed.success ||
    parsed.data.recipientId !== user.id ||
    parsed.data.hospitalId !== user.hospitalId
  )
    return null;
  const { id, title, message, createdAt } = parsed.data;
  return { id, title, message, createdAt, read: false };
}

// Invoke only after the backend has authenticated a real session. The caller owns cleanup.
// Tenant and recipient checks here are defense in depth, not server authorization.
export function subscribeToNotifications(options: {
  url: string;
  eventName: string;
  user: User;
  onNotification: (notification: Notification) => void;
  onStatus: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void;
}) {
  if (process.env.NEXT_PUBLIC_APP_MODE === 'demo')
    throw new Error('Live notifications are disabled in demo mode.');
  if (!options.user.hospitalId || !options.eventName.trim())
    throw new Error('Notification subscription is not configured.');
  const socket = io(options.url, { autoConnect: false, withCredentials: true });
  const receive = (raw: unknown) => {
    const notification = scopedNotification(raw, options.user);
    if (notification) options.onNotification(notification);
  };
  socket.on(options.eventName, receive);
  socket.on('connect', () => options.onStatus('connected'));
  socket.on('disconnect', () => options.onStatus('disconnected'));
  socket.on('connect_error', () => options.onStatus('error'));
  options.onStatus('connecting');
  socket.connect();
  return () => {
    socket.removeAllListeners();
    socket.disconnect();
  };
}
