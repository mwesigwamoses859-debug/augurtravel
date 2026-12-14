const menu=document.querySelector('.menu-toggle');const nav=document.querySelector('#site-nav');
menu.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');}});
const get=id=>document.getElementById(id);
function updateFinder(){const travelers=get('finder-travelers');const count=Math.max(1,parseInt(travelers.value,10)||1);const dest=get('finder-destination').value;const act=get('finder-activity').value;const dur=get('finder-duration').value;const text='Hello Augur Tours, I would like a quote for '+act+' in '+dest+' for '+dur+'. We are '+count+' traveller(s).';get('safari-finder-link').href='https://wa.me/256789218570?text='+encodeURIComponent(text);const builder=get('safari-finder-builder');if(builder){builder.href='/booking-request?service=Safari&trip='+encodeURIComponent(dur+' '+dest+' ('+act+')')+'&party='+count;}}
['finder-destination','finder-activity','finder-duration','finder-travelers'].forEach(id=>{get(id).addEventListener('input',updateFinder);get(id).addEventListener('change',updateFinder);});updateFinder();
function updateEnquiry(){const val=(id,fallback)=>get(id).value.trim()||fallback;const count=Math.max(1,parseInt(get('contact-travelers').value,10)||1);const text='Hello Augur Tours, my name is '+val('contact-name','a traveller')+'. I have a '+val('contact-type','travel')+' enquiry. Travel month: '+val('contact-month','Not sure yet')+'. Trip length: '+val('contact-duration','Not sure yet')+'. Travellers: '+count+'. Budget guide: '+val('contact-budget','Not sure yet')+'. You can reach me through '+val('contact-reach','my contact details')+'. '+val('contact-message','Please help me plan my trip.');get('contact-whatsapp-link').href='https://wa.me/256789218570?text='+encodeURIComponent(text);get('contact-email-link').href='mailto:mwesigwamoses859@gmail.com?subject=Augur%20booking%20enquiry&body='+encodeURIComponent(text);}
const form=get('booking-enquiry-form');form.addEventListener('input',updateEnquiry);form.addEventListener('change',updateEnquiry);form.addEventListener('submit',e=>{e.preventDefault();get('contact-whatsapp-link').click();});updateEnquiry();



document.getElementById('continue-full').onclick=e=>{
 const val=k=>document.getElementById('contact-'+k).value;
 const details={name:val('name'),contact:val('reach'),notes:[val('month'),val('duration'),val('message')].join(' / '),comfort:val('budget')};
 try{sessionStorage.setItem('augurOnce',JSON.stringify({...details,at:Date.now()}))}catch{e.preventDefault();alert('Please use WhatsApp or email to keep these details.');return}
 e.currentTarget.href='/booking-request?from=home&'+new URLSearchParams({service:val('type')==='Tour package'?'Safari':val('type'),party:val('travelers')})
};