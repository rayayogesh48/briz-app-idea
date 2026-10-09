/**
 * Exhaustiveness guard. Reaching this at runtime means data arrived that the
 * type system did not know about, so fail loudly instead of rendering the wrong thing.
 */
export function assertNever(value: never, context: string): never {
  throw new Error(`Unhandled ${context}: ${JSON.stringify(value)}`);
}
