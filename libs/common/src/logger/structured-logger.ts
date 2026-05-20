export interface LogContext {
  service: string;
  traceId?: string;
  jobId?: string;
  provider?: string;
  hotelId?: string;
  [key: string]: unknown;
}

export class StructuredLogger {
  constructor(private readonly baseContext: LogContext) {}

  child(extra: Partial<LogContext>): StructuredLogger {
    return new StructuredLogger({ ...this.baseContext, ...extra });
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.write('info', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.write('warn', message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.write('error', message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.write('debug', message, meta);
  }

  private write(level: string, message: string, meta?: Record<string, unknown>): void {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...this.baseContext,
      ...meta,
    };
    const output = JSON.stringify(entry);
    if (level === 'error') {
      console.error(output);
    } else if (level === 'warn') {
      console.warn(output);
    } else {
      console.log(output);
    }
  }
}
