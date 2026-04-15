const MACHINE_ID = process.env.FLY_MACHINE_ID ?? "local";

/** Structured JSON logger for room lifecycle events. */
export function log(event: string, data: Record<string, unknown> = {}): void {
  const entry = {
    timestamp: new Date().toISOString(),
    machine: MACHINE_ID,
    event,
    ...data,
  };
  console.log(JSON.stringify(entry));
}
