import { z } from 'zod';

/**
 * Public client-safe environment variables (NEXT_PUBLIC_*).
 * Safe to access from both Client Components and Server Modules.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string({ message: 'NEXT_PUBLIC_SUPABASE_URL is required' })
    .trim()
    .url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ message: 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required' })
    .trim()
    .min(20, 'NEXT_PUBLIC_SUPABASE_ANON_KEY must be a valid Supabase anon key'),
  NEXT_PUBLIC_INR_TO_USD_RATE: z.coerce
    .number()
    .positive('NEXT_PUBLIC_INR_TO_USD_RATE must be a positive number')
    .default(84),
  NEXT_PUBLIC_SENTRY_DSN: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().url('NEXT_PUBLIC_SENTRY_DSN must be a valid URL').optional()
  ),
});

const emptyToUndefined = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

/**
 * Server-only environment variables and secrets.
 * Never exposed to browser bundles or accessible when `typeof window !== 'undefined'`.
 */
export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(20, 'SUPABASE_SERVICE_ROLE_KEY must be at least 20 characters')
      .optional()
  ),
  SESSION_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(32, 'SESSION_SECRET must be at least 32 characters')
      .optional()
  ),
  REDIS_URL: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .url('REDIS_URL must be a valid URL')
      .refine(
        (val) => val.startsWith('redis://') || val.startsWith('rediss://'),
        { message: 'REDIS_URL must start with redis:// or rediss://' }
      )
      .optional()
  ),
  RAZORPAY_WEBHOOK_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(16, 'RAZORPAY_WEBHOOK_SECRET must be at least 16 characters')
      .optional()
  ),
  STRIPE_WEBHOOK_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(16, 'STRIPE_WEBHOOK_SECRET must be at least 16 characters')
      .refine((val) => val.startsWith('whsec_'), {
        message: 'STRIPE_WEBHOOK_SECRET must start with whsec_',
      })
      .optional()
  ),
  CRON_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(16, 'CRON_SECRET must be at least 16 characters')
      .optional()
  ),
  MALWARE_SCANNER_WEBHOOK_URL: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .url('MALWARE_SCANNER_WEBHOOK_URL must be a valid HTTPS URL')
      .refine((val) => val.startsWith('https://'), {
        message: 'MALWARE_SCANNER_WEBHOOK_URL must use https://',
      })
      .optional()
  ),
  GOOGLE_DRIVE_API_KEY: z.preprocess(
    emptyToUndefined,
    z.string().min(10).optional()
  ),
  SIGNATURE_K_GSTIN: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
        'SIGNATURE_K_GSTIN must be a valid 15-character GSTIN'
      )
      .optional()
  ),
  SIGNATURE_K_TAX_RATE: z.coerce
    .number()
    .min(0, 'SIGNATURE_K_TAX_RATE must be >= 0')
    .max(0.5, 'SIGNATURE_K_TAX_RATE must be <= 0.5')
    .default(0.18),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  SENTRY_DSN: z.preprocess(
    emptyToUndefined,
    z.string().url('SENTRY_DSN must be a valid URL').optional()
  ),
  SENTRY_ENVIRONMENT: z.preprocess(emptyToUndefined, z.string().optional()),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.2),
  SENTRY_ORG: z.preprocess(emptyToUndefined, z.string().optional()),
  SENTRY_PROJECT: z.preprocess(emptyToUndefined, z.string().optional()),
  SENTRY_AUTH_TOKEN: z.preprocess(emptyToUndefined, z.string().optional()),
});

/**
 * Strict schema enforced when starting in production with `strict: true`.
 */
export const strictProductionServerEnvSchema = serverEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string({ message: 'SUPABASE_SERVICE_ROLE_KEY is required in production' })
    .trim()
    .min(20, 'SUPABASE_SERVICE_ROLE_KEY must be at least 20 characters'),
  SESSION_SECRET: z
    .string({ message: 'SESSION_SECRET is required in production' })
    .trim()
    .min(32, 'SESSION_SECRET must be at least 32 characters'),
  CRON_SECRET: z
    .string({ message: 'CRON_SECRET is required in production' })
    .trim()
    .min(16, 'CRON_SECRET must be at least 16 characters'),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(
      `Invalid environment configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`
    );
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

export interface ValidateEnvOptions {
  strict?: boolean;
  skipValidation?: boolean;
}

function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join('.') || 'env';
    return `${path}: ${issue.message}`;
  });
}

/**
 * Validates and separates client (`NEXT_PUBLIC_*`) and server environment variables.
 * Throws `EnvValidationError` immediately on invalid/missing required variables unless skipped.
 */
