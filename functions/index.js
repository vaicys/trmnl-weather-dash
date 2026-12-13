/**
 * Cloudflare Pages Function entry point for `/`.
 * Delegates GET requests to the shared Worker handler in src/worker.js.
 */

import worker from "../src/worker.js";

export async function onRequestGet(context) {
  return worker.fetch(context.request, context.env, context);
}
