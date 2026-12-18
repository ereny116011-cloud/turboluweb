// Vercel serverless girişi: tüm yollar vercel.json rewrite'ı ile buraya gelir,
// istek aynen Worker koduna devredilir.
import worker from '../../worker/src/index.js';
import { createKvShim } from './_kv.js';

const env = {
  ...process.env,
  MC_DB: createKvShim(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN),
  // TURBOLU_LOCK yok: kod yerel (süreç içi) kilide düşer.
};

export default {
  async fetch(request) {
    return worker.fetch(request, env, { waitUntil() {}, passThroughOnException() {} });
  },
};
