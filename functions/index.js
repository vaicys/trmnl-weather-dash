/**
 * Cloudflare Pages Function entry point for `/`.
 */

import { handleRequest } from "../src/handler.js";

export async function onRequestGet(context) {
  return handleRequest(context.request, context.env, context);
}
