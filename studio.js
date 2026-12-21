let start='2023-01-01',end='2025-12-31',custom=['2025-01-01','2025-12-31'],compare=false,stage=0,reviewQ='',selected=null;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const prior=d=>new Date(Date.parse(d)-86400000*(d.endsWith('02-29')?1:0)).toISOString().slice(0,10).replace(/^\d{4}/,v=>+v-1);
function monthsBetween(a,b){let list=[];for(let i=a.slice(0,7);i<=b.slice(0,7);i=new Date(Date.UTC(+i.slice(0,4),+i.slice(5),1)).toISOString().slice(0,7))list.push(i);return list}
function sliceData(lo,hi,id){return calc(...[D.e,D.m,D.r].map(a=>a.filter(x=>(!id||x[1]==id)&&x.at(-1)>=lo&&x.at(-1)<=hi)))}
const periodData=id=>sliceData(start,end,id);
function applyRange(){
 let a=$('from').value,b=$('to').value;
 if(!a||!b||a>b||a<'2023-01-01'||b>'2025-12-31'){ $('warning').textContent='Choose dates in order within 2023–2025.';return }
 custom=[a,b];render()
}
function zoomMonth(m){
 let last=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
 custom=[m+'-01',last];$('period').value='custom';render()
}
function configure(){
 if(compare&&!year){$('period').value=year='2025'}
 ;[start,end]=year=='custom'?custom:[(year||'2023')+'-01-01',(year||'2025')+'-12-31'];
 if(start<'2024')compare=false;
 $('range').hidden=year!='custom';$('from').value=custom[0];$('to').value=custom[1];$('warning').textContent='';
 $('compare').disabled=!!year&&start<'2024';$('compare').setAttribute('aria-pressed',compare);$('compare').title=!year?'Compare 2025 with 2024':start<'2024'?'Prior-year data unavailable':'Compare with the previous year';
 $('hover').hidden=true;
 document.querySelector('h1').textContent=titles[page];
 $('subtitle').textContent=(D.p[pid]||'All products')+'  ·  '+(year=='custom'?start+' – '+end:year?'Jan – Dec '+year:'Jan 2023 – Dec 2025')+(compare?'  ·  vs '+prior(start)+' – '+prior(end):'');
}
function selectItem(id){$('item').value=pid==id?'':id;render();window.scrollTo(0,0)}
function expandPanel(button){
 let a=button.closest('article'),expanded=a.classList.toggle('large');
 document.body.classList.toggle('locked',expanded);button.title=expanded?'Collapse panel':'Expand panel';button.setAttribute('aria-label',button.title);button.innerHTML=expanded?'×':'⤢';button.focus()
}
function enhance(d,metrics,prev){
 if(!document.querySelectorAll)return;

 selected=d;document.body.classList.remove('locked');
 document.querySelectorAll('#view article:not(.kpi):not(.note)').forEach(a=>{
 let r=a.querySelector('.row');if(!r)return;
 r.insertAdjacentHTML('beforeend','<button class="expand" title="Expand panel" aria-label="Expand panel" onclick="expandPanel(this)">⤢</button>')
 });
 if(innerWidth<=640){
 let ticks=document.querySelectorAll('.chart svg text[text-anchor]:not([x="40"])');
 if(ticks.length>6)ticks.forEach((tick,i)=>{if(i%2===1)tick.style.display='none'});
}
document.querySelectorAll('.kpi').forEach((el,i)=>{
 let k=metrics[i],v=d[k],n=el.querySelector('.value').firstChild,watch=el.querySelector('.spark');
 if(watch)watch.setAttribute('aria-hidden','true');
 if(page<5&&document.querySelector('[aria-label="Trend metric"] option[value="'+k+'"]')){
 el.tabIndex=0;el.setAttribute('role','button');el.title='Show monthly '+keys[k][0].toLowerCase();el.onclick=()=>{metric=k;render()};el.onkeydown=e=>{if(e.key=='Enter')el.click()}
 }
 if(v==null||!v||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let t=performance.now();function tick(now){let u=Math.max(0,Math.min(1,(now-t)/220)),x=v*(1-(1-u)**3);n.nodeValue=fmt(Number.isInteger(v)?Math.round(x):x,k);if(u<1)requestAnimationFrame(tick)} requestAnimationFrame(tick);
 });
 if(page===4){
 reviewRows();
 let ringEl=document.querySelector('.donut'),labels=['Positive','Negative','Neutral','Mixed'];
 if(ringEl&&d.r.length){
 ringEl.title='Select a sentiment segment';ringEl.style.cursor='pointer';
 ringEl.onclick=e=>{
 let rect=ringEl.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 let fraction=(Math.atan2(x,-y)/(2*Math.PI)+1)%1;
 if(Math.hypot(x,y)<rect.width*.385)setTone('All labels');
 else {let total=0;for(let l of labels){total+=d.r.filter(r=>r[3]==l).length;if(fraction<total/d.r.length){setTone(l);break}}}
 $('reviewQ').scrollIntoView({block:'center'})
 };
 ringEl.parentElement.querySelectorAll('.line').forEach((el,i)=>{el.tabIndex=0;el.style.cursor='pointer';el.setAttribute('role','button');el.onclick=()=>{setTone(labels[i]);$('reviewQ').scrollIntoView({block:'center'})};el.onkeydown=e=>{if(e.key=='Enter')el.click()}});
 }
}
 if(prev){
 let k=metrics[0],delta=d[k]==null||prev[k]==null?null:d[k]-prev[k];
 if(delta!=null)$('view').querySelector('.cards').insertAdjacentHTML('afterend','<div class="compareline">'+keys[k][0]+' '+(Math.abs(delta)<.005?'was unchanged':(delta>0?'rose':'fell')+' from '+fmt(prev[k],k)+' to '+fmt(d[k],k))+' over the same dates one year apart. '+['Review checkout outcomes by product.','Compare stage activity before testing changes.','Compare formats to isolate changes in the content mix.','Check buyer frequency alongside audience size.','Check review volume and complaint topics.','Compare product views with checkout counts.'][page]+'</div>')
 }
}
function present(){
 if(document.body.classList.contains('present')){document.body.classList.remove('present');if(document.fullscreenElement)document.exitFullscreen();return}
 document.body.classList.add('present');document.documentElement.requestFullscreen?.().catch(()=>{});
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('present')});
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key=='Escape'){if(document.querySelector('.large'))document.querySelector('.large .expand').click();else document.body.classList.remove('present')}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 if(e.key=='/'||((e.metaKey||e.ctrlKey)&&e.key=='k')){e.preventDefault();searchOpen()}
 if(document.body.classList.contains('present')&&['ArrowLeft','ArrowRight'].includes(e.key))go((page+(e.key=='ArrowLeft'?tabs.length-1:1))%tabs.length)
});
function searchOpen(){$('finder').showModal();$('query').value='';searchList();$('query').focus()}
function searchList(){
 let q=$('query').value.trim().toLowerCase(),options=[];
 titles.forEach((t,i)=>options.push(['Page',t,'go('+i+')',tabs[i]]));
 Object.entries(D.p).forEach(([id,n])=>options.push(['Product',n,"$('item').value="+id+";go(0)",'']));
 [...group(D.r,x=>x[5])].forEach(([s,a])=>options.push([a[0][4],s,'openPhrase('+D.r.indexOf(a[0])+')',a[0][3]]));
 $('results').innerHTML=options.filter(([k,n,f,h])=>(k+' '+n+' '+h).toLowerCase().includes(q)).map(([k,n,f])=>`<button onclick="$('finder').close();${f}"><small>${k}</small>${esc(n)}</button>`).join('')||'<p>No results. Try delivery or basketball.</p>'
}
function openPhrase(i){tone='All labels';reviewQ=D.r[i][5];go(4)}
function funnel(d){
 let a=['HOMEPAGE','PRODUCTPAGE','CHECKOUT','PURCHASE'].map((k,i)=>i==3?d.p:d.e.filter(r=>r[3]==k)),max=Math.max(1,...a.map(x=>x.length)),b=a[stage],time=b.map(x=>x[5]).filter(x=>x!=null);
 let names=['Homepage','Product page','Checkout','Purchase'];
 let body=a.map((x,i)=>`<button class="stage" aria-pressed="${stage==i}" onclick="stage=${i};render()"><span>${names[i]}</span><span class="track"><i style="width:${x.length*100/max}%"></i></span>${num(x.length)}</button>`).join('');
 return grid(card('Journey activity','Select a stage. Purchases are included in checkout totals.',body+'<p>These counts are independent events. A customer can appear at multiple stages.</p>'),card(names[stage]+' detail','Unique customers · '+unique(b.map(x=>x[2])),bars([...group(b,x=>x[4])].map(([l,r])=>[l,r.length]))+'<p>Average duration · '+(avg(time)?.toFixed(1)??'—')+' (source units)<br>'+num(b.length-time.length)+' events with unknown duration</p>'))
}
function scatter(base){
 let list=Object.entries(D.p).map(([id,n])=>({id,n,...periodData(id)})).filter(r=>r.ctr!=null&&r.completion!=null).sort((a,b)=>b.outcomes-a.outcomes);
 if(!list.length)return '<p>No products with both views and checkout outcomes.</p>';
 let low=Math.min(...list.map(r=>r.ctr)),high=Math.max(...list.map(r=>r.ctr)),margin=Math.max(.3,(high-low)*.13);
 let mx=Math.max(...list.map(r=>r.completion),1)*1.09,minY=Math.max(0,low-margin),my=high+margin-minY,x=n=>65+560*n/mx,y=n=>280-238*(n-minY)/my,X=x(base.completion),Y=y(base.ctr);
 let svg=`<div class="scroll"><svg class="matrix" viewBox="0 0 680 340"><rect x="65" y="42" width="560" height="238" rx="10" fill="#a1bef51c"/><rect x="65" y="42" width="${X-65}" height="${Y-42}" fill="#5898ff29"/><rect x="${X}" y="42" width="${625-X}" height="${Y-42}" fill="#59caae2b"/><path d="M65 ${Y}H625 M${X} 42V280" stroke="#7f9fc7" stroke-dasharray="5 5"/><text x="65" y="24">CTR ↑</text><text x="345" y="330" text-anchor="middle">Checkout completion →</text>`;
 for(let i=0;i<=4;i++)svg+=`<text x="56" y="${y(minY+i*my/4)+4}" text-anchor="end">${(minY+i*my/4).toFixed(1)}%</text><text x="${x(i*mx/4)}" y="304" text-anchor="middle">${(i*mx/4).toFixed(1)}%</text>`;
 for(let r of list){
 let tip=r.n+' · CTR '+pct(r.ctr)+' · Completion '+pct(r.completion)+' · '+r.outcomes+' outcomes';
 svg+=`<circle role="button" tabindex="0" aria-label="${tip}" onfocus="bubble(this)" onmouseenter="bubble(this)" onblur="$('hover').hidden=true" onmouseleave="$('hover').hidden=true" onclick="selectItem(${r.id})" onkeydown="if(event.key==='Enter')selectItem(${r.id})" cx="${x(r.completion)}" cy="${y(r.ctr)}" r="${3.5+Math.sqrt(r.outcomes)*.91}" opacity="${!pid||pid==r.id?.85:.32}" stroke="white" stroke-width="1.7" fill="${r.ctr>=base.ctr?(r.completion>=base.completion?'#279e8b':'#2769d5'):'#87afe5'}"/>`
 }
 return svg+'</svg></div><div class="legend"><span><i class="dot" style="background:#2769d5"></i>Investigate checkout</span><span><i class="dot" style="background:#279e8b"></i>Promote</span><span><i class="dot" style="background:#87afe5"></i>Below average CTR</span></div><p>'+list.length+' products with both rates. The plot retains all products for comparison.</p>'
}
function bubble(el){let h=$('hover'),b=el.getBoundingClientRect();h.hidden=false;h.textContent=el.getAttribute('aria-label');h.style.left=Math.max(8,Math.min(innerWidth-274,b.left-110))+'px';h.style.top=Math.max(8,b.top-74)+'px'}
function heat(d){
 let months=monthly.map(m=>m.month),buckets=new Map;
 for(let [id,rs] of d.b){let ids=new Set(rs.map(r=>months.indexOf(r[0]))),first=Math.min(...ids);if(!buckets.has(first))buckets.set(first,[]);buckets.get(first).push(ids)}
 let out='<div class="scroll"><table class="heat"><thead><tr><th>First purchase</th><th>Buyers</th>'+months.map((_,i)=>'<th>M'+i+'</th>').join('')+'</tr></thead><tbody>';
 for(let [i,rows] of [...buckets].sort(([a],[b])=>a-b)){
 out+='<tr><td>'+monthName(months[i])+'</td><td>'+rows.length+'</td>'+months.map((m,j)=>{
 if(i+j>=months.length)return '<td>·</td>';
 let count=rows.filter(s=>s.has(i+j)).length,v=count/rows.length;
 return `<td title="${monthName(months[i+j])} · ${count} of ${rows.length} buyers" style="background:rgba(58,129,225,${.045+.85*v});${v>.59?'color:white':''}">${Math.round(100*v)}%</td>`
 }).join('')+'</tr>'}
 return card('Monthly buyer retention','Cohorts begin with the first purchase in this selection. M0 is that month. Each later cell shows the share who purchased again in that month.',buckets.size?out+'</tbody></table></div><p>Hover for buyer counts. A dot marks a future month outside the selection. Small cohorts can produce large swings.</p>':'<p>No buyers in this selection.</p>','','wide')
}
function setTone(s){tone=s;reviewQ='';render()}
function reviewPanel(d){
 let chips=['All labels','Positive','Negative','Neutral','Mixed'].map(l=>`<button aria-pressed="${l==tone}" onclick="setTone('${l}')">${l} · ${d.r.filter(r=>r[3]==l||l=='All labels').length}</button>`).join('');
 return card('Review explorer','Search customer comments and topics. Select a product to filter every page.',`<div class="chips">${chips}</div><input type="search" aria-label="Search feedback" id="reviewQ" value="${esc(reviewQ)}" placeholder="Search price, delivery, quality, support…" oninput="reviewQ=this.value;reviewRows()"><div id="matches"></div>`,'','wide')
}
function reviewRows(){
 let a=selected.r.filter(r=>(tone=='All labels'||r[3]==tone)&&[r[4],r[5],D.p[r[1]]].join(' ').toLowerCase().includes(reviewQ.toLowerCase().trim())).sort((a,b)=>b[6].localeCompare(a[6]));
 let counts=monthly.map(m=>a.filter(x=>x[0]==m.month).length),mx=Math.max(1,...counts);
 $('matches').innerHTML=a.length?`<div class="row"><p>${a.length} matching reviews · ${avg(a.map(r=>r[2])).toFixed(2)} stars</p><small>Monthly volume</small></div><div class="mini">${counts.map((n,i)=>`<i title="${monthName(monthly[i].month)} · ${n}" style="height:${1+n/mx*36}px"></i>`).join('')}</div>`+table(['Date','Product','Comment','Topic','Stars','Sentiment'],a.map(r=>[r[6],link(D.p[r[1]],'selectItem('+r[1]+')'),esc(r[5]),r[4],r[2]+' / 5','<span class="pill '+(r[3]=='Negative'?'down':r[3]=='Positive'?'':'soft')+'">'+r[3]+'</span>'])):'<p>No matches. Clear the search or choose another label.</p>'
}
function brief(){
 let d=selected,rank=Object.entries(D.p).filter(([id])=>!pid||pid==id).map(([id,n])=>({n,...periodData(id)})).filter(r=>r.outcomes).sort((a,b)=>b.drop-a.drop),prev=compare?sliceData(prior(start),prior(end),pid):null,topics=[...group(d.r.filter(r=>r[3]=='Negative'),r=>r[4])].sort((a,b)=>b[1].length-a[1].length);
 let txt='<!doctype html><html><script>if(/^Mac|^iPhone|^iPad/.test(navigator.platform))document.documentElement.classList.add("apple")<\/script><meta charset="utf-8"><title>ShopEasy executive report</title><style>'+document.querySelector('style').textContent+'main{max-width:940px}article{margin:16px 0}h2{margin-bottom:10px}</style><main><div class="tag">ShopEasy · Executive report</div><h1>'+ (D.p[pid]||'All products')+'</h1><p>'+start+' – '+end+'</p>';
 txt+=card('Decision summary','',story(d)+' '+leadChange(d)+'<p>'+priorities(d).map(x=>x.title+' · '+x.action+' Target '+fmt(targetValue(x.k),x.k)+' · '+x.impact+'.').join('</p><p>')+'</p>');
 txt+=card('Performance',prev?'Compared with '+prior(start)+' – '+prior(end):'',table(['Metric','Selection',...(prev?['Previous year']:[])],['views','clicks','ctr','outcomes','purchases','completion','buyers','repeat','reviews','rating','neg'].map(k=>[keys[k][0],fmt(d[k],k),...(prev?[fmt(prev[k],k)]:[])])));
 txt+=card('Checkout priorities','Ranked by drop-off volume',rank.length?table(['Product','Outcomes','Drop-offs','Completion'],rank.slice(0,5).map(x=>[x.n,x.outcomes,x.drop,pct(x.completion)]))+'<p>Check delivery charges and payment errors for '+rank[0].n+'. At the same volume, a '+goal+'% completion target implies '+Math.round(d.outcomes*goal/100)+' purchases across the selection. This is a scenario.</p>':'No checkout outcomes.');
 txt+=card('Customer feedback','',topics.length?'The most frequent negative topic was '+topics[0][0].toLowerCase()+' with '+topics[0][1].length+' reviews. Review the underlying comments before acting.':'No negative reviews in this selection.');
 txt+=card('How to interpret the results','','<p>CTR is clicks divided by views. Completion uses recorded checkout decisions. Journey actions cannot reconstruct individual sessions or link content clicks to purchases. Sentiment uses a dictionary of 22 phrases. Source: Ali Ahmad’s ShopEasy case study.</p>')+'</main>';
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/html'}));a.download='ShopEasy-Executive-'+start+'-'+end+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function tapMonth(el,m){
 if(innerWidth<=640&&el.dataset.pending!=='yes'){
 document.querySelectorAll('.hit').forEach(n=>delete n.dataset.pending);
 el.dataset.pending='yes';showTip(el);$('tip').textContent+=' · Tap again to open';
 }else zoomMonth(m)
}
