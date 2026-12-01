// The app's errors, written in its own record (log.ts) for the player to attach to an issue.
// Nothing here leaves this computer.

let say: (line: string) => void = () => {}

/** An error: written in the app's record. */
export function fault(line: string): void {
  say(`error: ${line}`)
}

/** What went wrong, in a line: the kind and message of an error and where it was thrown. */
export function describe(e: unknown): string {
  if (!(e instanceof Error)) return String(e)
  const where = e.stack?.split('\n').find((l) => l.trim().startsWith('at '))?.trim()
  return `${e.name}: ${e.message}${where ? ` ${where}` : ''}`
}

/** Where fault() writes: the app's record. */
export function startHealth(record: (line: string) => void): void {
  say = record
}