export function validateEnv(
  rawEnv: Record<string, string | undefined> = process.env,
  options: ValidateEnvOptions = {}
): { client: ClientEnv; server: ServerEnv } {
  const isBuildPhase = rawEnv.NEXT_PHASE === 'phase-production-build';
  const skip =
    options.skipValidation ??
    (isBuildPhase ||
      rawEnv.SKIP_ENV_VALIDATION === 'true' ||
      rawEnv.SKIP_ENV_VALIDATION === '1');

  const strict =
    options.strict ??
    (rawEnv.NODE_ENV === 'production' && !isBuildPhase && !skip);

  const clientInput = {
    NEXT_PUBLIC_SUPABASE_URL: rawEnv.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_INR_TO_USD_RATE: rawEnv.NEXT_PUBLIC_INR_TO_USD_RATE,
    NEXT_PUBLIC_SENTRY_DSN: rawEnv.NEXT_PUBLIC_SENTRY_DSN,
  };

  if (skip) {
    // Even when skipping missing required checks during build/local boot, still validate formats if provided.
    const lenientClientSchema = z.object({
      NEXT_PUBLIC_SUPABASE_URL: z.preprocess(
        emptyToUndefined,
        z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL').optional()
      ),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(
        emptyToUndefined,
        z.string().min(20).optional()
      ),
      NEXT_PUBLIC_INR_TO_USD_RATE: z.coerce.number().positive().default(84),
      NEXT_PUBLIC_SENTRY_DSN: z.preprocess(
        emptyToUndefined,
        z.string().url('NEXT_PUBLIC_SENTRY_DSN must be a valid URL').optional()
      ),
    });

    const cResult = lenientClientSchema.safeParse(clientInput);
    const sResult = serverEnvSchema.safeParse(rawEnv);

    const issues = [
      ...(cResult.success ? [] : formatZodIssues(cResult.error)),
      ...(sResult.success ? [] : formatZodIssues(sResult.error)),
    ];
    if (issues.length > 0) {
      throw new EnvValidationError(issues);
    }

    return {
      client: {
        NEXT_PUBLIC_SUPABASE_URL:
          cResult.data!.NEXT_PUBLIC_SUPABASE_URL ?? '',
        NEXT_PUBLIC_SUPABASE_ANON_KEY:
          cResult.data!.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
        NEXT_PUBLIC_INR_TO_USD_RATE:
          cResult.data!.NEXT_PUBLIC_INR_TO_USD_RATE,
        NEXT_PUBLIC_SENTRY_DSN: cResult.data!.NEXT_PUBLIC_SENTRY_DSN,
      },
      server: sResult.data!,
    };
  }

  const clientResult = strict
    ? clientEnvSchema.safeParse(clientInput)
    : clientEnvSchema
        .partial({
          NEXT_PUBLIC_SUPABASE_URL: true,
          NEXT_PUBLIC_SUPABASE_ANON_KEY: true,
        })
        .safeParse(clientInput);

  const activeServerSchema = strict
    ? strictProductionServerEnvSchema
    : serverEnvSchema;
  const serverResult = activeServerSchema.safeParse(rawEnv);

  const issues: string[] = [
    ...(clientResult.success ? [] : formatZodIssues(clientResult.error)),
    ...(serverResult.success ? [] : formatZodIssues(serverResult.error)),
  ];

  if (issues.length > 0) {
    throw new EnvValidationError(issues);
  }

  return {
    client: {
      NEXT_PUBLIC_SUPABASE_URL:
        (clientResult.data as Partial<ClientEnv>).NEXT_PUBLIC_SUPABASE_URL ?? '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY:
        (clientResult.data as Partial<ClientEnv>).NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
      NEXT_PUBLIC_INR_TO_USD_RATE:
        (clientResult.data as ClientEnv).NEXT_PUBLIC_INR_TO_USD_RATE ?? 84,
      NEXT_PUBLIC_SENTRY_DSN:
        (clientResult.data as Partial<ClientEnv>).NEXT_PUBLIC_SENTRY_DSN,
    },
    server: serverResult.data as ServerEnv,
  };
}

function getRawClientEnv(): ClientEnv {
  return validateEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      NEXT_PUBLIC_INR_TO_USD_RATE: process.env.NEXT_PUBLIC_INR_TO_USD_RATE,
      NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
      NEXT_PHASE: process.env.NEXT_PHASE,
      SKIP_ENV_VALIDATION: process.env.SKIP_ENV_VALIDATION,
      NODE_ENV: process.env.NODE_ENV,
    },
    {
      skipValidation:
        process.env.NEXT_PHASE === 'phase-production-build' ||
        process.env.SKIP_ENV_VALIDATION === 'true' ||
        process.env.NODE_ENV !== 'production',
    }
  ).client;
}

/**
 * Validated public client env vars.
 */
export const clientEnv: ClientEnv = new Proxy({} as ClientEnv, {
  get(_target, prop: keyof ClientEnv) {
    return getRawClientEnv()[prop];
  },
});

/**
 * Validated server-only env vars. Accessing in a browser environment fails immediately.
 */
export const serverEnv: ServerEnv = new Proxy({} as ServerEnv, {
  get(_target, prop: keyof ServerEnv) {
    if (typeof window !== 'undefined') {
      throw new Error(
        `Attempted to access server-side environment variable "${String(prop)}" on the client`
      );
    }
    const { server } = validateEnv(process.env, {
      strict: false,
      skipValidation:
        process.env.NEXT_PHASE === 'phase-production-build' ||
        process.env.SKIP_ENV_VALIDATION === 'true' ||
        process.env.NODE_ENV !== 'production',
    });
    return server[prop];
  },
});

export function validateStartupEnvOrThrow(): void {
  if (typeof window !== 'undefined') return;
  const shouldStrict =
    process.env.STRICT_ENV_VALIDATION === 'true' ||
    (process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PHASE !== 'phase-production-build' &&
      process.env.SKIP_ENV_VALIDATION !== 'true' &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL));

  validateEnv(process.env, {
    strict: shouldStrict,
    skipValidation: !shouldStrict,
  });
}
