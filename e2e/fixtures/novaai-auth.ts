import {expect,type Locator,type Page} from '@playwright/test';
export const authOrigin='https://novastudioe2e.supabase.co';
export const ownerFixture={id:'11111111-2222-4333-8444-555555555555',email:'owner@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
const payload={sub:ownerFixture.id,aud:'authenticated',role:'authenticated',iat:1767225600,exp:4102444800,session_id:'11111111-1111-4111-8111-111111111111'};
export const fixtureJWT=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify(payload)).toString('base64url')+'.fixture_signature';
const session={access_token:fixtureJWT,refresh_token:'mock-refresh-token-test',token_type:'bearer',expires_in:3600,expires_at:4102444800,user:ownerFixture};
export async function mockNovaAIAccount(page:Page,{initiallySignedIn=false}:{initiallySignedIn?:boolean}={}){
  const paths:string[]=[];
  if(initiallySignedIn)await page.addInitScript(({session})=>{
    if(!localStorage.getItem('mock-auth-seeded')){
      localStorage.setItem('mock-auth-seeded','1');
      localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify(session));
    }
  },{session});
  await page.context().route(authOrigin+'/**',async route=>{
    const url=new URL(route.request().url()),path=url.pathname,method=route.request().method();
    const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version'};
    if(method==='OPTIONS')return route.fulfill({status:204,headers});
    paths.push(path);
    if(path==='/auth/v1/token'||path==='/auth/v1/verify')return route.fulfill({json:session,headers});
    if(path==='/auth/v1/user')return route.fulfill({json:ownerFixture,headers});
    if(path==='/auth/v1/logout'||path==='/auth/v1/otp')return route.fulfill({status:200,json:{},headers});
    // Any accidental DB/storage call is visible to the test and rejected.
    return route.fulfill({status:403,json:{error:'No Cloud requests allowed'},headers});
  });
  return {paths};
}
export async function loginNovaAIAccount(scope:Locator){
  await scope.getByLabel('Adresse e-mail NovaStudio',{exact:true}).fill(ownerFixture.email);
  await scope.getByLabel('Mot de passe NovaStudio',{exact:true}).fill('mock-existing-password');
  await scope.getByRole('button',{name:'Se connecter à NovaStudio',exact:true}).click();
  await expect(scope.getByText('Compte NovaStudio connecté',{exact:true})).toBeVisible({timeout:15000});
}
