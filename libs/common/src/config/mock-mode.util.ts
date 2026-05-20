import { ConfigService } from '@nestjs/config';

/** True when running without external API keys — uses built-in premium resort fixtures. */
export function isMockDataMode(config: ConfigService): boolean {
  const explicit = config.get<string>('USE_MOCK_DATA');
  if (explicit === 'true') return true;
  if (explicit === 'false') return false;

  const nodeEnv = config.get<string>('NODE_ENV', 'development');
  if (nodeEnv === 'production') return false;

  // Auto mock in dev/test when no supplier keys are configured
  const hasSletat = Boolean(config.get<string>('SLETAT_API_KEY'));
  const hasExpedia = Boolean(config.get<string>('EXPEDIA_API_KEY'));
  const hasGoogle = Boolean(config.get<string>('GOOGLE_PLACES_API_KEY'));

  return !hasSletat && !hasExpedia && !hasGoogle;
}

export function isMockStorageMode(config: ConfigService): boolean {
  if (config.get<string>('USE_MOCK_DATA') === 'true') return true;
  if (config.get<string>('STORAGE_MOCK') === 'true') return true;
  return !config.get<string>('STORAGE_ENDPOINT');
}
