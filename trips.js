(()=>{
const el=id=>document.getElementById(id), money=n=>'US$'+n.toLocaleString('en-US');
const trips=[
['Murchison Falls',[1300,1800],'Two nights on a bed-and-breakfast basis.', 'Murchison Falls National Park',['Kampala','Masindi','Murchison Falls','Kampala'],['Drive north via Masindi. Check in and discuss timing for the falls viewpoint.','Plan a morning game drive and a Nile boat trip towards the falls.','Allow time for the falls viewpoint if missed on arrival, then return to Kampala.']],
['Queen Elizabeth',[1250,1800],'Confirm park fees, activities and meals with Augur.','Queen Elizabeth National Park Uganda',['Kampala','Mbarara','Kasenyi plains','Kazinga Channel','Kampala'],['Travel west via Mbarara and settle in near the park.','Look for wildlife on the Kasenyi plains and plan a Kazinga Channel cruise.','Enjoy breakfast before the drive back to Kampala.']],
['Bwindi gorilla trekking',[2700,4600],'Gorilla permits included, subject to availability.','Bwindi Impenetrable National Park',['Kampala','Mbarara','Bwindi','Kampala'],['Leave early for the long drive southwest. Lodge location depends on your permit sector.','Attend the ranger briefing, trek in the forest and rest after returning to the lodge.','Drive back to Kampala with planned breaks. Avoid a tight flight connection.']]
];
function pdf(lines){
 const safe=s=>s.replace(/[^\x20-\x7E]/g,' ').replace(/[()\\]/g,'\\$&');
 let y=786,stream='0.06 0.23 0.18 rg\n';
 lines.forEach(([size,line])=>{for(let part of line.match(new RegExp('.{1,'+Math.floor(850/size)+'}(?:\\s|$)','g'))||[' ']){
 stream+='BT /F1 '+size+' Tf 46 '+y+' Td ('+safe(part)+') Tj ET\n';y-=size+5}y-=7});
 let objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let doc='%PDF-1.4\n',offsets='0000000000 65535 f \n';
 objs.forEach((o,i)=>{offsets+=String(doc.length).padStart(10,'0')+' 00000 n \n';doc+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
 doc+='xref\n0 6\n'+offsets+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+doc.length+'\n%%EOF';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([doc],{type:'application/pdf'}));a.download='Augur-'+el('where').value+'-proposal.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
if(el('planner')){
 const args=new URLSearchParams(location.search),today=new Date();
 el('when').min=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 if(['0','1','2'].includes(args.get('route')))el('where').value=args.get('route');
 function update(){
 const [name,rates,note,park,stops,days]=trips[+el('where').value],n=+el('party').value,date=el('when').value,style=el('styleChoice').value;
 const price=n===2?rates[0]:n===4?rates[1]:null;
 const total=price?money(price)+' total · '+money(price/n)+' each':'Custom quote needed';
 el('cost').textContent=total;el('routeTitle').textContent=name;
 el('conditions').textContent=note+' '+(style==='Advise me'?'':'Your '+style.toLowerCase()+' preference needs separate pricing. ')+'Rates are preliminary. Confirm dates, rooms, meals, transport, activities and fees before paying.';
 const qs=new URLSearchParams({service:'Safari',trip:'3 days - '+name,party:n,start:date,comfort:style});
 el('check').href='/booking-request?'+qs;
 el('days').replaceChildren(...days.map(d=>{const li=document.createElement('li');li.textContent=d;return li}));
 const map=el('routeMap'),track=el('stops');track.replaceChildren();
 stops.forEach((s,i)=>{let b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=()=>{for(let c of track.children)c.setAttribute('aria-pressed',String(c===b));el('place').textContent='View '+s+' on map';el('place').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s+', Uganda');if(map.src)map.src='https://maps.google.com/maps?q='+encodeURIComponent(s+', Uganda')+'&output=embed'};if(i)track.append(' → ');track.append(b)});
 track.children[2].click();
 el('loadMap').onclick=()=>{map.hidden=false;map.src='https://maps.google.com/maps?q='+encodeURIComponent(park)+'&output=embed';el('loadMap').hidden=true};
 el('routeLink').href='https://www.google.com/maps/dir/?api=1&origin=Kampala,Uganda&destination='+encodeURIComponent(park)+'&waypoints='+encodeURIComponent(stops[1]+', Uganda');
 el('saveTrip').onclick=()=>{if(!el('planner').reportValidity())return;pdf([[14,'AUGUR TOURS & TRAVEL   /   UGANDA'],[22,name],[14,'Preliminary quote and suggested itinerary'],[12,'Start: '+(date||'Flexible')+'   |   Adults: '+n+'   |   Preference: '+style],[18,total.replace('·',' / ')],[11,el('conditions').textContent],[11,'Illustrative route: '+stops.join(' > ')],...days.map((d,i)=>[12,'Day '+(i+1)+' - '+d]),[11,'This is a planning estimate, not a reservation or invoice. Optional stops and activities are subject to written confirmation.'],[12,'WhatsApp +256 789 218 570   |   mwesigwamoses859@gmail.com'],[11,'augurtravel.com/booking-request   |   Prepared '+new Date().toISOString().slice(0,10)]])};
 }
 el('planner').oninput=update;el('check').onclick=e=>{if(!el('planner').reportValidity())e.preventDefault()};el('planner').onsubmit=e=>{e.preventDefault();el('check').click()};update()
}
if(!el('guideAsk'))return;
const topics=[
['school schools pupil students children class educational trips excursion learners 100','School trip / educational tour','For a school group of 100 or any other size, send the pupil count, accompanying adults, school pickup area, venue and dates. Augur will check transport and admission costs. Leave out pupil names.'],
['airport pickup pick up flight entebbe transfer taxi arriving arrival','Airport transfer','Augur can arrange Entebbe pickups. Include your arrival date, flight number, destination, passenger count and luggage in the request. Confirm the fare and meeting point with the team.'],
['gorilla trekking permits permit bwindi included','Gorilla trekking','The three-day Bwindi trip includes gorilla permits. The group price is US$2,700 for two or US$4,600 for four. Permit availability and trekking sector need confirmation.'],
['queen elizabeth kazinga kasenyi','Safari','Queen Elizabeth combines plains and water. Three days cost US$1,250 for two or US$1,800 for four. Ask which park fees and activities are covered.'],
['murchison nile falls','Safari','Murchison Falls costs US$1,300 for two or US$1,800 for four over three days, with two nights on a bed-and-breakfast basis.'],
['budget afford price prices cost how much three day days 3 cheapest safari safaris','Safari','For two adults, Queen Elizabeth starts at US$1,250, Murchison Falls at US$1,300 and Bwindi at US$2,700. For four, the totals are US$1,800, US$1,800 and US$4,600 respectively. Other group sizes need a quote.'],
['car vehicle rental hire 4x4','Car hire','Tell us your route, pickup point, dates, number of seats and luggage. Ask for fuel, driver and mileage terms in writing.']];
el('guideAsk').onsubmit=e=>{e.preventDefault();let q=el('question').value.toLowerCase().match(/[a-z0-9]+/g)||[];
 const best=topics.map(([words,service,reply])=>({service,reply,score:words.split(' ').filter(w=>q.includes(w)).reduce((s,w)=>s+1/topics.filter(t=>t[0].split(' ').includes(w)).length,0)})).sort((a,b)=>b.score-a.score)[0];
 el('answer').textContent=best.score?best.reply:'Please ask the team for a tailored answer. Try “gorilla permits”, “airport pickup” or “three-day safari prices”.';
 el('askTeam').href='/booking-request?service='+encodeURIComponent(best.score?best.service:'Custom journey');el('askTeam').hidden=false;
};
})();
