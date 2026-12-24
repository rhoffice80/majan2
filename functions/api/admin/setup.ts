import {
  KV_KEYS,
  createAdminToken,
  getAdminAuthState,
  hashPassword,
  jsonResponse,
  type PagesContext,
} from '../_lib';

export const onRequestPost = async (context: PagesContext): Promise<Response> => {
  const {request, env} = context;
  if (!env.MENU_KV) {
    return jsonResponse(
      {error: 'Cloudflare KV binding MENU_KV is not configured on this deployment.'},
      503
    );
  }

  const state = await getAdminAuthState(env);
  if (state.managedByEnv || state.adminConfigured) {
    return jsonResponse({error: 'Admin password has already been configured.'}, 409);
  }

  let body: {password?: unknown};
  try {
    body = (await request.json()) as {password?: unknown};
  } catch {
    return jsonResponse({error: 'Invalid JSON request.'}, 400);
  }

  if (typeof body.password !== 'string' || body.password.trim().length < 8) {
    return jsonResponse({error: 'Password must be at least 8 characters.'}, 400);
  }

  const hashed = await hashPassword(body.password.trim());
  await env.MENU_KV.put(KV_KEYS.ADMIN_AUTH, JSON.stringify(hashed));
  const token = await createAdminToken(env);
  return jsonResponse({token}, 201);
};
