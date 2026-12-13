// Postgres over HTTPS. Neon answers SQL sent to https://<host>/sql; its own serverless driver uses the
// same endpoint. One request is one statement, or one batch that runs as a single transaction.
// Values always travel as parameters ($1, $2, ...), never inside the SQL text.

export function createDb(connectionString) {
  const endpoint = `https://${new URL(connectionString).hostname}/sql`;

  async function send(body) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Neon-Connection-String': connectionString, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      // The message can contain SQL details: it is for the logs, never for a page
      const error = new Error(data?.message || `database answered ${res.status}`);
      error.code = data?.code;
      error.constraint = data?.constraint;
      throw error;
    }
    return data;
  }

  return {
    /** All rows of one statement. */
    query: async (query, params = []) => (await send({ query, params })).rows,
    /** The first row of one statement, or null. */
    one: async (query, params = []) => (await send({ query, params })).rows[0] ?? null,
    /** Several statements in one transaction: [[sql, params], ...]. Returns the rows of each. */
    batch: async (queries) =>
      (await send({ queries: queries.map(([query, params = []]) => ({ query, params })) })).results.map((r) => r.rows),
  };
}

/** Postgres prints timestamps as "2026-12-13 09:36:33.075855+00". */
export function toDate(value) {
  if (!value) return null;
  const iso = String(value).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d\d)$/, '$1:00');
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}
