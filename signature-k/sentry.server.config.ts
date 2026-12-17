import * as Sentry from '@sentry/nextjs';
import { getSentryRuntimeOptions } from './src/lib/observability/sentry';
import { applyServerCorrelationAndScrub } from './src/lib/observability/sentryNode';

const options = getSentryRuntimeOptions('server');

Sentry.init({
  dsn: options.dsn,
  enabled: options.enabled,
  environment: options.environment,
  tracesSampleRate: options.tracesSampleRate,
  beforeSend(event) {
    return applyServerCorrelationAndScrub(event);
  },
  beforeSendTransaction(event) {
    return applyServerCorrelationAndScrub(event);
  },
});
