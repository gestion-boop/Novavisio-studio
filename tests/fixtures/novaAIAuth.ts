/** Synthetic unit-only owner/session. Nothing from a real project/account. */
export const authFixtureEnv={NEXT_PUBLIC_SUPABASE_URL:'https://novastudioe2e.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_novastudio_e2e_fixture',NOVAGEN_DIRECTORY_OWNER_ID:'11111111-2222-4333-8444-555555555555'};
export const ownerJwt='eyJhbGciOiJIUzI1NiJ9.eyJmaXh0dXJlIjoiT1dORVIifQ.fixture_signature';
export const ownerAuthFetcher=async()=>new Response(JSON.stringify({id:authFixtureEnv.NOVAGEN_DIRECTORY_OWNER_ID}),{headers:{'Content-Type':'application/json'}});
