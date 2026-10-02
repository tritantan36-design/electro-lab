/// <reference types="@cloudflare/workers-types" />

declare namespace Cloudflare {
  interface Env {
    /** The control plane may omit this binding in deployments that do not use D1. */
    DB?: D1Database;
  }
}
