const levels = { debug: 10, info: 20, warn: 30, error: 40, silent: Infinity };
const isDevelopment = Boolean(import.meta.env?.DEV);
const configuredLevel = import.meta.env?.VITE_LOG_LEVEL;
const defaultLevel = isDevelopment ? 'debug' : 'warn';

// Only explicitly listed diagnostic fields may enter a log record.
export function createLogger({
  service = 'pic-admin',
  level = defaultLevel,
  development = isDevelopment,
  sink = (severity, record) => console[severity](record),
} = {}) {
  const write = (severity, event, context = {}) => {
    if (levels[severity] < levels[level]) return;
    try {
      const { source, requestId, method, path, status, durationMs, error, isFatal } = context;
      sink(severity, JSON.stringify({
        time: new Date().toISOString(), level: severity, service, event,
        source, requestId, method, path: path?.split(/[?#]/)[0].slice(0, 250),
        status, durationMs, isFatal,
        ...(error !== undefined ? { error: {
          type: error instanceof Error ? error.name : 'UnknownError',
          ...(development && error instanceof Error && error.stack ? {
            stack: error.stack.split('\n').filter(line => /^\s+at /.test(line)).slice(0, 10).join('\n'),
          } : {}),
        } } : {}),
      }));
    } catch {
      // Logging must not interrupt the application.
    }
  };
  return {
    debug: (event, context) => write('debug', event, context),
    info: (event, context) => write('info', event, context),
    warn: (event, context) => write('warn', event, context),
    error: (event, context) => write('error', event, context),
  };
}

export const logger = createLogger({
  level: configuredLevel && Object.hasOwn(levels, configuredLevel) ? configuredLevel : defaultLevel,
});

export function createRequestId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const value = Math.floor(Math.random() * 16);
    return (char === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

export function installGlobalErrorLogging(target = window) {
  const onError = event => logger.error('app.uncaught_error', { error: event.error, isFatal: true });
  const onRejection = event => logger.error('app.unhandled_rejection', { error: event.reason });
  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}
