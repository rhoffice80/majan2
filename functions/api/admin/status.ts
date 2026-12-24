import {getAdminAuthState, jsonResponse, type PagesContext} from '../_lib';

export const onRequestGet = async (context: PagesContext): Promise<Response> => {
  const state = await getAdminAuthState(context.env);
  return jsonResponse(
    {
      mode: 'cloudflare-kv',
      kvBound: state.kvBound,
      adminConfigured: state.adminConfigured,
      managedByEnv: state.managedByEnv,
    },
    200
  );
};
