import { test, expect, signIn } from './fixtures.ts';
import { createClient } from '@supabase/supabase-js';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
const png='iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNImRZFEmIY1TCqYfhqAADLiFQQhj03uAAAAABJRU5ErkJggg==';
test('owner previews and applies a generated home, members see only the applied image and themes remain available',async({page,connectedHousehold})=>{
 const url=requireLocalSupabase(process.env.VITE_SUPABASE_URL);
 const admin=createClient(url,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
 let objectPath='';
 // Only the paid-provider boundary is simulated. Jobs, budget, storage, signed URLs and application use local Supabase.
 await page.route('**/api/house-images',async route=>{
  if(route.request().method()==='GET') {
   const response=await route.fetch();const status=await response.json();await route.fulfill({response,json:{...status,enabled:true}});return;
  }
  const {data:{users}}=await admin.auth.admin.listUsers();
  const owner=users.find(user=>user.email===connectedHousehold.ownerEmail)!;
  const body=route.request().postDataJSON();
  const reserved=await admin.rpc('house_image_worker',{action:'reserve',payload:{userId:owner.id,requestId:body.requestId,budgetCents:500}});
  expect(reserved.error).toBeNull();
  const job=reserved.data;
  objectPath=`${job.householdId}/${job.id}.png`;
  expect((await admin.storage.from('house-images').upload(objectPath,Buffer.from(png,'base64'),{contentType:'image/png'})).error).toBeNull();
  expect((await admin.rpc('house_image_worker',{action:'finish',payload:{id:job.id,path:objectPath,success:true}})).error).toBeNull();
  await route.fulfill({json:{id:job.id,status:'ready'}});
 });
 try {
  await page.getByRole('button',{name:'Paramètres',exact:true}).click();
  await expect(page.locator('#house-image-form textarea')).toBeEnabled();
  const form=page.locator('#house-image-form');
  await form.getByLabel('Décrivez votre maison').fill('Une maison en briques claires, avec jardin et toiture rouge.');
  await form.getByRole('checkbox').check();
  await form.getByRole('button').click();
  await expect(page.locator('.house-preview img')).toBeVisible();
  await expect.poll(()=>page.locator('.house-preview img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#house-image-settings')).toContainText('Vous pourrez générer un nouvel aperçu');
  await expect(form.getByRole('button')).toBeDisabled();
  await page.getByRole('button',{name:'Utiliser cette maison',exact:true}).click();
  await page.getByRole('button',{name:'Maison',exact:true}).click();
  await expect(page.locator('.house-art img')).toHaveAttribute('src',/storage\/v1\/object\/sign\/house-images/);
  await page.reload();await expect(page.locator('.house-art img')).toHaveAttribute('src',/storage\/v1\/object\/sign\/house-images/);
  await page.getByRole('button',{name:'Se déconnecter',exact:true}).click();
  await expect(page.locator('.landing')).toBeVisible();
  await signIn(page,connectedHousehold.adultEmail,connectedHousehold.password);
  await expect(page.locator('.house-art img')).toHaveAttribute('src',/storage\/v1\/object\/sign\/house-images/);
  await page.getByRole('button',{name:'Paramètres',exact:true}).click();
  await expect(page.locator('#house-image-settings')).toHaveCount(0);
  await page.getByRole('button',{name:'Se déconnecter',exact:true}).click();
  await expect(page.locator('.landing')).toBeVisible();
  await signIn(page,connectedHousehold.ownerEmail,connectedHousehold.password);
  await page.getByRole('button',{name:'Paramètres',exact:true}).click();
  await page.getByRole('button',{name:'Maison moderne',exact:true}).click();
  await page.getByRole('button',{name:'Maison',exact:true}).click();
  await expect(page.locator('.house-art img')).toHaveAttribute('src','/houses/modern.png');
 } finally { if(objectPath)expect((await admin.storage.from('house-images').remove([objectPath])).error).toBeNull(); }
});
test('generation is explicitly unavailable when Google is not configured',async({page})=>{
 await page.getByRole('button',{name:'Paramètres',exact:true}).click();
 await expect(page.locator('#house-image-settings')).toContainText('La génération n’est pas encore activée');
 await expect(page.locator('#house-image-form button')).toBeDisabled();
});
