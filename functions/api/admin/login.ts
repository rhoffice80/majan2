import {
  createAdminToken,
  getAdminAuthState,
  jsonResponse,
  timingSafeEqual,
  verifyPassword,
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

  let body: {password?: unknown};
  try {
    body = (await request.json()) as {password?: unknown};
  } catch {
    return jsonResponse({error: 'Invalid JSON request.'}, 400);
  }

  if (typeof body.password !== 'string' || body.password.trim().length === 0) {
    return jsonResponse({error: 'Password is required.'}, 400);
  }

  const candidate = body.password.trim();
  const state = await getAdminAuthState(env);

  let valid = false;
  if (state.managedByEnv && env.ADMIN_PASSCODE) {
    valid = timingSafeEqual(candidate, env.ADMIN_PASSCODE.trim());
  } else if (state.storedAuth) {
    valid = await verifyPassword(candidate, state.storedAuth);
  } else {
    return jsonResponse({error: 'Admin password has not been set up yet.'}, 409);
  }

  if (!valid) {
    return jsonResponse({error: 'Incorrect admin password.'}, 401);
  }

  const token = await createAdminToken(env);
  return jsonResponse({token}, 200);
};
