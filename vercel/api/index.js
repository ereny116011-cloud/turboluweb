// Vercel serverless girişi: tüm yollar vercel.json rewrite'ı ile buraya gelir,
// istek aynen Worker koduna devredilir.
// Depolama: SUPABASE_URL + SUPABASE_SERVICE_KEY varsa Supabase Postgres,
// yoksa yedek olarak Upstash Redis kullanılır.
import worker from './_worker.js';
import { createKvShim } from './_kv.js';
import { createSupabaseKvShim } from './_supabase-kv.js';

const MC_DB = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY
  ? createSupabaseKvShim(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
  : createKvShim(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN);

const env = {
  ...process.env,
  MC_DB,
  // TURBOLU_LOCK yok: kod yerel (süreç içi) kilide düşer.
};

export default {
  async fetch(request) {
    return worker.fetch(request, env, { waitUntil() {}, passThroughOnException() {} });
  },
};
