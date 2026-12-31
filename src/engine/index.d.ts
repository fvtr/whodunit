export interface Mod { id: string; name: string; version: string; file: string }
export interface Suspect extends Mod { odds: number; why: string; proof: { line: number; text: string } | null }
export interface Answer {
  kind: string; group: string; label: string; title: string; what: string; steps: string[]
  verdict: 'accused' | 'clash' | 'unsure' | 'no-mod' | 'nothing'
  /** Nobody when it is not sure. The line-up still has them, the likeliest first, three at most. */
  culprit: Mod | null; suspects: Suspect[]; involved: Mod[]; sure: number
  /** How likely it is that the guilty mod is not in the line-up, because the log does not show it. 0 when it names one. */
  missing: number; certainty: 'stated' | 'likely' | 'a guess'; crashed: boolean
  proof: { line: number; text: string }[]
  env: { minecraft?: string; loader?: string; loaderVersion?: string; java?: string; javaMajor?: number; system?: string; maxMemory?: number; gpu?: string; server?: boolean; mods: number }
  lines: number; ms: number
}
export const KINDS: Record<string, [string, string]>
export const VERSION: number
export function analyze(text: string): Answer
export function percent(n: number): string
export function message(a: Answer): string
export function redact(s: string): string
export function javaFor(minecraft: string): number
export function toApi(a: Answer): Record<string, unknown>
