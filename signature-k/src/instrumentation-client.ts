import * as Sentry from '@sentry/nextjs';
import {
  getSentryRuntimeOptions,
  scrubPiiValue,
  scrubSentryEvent,
  scrubStringPii,
} from '@/lib/observability/sentry';

const options = getSentryRuntimeOptions('client');

Sentry.init({
  dsn: options.dsn,
  enabled: options.enabled,
  environment: options.environment,
  tracesSampleRate: options.tracesSampleRate,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: options.enabled ? 0.1 : 0,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
  beforeSend(event) {
    return scrubSentryEvent(event);
  },
  beforeSendTransaction(event) {
    return scrubSentryEvent(event);
  },
  beforeBreadcrumb(breadcrumb) {
    return {
      ...breadcrumb,
      message: breadcrumb.message
        ? scrubStringPii(breadcrumb.message)
        : breadcrumb.message,
      data: breadcrumb.data
        ? (scrubPiiValue(breadcrumb.data) as Record<string, unknown>)
        : breadcrumb.data,
    };
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
