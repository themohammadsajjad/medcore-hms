interface MonitoringEvent {
  event_id?: string;
  timestamp?: number;
  message?: string;
}

export function sanitizeMonitoringEvent(event: MonitoringEvent) {
  if (event.message !== 'MEDCORE_UI_RENDER_FAILED') {
    return null;
  }

  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    message: 'MEDCORE_UI_RENDER_FAILED',
    level: 'error' as const,
    platform: 'javascript',
  };
}
