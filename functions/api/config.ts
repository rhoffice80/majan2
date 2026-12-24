import {KV_KEYS, jsonResponse, type PagesContext} from './_lib';

export const onRequestGet = async (context: PagesContext): Promise<Response> => {
  const {env} = context;
  if (!env.MENU_KV) {
    return jsonResponse({config: null, kvBound: false, source: 'uninitialized'}, 200);
  }
  const stored = await env.MENU_KV.get<Record<string, unknown>>(KV_KEYS.CONFIG, 'json');
  return jsonResponse(
    {
      config: stored ?? null,
      kvBound: true,
      source: stored ? 'kv' : 'uninitialized',
    },
    200
  );
};
