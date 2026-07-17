// 🐛 Crash reporting (Sentry)
// 🔧 DSN-ის დაყენება: შექმენი უფასო პროექტი sentry.io-ზე (React Native platform) და:
//   - ლოკალურად: overtap-me/.env ფაილში ჩაწერე EXPO_PUBLIC_SENTRY_DSN=https://...
//   - EAS ბილდისთვის: eas env:create --name EXPO_PUBLIC_SENTRY_DSN --value https://...
// ⚠️ DSN კოდში პირდაპირ არ ჩავწეროთ — რეპო public-ია და git history-ში სამუდამოდ დარჩებოდა.
// ცარიელ DSN-ზე მონიტორინგი უბრალოდ გამორთულია.
import * as Sentry from '@sentry/react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';

export const isMonitoringEnabled = !!SENTRY_DSN;

export function initMonitoring() {
  if (!isMonitoringEnabled) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: 0, // მხოლოდ ერორები — performance-ტრეისინგი გამორთულია
    sendDefaultPii: false,
  });
}

export function captureError(error, context) {
  console.error(context ? `[${context}]` : '', error);
  if (isMonitoringEnabled) {
    Sentry.captureException(error, context ? { tags: { context } } : undefined);
  }
}

export { Sentry };
