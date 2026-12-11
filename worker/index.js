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

const CAT=[[/swiggy|zomato|restaurant|cafe|coffee|starbucks|pizza|mcdonald|kfc|bakery|dominos|blinkit|zepto|bigbasket|food/i,"Food"],[/uber|ola|rapido|metro|irctc|petrol|fuel|indian ?oil|bharat ?pet|hpcl|fastag|airlines|indigo|redbus/i,"Travel"],[/electric|power|water|gas|jio|airtel|vodafone|broadband|recharge|insurance|rent/i,"Bills"],[/amazon|flipkart|myntra|ikea|dmart|reliance|mart|store|pharmacy|apollo/i,"Home"],[/netflix|spotify|prime|hotstar|bookmyshow|pvr|inox|cinema|game/i,"Fun"]];
// Apple Pay -> expense. The Shortcut posts {merchant, amount, card}; the link's key maps to a user + space (hooks/{key}).
async function hook(req,env,cors){
 const sa=JSON.parse(env.SA),P=sa.project_id,k=new URL(req.url).searchParams.get("k")||"";
 if(!/^[a-z0-9]{24}$/.test(k))return new Response("bad key",{status:400,headers:cors});
 const at=await accessToken(sa),H={authorization:"Bearer "+at,"content-type":"application/json"},fs=`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
 const h=await fetch(`${fs}/hooks/${k}`,{headers:H}).then(r=>r.json()),uid=h.fields?.uid?.stringValue,cid=h.fields?.cid?.stringValue,tz=h.fields?.tz?.stringValue||"UTC";
 if(!uid||!cid)return new Response("unknown key",{status:403,headers:cors});
 const b=await req.json().catch(()=>({})),amount=parseFloat(String(b.amount??"").replace(/,/g,"").replace(/[^0-9.]/g,""));
 if(!(amount>0))return new Response("no amount",{status:400,headers:cors});
 const title=String(b.merchant||"Apple Pay").trim().slice(0,60)||"Apple Pay",cat=(CAT.find(([re])=>re.test(title))||[,"Other"])[1];
 let date;try{date=new Date().toLocaleDateString("en-CA",{timeZone:tz})}catch{date=new Date().toISOString().slice(0,10)}
 const f=(o)=>({fields:o}),S=v=>({stringValue:String(v)});
 const r=await fetch(`${fs}/circles/${encodeURIComponent(cid)}/expenses`,{method:"POST",headers:H,body:JSON.stringify(f({title:S(title),amount:{doubleValue:amount},cat:S(cat),date:S(date),paidBy:S(uid),by:S(uid),src:S("applepay"),card:S(String(b.card||"").slice(0,40)),ts:{timestampValue:new Date().toISOString()}}))});
 return new Response(r.ok?"added":"failed",{status:r.ok?200:502,headers:cors})}

export default{async fetch(req,env){
 const cors={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,OPTIONS"};
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(new URL(req.url).pathname.endsWith("/hook"))return hook(req,env,cors).catch(e=>new Response(String(e),{status:400,headers:cors}));
 try{
  const sa=JSON.parse(env.SA),P=sa.project_id,{cid,title,body,url,test}=await req.json();
  const jwks=await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com").then(r=>r.json());
  const uid=await verifyJWT((req.headers.get("authorization")||"").replace("Bearer ",""),jwks,P,"https://securetoken.google.com/"+P);
  const at=await accessToken(sa),H={authorization:"Bearer "+at,"content-type":"application/json"},fs=`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
  const c=await fetch(`${fs}/circles/${encodeURIComponent(cid)}`,{headers:H}).then(r=>r.json());
  const members=(c.fields?.memberIds?.arrayValue?.values||[]).map(v=>v.stringValue);
  if(!members.includes(uid))return new Response("not a member",{status:403,headers:cors});
  const to=test?[uid]:members.filter(m=>m!==uid);if(!to.length)return new Response("sent 0",{headers:cors});
  const q=await fetch(`${fs}:runQuery`,{method:"POST",headers:H,body:JSON.stringify({structuredQuery:{from:[{collectionId:"fcmTokens"}],where:{fieldFilter:{field:{fieldPath:"uid"},op:"IN",value:{arrayValue:{values:to.map(stringValue=>({stringValue}))}}}}}})}).then(r=>r.json());
  const toks=q.filter(x=>x.document).map(x=>x.document.name.split("/").pop());
  const link=/^https:\/\/\S+$/.test(url||"")?url:undefined; // tapping the notification opens the app
  const ok=await Promise.all(toks.map(async token=>{
   const r=await fetch(`https://fcm.googleapis.com/v1/projects/${P}/messages:send`,{method:"POST",headers:H,body:JSON.stringify({message:{token,notification:{title:String(title||"OurCircle").slice(0,80),body:String(body||"").slice(0,140)},webpush:{headers:{Urgency:"high",TTL:"3600"},...(link?{fcm_options:{link}}:{})}}})});
   if(r.status===404)await fetch(`${fs}/fcmTokens/${token}`,{method:"DELETE",headers:H}); // dead device
   return r.ok}));
  return new Response("sent "+ok.filter(Boolean).length,{headers:cors})
 }catch(e){return new Response(String(e),{status:400,headers:cors})}}}
