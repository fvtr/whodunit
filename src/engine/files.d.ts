export interface Read { name: string; text: string }
/** Every log inside a zip. */
export function unzip(b: Uint8Array): Promise<Read[]>
/** Reads .txt, .log, .gz and .zip and returns the one that says the most about a crash. */
export function readFiles(files: File[]): Promise<Read>
