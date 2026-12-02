// Free push-sender for OurCircle (Cloudflare Worker). The app calls it after a message or activity;
// it checks the caller is signed in and in that space, then pushes to the other members' phones.
const enc=s=>new TextEncoder().encode(s),dec=b=>new TextDecoder().decode(b);
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const u8=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const ALG={name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"};

export async function signJWT(payload,pem){
 const key=await crypto.subtle.importKey("pkcs8",u8(pem.replace(/-----[^-]+-----|\s/g,"")),ALG,false,["sign"]);
 const h=b64u(enc(JSON.stringify({alg:"RS256",typ:"JWT"}))),p=b64u(enc(JSON.stringify(payload)));
 return h+"."+p+"."+b64u(await crypto.subtle.sign(ALG,key,enc(h+"."+p)))}

export async function verifyJWT(t,jwks,aud,iss){
 const[h,p,s]=t.split("."),hd=JSON.parse(dec(u8(h))),pl=JSON.parse(dec(u8(p))),jwk=jwks.keys.find(k=>k.kid===hd.kid);
 if(!jwk||hd.alg!=="RS256")throw Error("bad token");
 const key=await crypto.subtle.importKey("jwk",jwk,ALG,false,["verify"]);
 if(!await crypto.subtle.verify(ALG,key,u8(s),enc(h+"."+p)))throw Error("bad signature");
 if(pl.aud!==aud||pl.iss!==iss||pl.exp<Date.now()/1e3)throw Error("bad claims");
 return pl.sub}

async function accessToken(sa){
 const now=Math.floor(Date.now()/1e3);
 const jwt=await signJWT({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600},sa.private_key);
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion="+jwt}).then(r=>r.json());
 if(!r.access_token)throw Error("google auth failed");return r.access_token}

export default{async fetch(req,env){
 const cors={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,OPTIONS"};
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 try{
  const sa=JSON.parse(env.SA),P=sa.project_id,{cid,title,body}=await req.json();
  const jwks=await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com").then(r=>r.json());
  const uid=await verifyJWT((req.headers.get("authorization")||"").replace("Bearer ",""),jwks,P,"https://securetoken.google.com/"+P);
  const at=await accessToken(sa),H={authorization:"Bearer "+at,"content-type":"application/json"},fs=`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
  const c=await fetch(`${fs}/circles/${encodeURIComponent(cid)}`,{headers:H}).then(r=>r.json());
  const members=(c.fields?.memberIds?.arrayValue?.values||[]).map(v=>v.stringValue);
  if(!members.includes(uid))return new Response("not a member",{status:403,headers:cors});
  const others=members.filter(m=>m!==uid);if(!others.length)return new Response("ok",{headers:cors});
  const q=await fetch(`${fs}:runQuery`,{method:"POST",headers:H,body:JSON.stringify({structuredQuery:{from:[{collectionId:"fcmTokens"}],where:{fieldFilter:{field:{fieldPath:"uid"},op:"IN",value:{arrayValue:{values:others.map(stringValue=>({stringValue}))}}}}}})}).then(r=>r.json());
  const toks=q.filter(x=>x.document).map(x=>x.document.name.split("/").pop());
  await Promise.all(toks.map(token=>fetch(`https://fcm.googleapis.com/v1/projects/${P}/messages:send`,{method:"POST",headers:H,body:JSON.stringify({message:{token,notification:{title:String(title||"OurCircle").slice(0,80),body:String(body||"").slice(0,140)}}})})));
  return new Response("ok",{headers:cors})
 }catch(e){return new Response(String(e),{status:400,headers:cors})}}}
