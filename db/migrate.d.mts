import type { Client } from "pg";

export function migrar(client: Client, pasta?: string): Promise<string[]>;
