const send=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const owner='mwesigwamoses859@gmail.com';
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const states=['New','Quoted','Confirmed','Completed','Closed'];
const validDate=s=>!s||(/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s));
async function mail(env,row){
 if(!env.RESEND_API_KEY||!env.AUGUR_FROM)return false;
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':row.id},body:JSON.stringify({from:env.AUGUR_FROM,to:[owner],subject:'Augur enquiry '+row.id,text:'New request saved. Open https://augurtravel.com/office to review '+row.id+'.'})});
 return r.ok;
}
export async function onRequest({request,env}){
 const db=env.BOOKINGS_DB||env.MARKETING_DB;
 const active=!!db&&new URL(request.url).hostname==='augurtravel.com';
 let key=env.AUGUR_ADMIN_KEY;
 if(active&&!(key?.length>=32)){
 try{
 try{key=(await db.prepare('SELECT office_key FROM augur_owner WHERE slot=1').first())?.office_key}catch{} if(!key){await db.prepare('CREATE TABLE IF NOT EXISTS augur_owner (slot INTEGER PRIMARY KEY, office_key TEXT NOT NULL)').run();
 await db.prepare('INSERT OR IGNORE INTO augur_owner(slot,office_key) VALUES(1,lower(hex(randomblob(32))))').run();
 key=(await db.prepare('SELECT office_key FROM augur_owner WHERE slot=1').first()).office_key;}
 if(!key||key.length!==64)return send({},503)
 }catch{return send({},503)}
 }
 if(request.method==='GET')return send({ready:!!active,email:!!(active&&env.RESEND_API_KEY&&env.AUGUR_FROM)});
 if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return send({},403);
 if(!active)return send({},503);
 if(Number(request.headers.get('Content-Length')||1e6)>16000)return send({},413);
 try{
 const body=await request.json(),admin=!['create','submitPayment','paymentStatus'].includes(body.action);
 if(admin&&await hash(request.headers.get('Authorization')||'')!==await hash('Bearer '+key))return send({},403);
 await db.prepare("CREATE TABLE IF NOT EXISTS augur_requests (id TEXT PRIMARY KEY, created TEXT NOT NULL, details TEXT NOT NULL, stage TEXT DEFAULT 'New', departure TEXT, follow TEXT, payments TEXT DEFAULT '[]', rev INTEGER DEFAULT 0, notice INTEGER DEFAULT 0, quota TEXT)").run();
 const now=new Date(),day=now.toISOString().slice(0,10);
 const ugandaDay=new Date(Date.now()+10800000).toISOString().slice(0,10);
 if(body.action==='paymentStatus'){
   if(!/^AUG-[A-F0-9]{16}$/.test(body.id)||!/^256\d{9}$/.test(body.phone))return send({},400);
   const record=await db.prepare("SELECT json_extract(details,'$.verification') AS status FROM augur_requests WHERE id=? AND json_extract(details,'$.payerPhone')=?").bind(body.id,body.phone).first();
   return record?.status?send({status:record.status}):send({},404)
 }
 if(body.action==='submitPayment'){
   const clean=(k,max=100)=>typeof body[k]==='string'&&body[k].length<=max?body[k].trim():'';
   const id=clean('id'),kind=clean('kind'),name=clean('payer'),payerPhone=clean('phone'),trip=clean('trip',180),start=clean('start'),paidOn=clean('paidOn'),transactionId=clean('transaction',50).toUpperCase();
   const services={school:'School excursion',standard:'Beach party',vip:'Beach party VIP',individual:'Individual trip'};
   const school=kind==='school'?clean('school'):'',group=kind==='school'?clean('group',70):'';
   const amount=body.amount,count=body.count;
   if(!Object.hasOwn(services,kind)||!/^AUG-[A-F0-9]{16}$/.test(id)||!name||!/^256\d{9}$/.test(payerPhone)||!trip||!paidOn||!start||!validDate(start)||!validDate(paidOn)||paidOn>ugandaDay||start<ugandaDay||paidOn>start||!Number.isSafeInteger(amount)||amount<1||amount>1000000000||!Number.isInteger(count)||count<1||count>500||!(/^[A-Z0-9]{6,40}$/.test(transactionId))||!/\d/.test(transactionId)||body.trap||(kind==='school'&&(!school||!group)))return send({},400);
   const d={service:services[kind],trip,start,name,payerPhone,school,group,count,amountUGX:amount,paidOn,transactionId,verification:'Pending'};
   const details=JSON.stringify(d);
   const quota=await hash(key+'payment'+ugandaDay+request.headers.get('CF-Connecting-IP'));
   await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS augur_tx_once ON augur_requests(json_extract(details,'$.transactionId')) WHERE json_extract(details,'$.verification') IN ('Pending','Approved')").run();
   const result=await db.prepare("INSERT OR IGNORE INTO augur_requests(id,created,details,departure,follow,quota) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM augur_requests WHERE quota=?)<150").bind(id,now.toISOString(),details,start,ugandaDay,quota,quota).run();
   if(!result.meta.changes){
     const match=await db.prepare('SELECT id FROM augur_requests WHERE id=? AND details=?').bind(id,details).first();
     if(!match)return send({},409)
   }else{try{if(await mail(env,{id}))await db.prepare('UPDATE augur_requests SET notice=1 WHERE id=?').bind(id).run()}catch{}}
   return send({id,status:'Pending'},201)
 }
 if(body.action==='reviewPayment'){
   const item=await db.prepare("SELECT details FROM augur_requests WHERE id=? AND rev=? AND json_extract(details,'$.verification')='Pending'").bind(body.id,body.rev).first();
   if(!item)return send({},409);
   const d=JSON.parse(item.details),approved=body.decision==='approve';
   if(!approved&&body.decision!=='reject')return send({},400);
   if(approved&&(body.checked!==true||body.amount!==d.amountUGX||body.transaction!==d.transactionId))return send({},400);
   d.verification=approved?'Approved':'Rejected';d.reviewedAt=now.toISOString();
   const ledger=approved?[{amount:d.amountUGX,date:d.paidOn,unit:'UGX',transaction:d.transactionId}]:[];
   const result=await db.prepare("UPDATE augur_requests SET details=?,payments=?,stage=?,follow='',rev=rev+1 WHERE id=? AND rev=? AND json_extract(details,'$.verification')='Pending'").bind(JSON.stringify(d),JSON.stringify(ledger),approved?'Confirmed':'Closed',body.id,body.rev).run();
   return send({},result.meta.changes?200:409)
 }
 if(admin){
 if(body.action==='list'){
 const result=await db.prepare('SELECT id,created,details,stage,departure,follow,payments,rev,notice FROM augur_requests ORDER BY created DESC LIMIT 200 OFFSET ?').bind(Math.max(0,parseInt(body.offset)||0)).all();
 return send({rows:result.results});
 }
 if(body.action!=='save'||!states.includes(body.stage)||!validDate(body.follow)||!validDate(body.departure))return send({},400);
 const row=await db.prepare('SELECT details,payments FROM augur_requests WHERE id=? AND rev=?').bind(body.id,body.rev).first();
 if(!row)return send({},409);
 const decision=JSON.parse(row.details).verification;
 if(decision&&(decision!=='Approved'||body.amount||!['Confirmed','Completed','Closed'].includes(body.stage)))return send({},409);
 const payments=JSON.parse(row.payments);
 if(body.amount){
 if(!['UGX','USD'].includes(body.unit)||!Number.isFinite(body.amount)||Math.abs(body.amount)>1e11||!body.date||!validDate(body.date)||body.date>day||Math.abs(body.amount*(body.unit==='USD'?100:1)-Math.round(body.amount*(body.unit==='USD'?100:1)))>0.0001)return send({},400);
 payments.push({amount:body.amount,date:body.date,unit:body.unit});
 }
 const change=await db.prepare('UPDATE augur_requests SET stage=?,departure=?,follow=?,payments=?,rev=rev+1 WHERE id=? AND rev=?').bind(body.stage,body.departure,body.follow,JSON.stringify(payments),body.id,body.rev).run();
 return send({},change.meta.changes?200:409)
 }
 const d={},keys=['service','trip','start','end','adults','children','comfort','budget','route','notes','name','contact','country','reply'];
 for(const k of keys){d[k]=String(body.data?.[k]??'').trim();if(d[k].length>(k==='notes'?2400:350))return send({},400)}
 if(!d.name||!d.service||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact)||(/^\+?[\d\s().-]{7,25}$/.test(d.contact)&&d.contact.replace(/\D/g,'').length>=7))||!validDate(d.start)||!validDate(d.end)||(d.start&&d.end&&d.start>d.end)||!/^[1-9]\d{0,4}$/.test(d.adults)||!/^\d{0,5}$/.test(d.children)||body.trap||!/^AUG-[A-F0-9]{16}$/.test(body.id))return send({},400);
 const quota=await hash(key+day+request.headers.get('CF-Connecting-IP'));
 const details=JSON.stringify(d);
 const follow=new Date(+now+86400000).toISOString().slice(0,10);
 const created=await db.prepare('INSERT OR IGNORE INTO augur_requests(id,created,details,departure,follow,quota) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM augur_requests WHERE quota=?)<8').bind(body.id,now.toISOString(),details,d.start,follow,quota,quota).run();
 if(!created.meta.changes){
 const old=await db.prepare('SELECT id,notice FROM augur_requests WHERE id=? AND details=?').bind(body.id,details).first();
 return old?send({id:old.id}):send({},429);
 }
 try{if(await mail(env,body))await db.prepare('UPDATE augur_requests SET notice=1 WHERE id=?').bind(body.id).run()}catch{}
 return send({id:body.id},201)
 }catch{return send({},503)}
}
