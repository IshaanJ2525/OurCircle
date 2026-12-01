const {onDocumentCreated}=require("firebase-functions/v2/firestore");
const admin=require("firebase-admin");admin.initializeApp();
async function push(cid,uid,title,body){
 const db=admin.firestore(),c=(await db.doc(`circles/${cid}`).get()).data();if(!c)return;
 const ids=c.memberIds.filter(u=>u!==uid),toks=[];
 for(let i=0;i<ids.length;i+=30)(await db.collection("fcmTokens").where("uid","in",ids.slice(i,i+30)).get()).forEach(d=>toks.push(d.id));
 if(!toks.length)return;
 const r=await admin.messaging().sendEachForMulticast({tokens:toks,notification:{title:title||c.members?.[uid]?.name||"OurCircle",body}});
 r.responses.forEach((x,i)=>{if(!x.success&&/not-registered|invalid/.test(x.error.code))db.doc(`fcmTokens/${toks[i]}`).delete()});
}
exports.onMessage=onDocumentCreated("circles/{cid}/messages/{id}",e=>{const m=e.data.data();return push(e.params.cid,m.uid,null,m.text)});
exports.onActivity=onDocumentCreated("circles/{cid}/activity/{id}",e=>{const m=e.data.data();return push(e.params.cid,m.uid,"OurCircle",m.text)});
