const API_PATH = '/api/signup';
const SEND_URL = 'https://api.resend.com/emails';
const LIMIT_BYTES = 2048;
const DEFAULT_FROM = 'Walton Beaches Gone Wild <onboarding@resend.dev>';
const emailPattern = /^[^\s@\x00-\x1f\x7f]+@[^\s@\x00-\x1f\x7f]+\.[^\s@\x00-\x1f\x7f]+$/;
function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && emailPattern.test(value);
}
function configured(env) {
  return Boolean(env.RESEND_API_KEY?.trim() && validEmail(env.SIGNUP_NOTIFY_TO?.trim()) && env.SIGNUP_LIMIT);
}
function json(body, status=200, extra={}) {
  return new Response(JSON.stringify(body), {status,headers:{
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    ...extra
  }});
}
async function readSmallJson(request) {
  const declared = request.headers.get('Content-Length');
  if (declared !== null && Number(declared) > LIMIT_BYTES) throw Error('too_large');
  if (!request.body) throw Error('invalid');
  const reader=request.body.getReader();
  const decoder=new TextDecoder();
  let length=0,body='';
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>LIMIT_BYTES){await reader.cancel();throw Error('too_large')}
      body+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(body+decoder.decode());
  } finally {reader.releaseLock()}
}
async function sha(value) {
  const buffer=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer),x=>x.toString(16).padStart(2,'0')).join('');
}
function error(message,status,headers) {
  return json({ok:false,message},status,headers);
}
// This route deliberately has no subscriber list, no email lookup, and no
// recipient or credential information in responses. The only notification
// destination comes from a private Worker secret.
export async function handleSignup(request,env,send=fetch) {
  if(request.method==='GET')return json({ready:configured(env)});
  if(request.method!=='POST')return error('Method not allowed.',405,{Allow:'GET, POST'});
  const origin=request.headers.get('Origin');
  if(origin!==new URL(request.url).origin)return error('Please submit from the game.',403);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))
    return error('Invalid signup request.',415);
  if(!configured(env))return error('Game update signups are not open yet.',503);
  let data;
  try { data=await readSmallJson(request); }
  catch(e){return error('Invalid signup request.',e.message==='too_large'?413:400)}
  if(!data||typeof data!=='object'||Array.isArray(data))return error('Invalid signup request.',400);
  const email=typeof data.email==='string'?data.email.trim():'';
  if(!validEmail(email)||data.consent!==true||!['home','pause'].includes(data.source))
    return error('Please enter a valid email address.',400);
  if(data.company)return error('Please try again.',400);
  try {
    // Bound each source and each email without storing plaintext subscriber
    // addresses in counters. No custom destination or message can be supplied.
    const ip=request.headers.get('CF-Connecting-IP')||'unknown';
    const [ipKey,emailKey]=await Promise.all([sha(ip),sha(email.toLowerCase())]);
    const [ipLimit,emailLimit]=await Promise.all([
      env.SIGNUP_LIMIT.limit({key:'ip:'+ipKey}),
      env.SIGNUP_LIMIT.limit({key:'email:'+emailKey})
    ]);
    if(!ipLimit.success||!emailLimit.success)
      return error('Too many requests. Please try again in a minute.',429,{'Retry-After':'60'});
    const recipient=env.SIGNUP_NOTIFY_TO.trim();
    const sender=env.SIGNUP_FROM?.trim()||DEFAULT_FROM;
    const date=new Date().toISOString().slice(0,10);
    const result=await send(SEND_URL,{
      method:'POST',
      headers:{
        'Authorization':'Bearer '+env.RESEND_API_KEY.trim(),
        'Content-Type':'application/json',
        'Idempotency-Key':'walton-signup/'+emailKey+'/'+date
      },
      body:JSON.stringify({
        from:sender,
        to:[recipient],
        subject:'New Walton Beaches Gone Wild signup',
        text:'A player requested game updates.\n\nEmail: '+email+'\n\nConsent: Opted in through the game update signup form.'
      })
    });
    // Do not log or relay the Resend response: errors can contain recipient
    // addresses or provider details. Only acknowledge a successful API result.
    if(!result.ok)return error('We could not complete your signup. Please try again later.',502);
    const accepted=await result.json().catch(()=>null);
    if(typeof accepted?.id!=='string'||!accepted.id)return error('We could not complete your signup. Please try again later.',502);
    return json({ok:true,message:'Thanks! You are signed up for game updates.'});
  } catch {
    return error('We could not complete your signup. Please try again later.',503);
  }
}
export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname;
    if(path===API_PATH)return handleSignup(request,env);
    if(path.startsWith('/api/'))return error('Not found.',404);
    return env.ASSETS.fetch(request);
  }
};
