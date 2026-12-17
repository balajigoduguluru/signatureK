import * as Sentry from '@sentry/nextjs';
import {
  getSentryRuntimeOptions,
  scrubSentryEvent,
} from './src/lib/observability/sentry';

const options = getSentryRuntimeOptions('edge');

Sentry.init({
  dsn: options.dsn,
  enabled: options.enabled,
  environment: options.environment,
  tracesSampleRate: options.tracesSampleRate,
  beforeSend(event) {
    return scrubSentryEvent(event);
  },
  beforeSendTransaction(event) {
    return scrubSentryEvent(event);
  },
});
