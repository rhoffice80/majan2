import {
  KV_KEYS,
  jsonResponse,
  validateMenuConfig,
  verifyAdminRequest,
  type PagesContext,
} from '../_lib';

export const onRequestPut = async (context: PagesContext): Promise<Response> => {
  const {request, env} = context;
  if (!env.MENU_KV) {
    return jsonResponse(
      {error: 'Cloudflare KV binding MENU_KV is not configured on this deployment.'},
      503
    );
  }

  const authorized = await verifyAdminRequest(request, env);
  if (!authorized) {
    return jsonResponse({error: 'Unauthorized. Please sign in as administrator.'}, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({error: 'Invalid JSON body.'}, 400);
  }

  const validated = validateMenuConfig(body);
  if (!validated.ok) {
    return jsonResponse({error: validated.error}, 400);
  }

  await env.MENU_KV.put(KV_KEYS.CONFIG, JSON.stringify(validated.value));
  return jsonResponse({config: validated.value}, 200);
};
