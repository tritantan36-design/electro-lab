// Plain config: the CLI lives in isolated development tooling, not app runtime.
export default {
  out: "./drizzle",
  schema: "./db/schema.ts",
  dialect: "sqlite",
} as const;
