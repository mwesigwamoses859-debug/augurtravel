(()=>{
const el=id=>document.getElementById(id),today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
let key='',rows=[],timer;
el('lock').onclick=()=>location.reload();
el('month').value=today().slice(0,7);
async function api(data){
 const r=await fetch('/api/augur',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!r.ok)throw Error(r.status===409?'Record changed. Refresh before editing.':r.status===403?'Check your access key.':'Request failed. Check setup, payment date and amount, then refresh.');
 return r.json()
}
let pendingOnly=false;
el('filterPaid').onclick=()=>{pendingOnly=!pendingOnly;el('filterPaid').setAttribute('aria-pressed',String(pendingOnly));el('filterPaid').textContent=pendingOnly?'Show all bookings':'Pending payments';draw()};
function draw(){
 let pending=0;
 const totals={UGX:0,USD:0},list=el('list'),due=[],travel=[];
 list.replaceChildren();
 for(const row of rows){
 const d=JSON.parse(row.details),pay=JSON.parse(row.payments);
 for(const p of pay)if(p.date.startsWith(el('month').value))totals[p.unit]+=p.amount;
 if(row.follow&&row.follow<=today()&&['New','Quoted'].includes(row.stage))due.push(row.id);
 if(row.stage==='Confirmed'&&row.departure>=today())travel.push(row.departure+' '+row.id);
 if(d.verification==='Pending')pending++;else if(pendingOnly)continue;
 if(!JSON.stringify(row).toLowerCase().includes(el('search').value.toLowerCase()))continue;
 const item=document.createElement('details');item.className='tile';
 item.innerHTML='<summary></summary><p></p><form><label>Stage<select name="stage"><option>New</option><option>Quoted</option><option>Confirmed</option><option>Completed</option><option>Closed</option></select></label><label>Departure<input name="departure" type="date"></label><label>Follow up<input name="follow" type="date"></label><strong>Record a received payment or negative refund only once</strong><label>Amount<input name="amount" type="number" step=".01"></label><select aria-label="Currency" name="unit"><option>USD</option><option>UGX</option></select><label>Received on<input type="date" name="date"></label><button class="go">Save record</button><output></output></form>';
 item.querySelector('summary').textContent=[d.verification?'Payment '+d.verification:row.stage,d.name,d.school,d.group,d.service,d.amountUGX?'UGX '+d.amountUGX.toLocaleString():'',row.id,row.created.slice(0,10)].filter(Boolean).join(' · ');
 let info=item.querySelector('p');info.style.whiteSpace='pre-line';info.textContent=Object.entries(d).filter(a=>a[1]).map(a=>a.join(' — ')).join('\n')+'\nEmail alert '+(row.notice?'accepted':'unconfirmed')+'\n'+pay.map(p=>[p.date,p.unit,p.amount].join(' ')).join('\n');
 if(d.verification){
 const box=document.createElement('div');box.className='paymentBox';
 const line=document.createElement('strong');line.textContent=d.verification+' · UGX '+d.amountUGX.toLocaleString('en-US')+' · '+d.transactionId;box.append(line);
 const desc=document.createElement('p');desc.textContent=[d.name,'+'+d.payerPhone,d.paidOn,d.school,d.group,d.trip,'Places: '+d.count].filter(Boolean).join(' · ');box.append(desc);
 item.insertBefore(box,info);
 if(d.verification==='Pending'){
 const review=document.createElement('form');
 review.innerHTML='<p>Check your own mobile money statement for the sender, date, amount and transaction ID. Approval confirms this booking and adds the payment once.</p><label>Re-enter the transaction ID from your phone<input name="transaction" autocomplete="off" maxlength="40"></label><label>Amount received in UGX<input name="amount" type="number" inputmode="numeric"></label><label><input type="checkbox" name="verified">I verified this payment on my phone</label><button class="go" type="submit">Approve and confirm</button><button type="button" class="go decline">Reject payment</button><p role="status"></p>';
 box.append(review);
 const message=review.querySelector('[role=status]');
 async function decide(decision){
 const transaction=review.elements.transaction.value.trim().toUpperCase(),amount=Number(review.elements.amount.value),checked=review.elements.verified.checked;
 if(decision==='approve'&&(!checked||amount!==d.amountUGX||transaction!==d.transactionId)){message.textContent='Check your statement again. Match both fields and tick the verification box.';return}
 if(!confirm((decision==='approve'?'Confirm and record UGX '+amount.toLocaleString():'Reject this payment without recording money')+' for '+row.id+'?'))return;
 review.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{await api({action:'reviewPayment',decision,amount,transaction,checked,id:row.id,rev:row.rev});await load()}catch(e){message.textContent=e.message+' Refresh before trying again.'}
 }
 review.onsubmit=e=>{e.preventDefault();decide('approve')};review.querySelector('.decline').onclick=()=>decide('reject');
 }
 if(d.verification!=='Approved'){info.nextElementSibling.remove();list.append(item);continue}
 const edit=info.nextElementSibling;
 edit.elements.amount.closest('label').remove();edit.elements.date.closest('label').remove();edit.elements.unit.remove();edit.querySelector('strong').remove();
 for(const option of [...edit.elements.stage.options])if(['New','Quoted'].includes(option.value))option.remove();
 }
 const f=info.nextElementSibling;for(const k of ['stage','departure','follow'])f.elements[k].value=row[k]||'';
 if(f.elements.date)f.elements.date.value=new Date().toISOString().slice(0,10);
 f.onsubmit=async e=>{e.preventDefault();const x=Object.fromEntries(new FormData(f));f.querySelector('button').disabled=true;
 try{await api({...x,amount:Number(x.amount||0),id:row.id,rev:row.rev,action:'save'});await load()}catch(error){f.querySelector('output').textContent=error.message}};
 list.append(item)
 }
 el('pendingCount').textContent=pending+' payments awaiting verification';el('cash').textContent='Net payments · USD '+totals.USD.toFixed(2)+' / UGX '+totals.UGX.toLocaleString();
 el('alertBox').textContent='Follow up today or overdue ('+due.length+') '+due.join(', ')+' · Upcoming departures '+(travel.sort().join(', ')||'none')
}
async function load(){try{let data=[],page;do{page=(await api({action:'list',offset:data.length})).rows;data.push(...page)}while(page.length===200);rows=data;el('desk').hidden=false;el('login').hidden=true;el('notice').textContent=rows.length+' enquiries · refresh for latest changes';draw()}catch(e){el('notice').textContent=e.message}}
el('login').onsubmit=e=>{e.preventDefault();key=el('key').value;el('key').value='';load()};
el('month').onchange=el('search').oninput=draw;el('refresh').onclick=load;
for(const name of ['keydown','pointerdown'])document.addEventListener(name,()=>{clearTimeout(timer);timer=setTimeout(()=>{if(key)location.reload()},900000)});
window.onpageshow=e=>{if(e.persisted)location.reload()}
})();
