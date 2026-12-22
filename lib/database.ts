import postgres from "postgres";

export type SqlValue = string | number | null;
export type Statement = [query: string, values: SqlValue[]];
let connection: ReturnType<typeof postgres> | undefined;

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

function sql() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not configured");
  return connection ??= postgres(url, { max: 3, prepare: false, idle_timeout: 20 });
}

export async function query(text: string, ...values: SqlValue[]) {
  const result = await sql().unsafe(parameters(text), values);
  return { rows: [...result], count: result.count };
}

export async function batch(statements: Statement[]) {
  await sql().begin(async transaction => {
    for (const [text, values] of statements) await transaction.unsafe(parameters(text), values);
  });
}

// The route's fixed SQL uses one anonymous placeholder per bound value.
export function parameters(text: string) {
  let index = 0;
  return text.replace(/\?/g, () => `$${++index}`);
}
