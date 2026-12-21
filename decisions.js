// Comparisons, diagnostic views and targets. Only the product and date filters are global.
const planningKeys=['ctr','completion','rating'];
let targets={ctr:20,rating:4},driver='Format',segment='All active',market='',mapMeasure='Active customers',idleDays=180;
function defaults(){targets={ctr:20,rating:4};driver='Format';segment='All active';market='';mapMeasure='Active customers';idleDays=180}
const targetValue=k=>k==='completion'?goal:targets[k];
function targetGap(k,v){let gap=v-targetValue(k);return '<span class="pill '+(gap<0?'down':'')+'">'+(gap>0?'+':'')+gap.toFixed(2)+(k==='rating'?' stars':' pp')+'</span> vs target'}
const foldPanel=(t,b,open=false)=>`<details class="fold" ${open?'open':''}><summary>${t}</summary>${b}</details>`;
function comparison(d){
 if(!year)return {now:selectData('2025',pid),old:selectData('2024',pid),label:'2025 vs 2024'};
 return {now:d,old:start>='2024'?sliceData(prior(start),prior(end),pid):null,label:year==='custom'?start+' – '+end+(start>='2024'?' vs '+prior(start)+' – '+prior(end):''):year+(start>='2024'?' vs '+(+year-1):'')};
}
function changeText(n,b){return b==null||n==null?'No comparison':Math.abs(n-b)<.005?'unchanged':(n>b?'up ':'down ')+Math.abs(n-b).toFixed(2)+' pp'}
function story(d){
 const {now:n,old:b,label}=comparison(d);
 if(!b)return label+' · '+num(n.clicks)+' clicks and '+num(n.purchases)+' purchases. No earlier matching year is available.';
 let click=b.clicks?('Clicks '+(n.clicks===b.clicks?'held steady':(n.clicks>b.clicks?'rose ':'fell ')+Math.abs(100*(n.clicks/b.clicks-1)).toFixed(1)+'%')):'Clicks moved from 0 to '+num(n.clicks);
 let rates=n.ctr!=null&&b.ctr!=null?'CTR was '+pct(n.ctr)+' ('+changeText(n.ctr,b.ctr)+').':'One period had no recorded views.';
 return label+' · '+click+'. '+rates+' '+(n.completion!=null&&b.completion!=null?'Checkout completion was '+pct(n.completion)+' ('+changeText(n.completion,b.completion)+').':'Checkout comparison unavailable.')
}
function leadChange(d){
 const {now,old}=comparison(d);
 if(!old)return 'Compare with a later year to review changes by format.';
 const changes=['Blog','Newsletter','Social media','Video'].map(f=>[f,sum(now.m.filter(r=>r[2]===f),4)-sum(old.m.filter(r=>r[2]===f),4)]).sort((a,b)=>a[1]-b[1]);
 const [name,amount]=changes[0];
 if(amount>=0)return 'No format lost clicks in this comparison. Check whether additional traffic completed checkout.';
 return name+' had the largest click loss ('+num(-amount)+'). '+(changes.every(x=>x[1]<0)?'All four formats declined. Check tracking and distribution before reallocating spend.':'Check reach and creative performance for this format.');
}
function summaryPanel(d){return '<section class="briefing"><span class="badgeIcon">'+icon(11)+'</span><div><div class="tag">Executive summary</div><p>'+story(d)+' '+leadChange(d)+'</p></div><button onclick="go(6)">Explore decisions ↗</button></section>'}
function priorities(d){
 const {now:n,old:b}=comparison(d),results=[];
 const defs=[
 ['ctr',2,'Review content performance','Check tracking by format, then test two creatives with equal exposure.','Clicks per 100 views',d.views,'clicks'],
 ['completion',1,'Investigate checkout loss','Compare payment errors and delivery charges. Test disclosing fees earlier.','Purchases per 100 outcomes',d.outcomes,'purchases'],
 ['rating',4,'Review customer feedback','Inspect recurring complaints. Test clearer product descriptions and track changes in ratings.','Mean stars and review volume',d.reviews,'reviews']];
 for(let [k,page,title,action,measure,count,unit] of defs){
 if(d[k]==null)continue;
 let goalN=targetValue(k),deficit=goalN-d[k],diff=b&&b[k]!=null&&n[k]!=null?n[k]-b[k]:null;
 let change=diff==null?'':(k==='rating'?diff.toFixed(2)+' stars':changeText(n[k],b[k]));
 let flag=diff!=null&&diff<=-(k==='rating'?.25:2);
 let projected=Math.max(0,Math.round(goalN*count/100)-(k==='ctr'?d.clicks:d.purchases));
 results.push({k,page,title,action,measure,flag,change,score:Math.max(0,deficit)/(goalN||1)+(flag?.2:0),status:flag?'Decline':deficit>0?'Below target':'On target',impact:deficit<=0?'Target reached':k==='rating'?deficit.toFixed(2)+' stars below target':num(projected)+' more '+unit+' at target',count})
 }
 return results.sort((a,b)=>b.score-a.score)
}
function planHTML(d){
 let r=priorities(d);
 return r.map((x,i)=>`<div class="task"><div class="row"><span class="tag">Priority ${i+1}</span><span class="pill ${x.score?'down':''}">${x.status}</span></div><h3>${x.title}</h3><p>${x.action}</p><p><strong>${x.impact}</strong></p><small>Measure · ${x.measure}</small><br>${link('Inspect '+tabs[x.page].toLowerCase(),'go('+x.page+')')}</div>`).join('')||'<p>No measurable activity. Widen the dates or select all products.</p>'
}
function alerts(d){
 let {label,now:n,old:b}=comparison(d);
 let rows=priorities(d).filter(x=>x.change).map(x=>`<div class="row line"><span>${keys[x.k][0]}</span><span class="pill ${x.flag?'down':'soft'}">${x.change}</span></div>`).join('');
 let count=b?.clicks?100*(n.clicks/b.clicks-1):null;
 return card('Performance alerts',label,(count!=null?'<div class="row line">Clicks<span class="pill '+(count<=-20?'down':'soft')+'">'+(count>0?'+':'')+count.toFixed(1)+'%</span></div>':'')+(rows||'<p>No comparable rates.</p>')+'<p>Flags mark drops of 20% in clicks, 2 percentage points in rates or 0.25 stars. Small samples can exaggerate changes.</p>')
}
function plans(d){return card('Targets vs actual','Editable planning assumptions for the selected period. Change a target to update priorities.',planningKeys.map(k=>{
 let actual=d[k],t=targetValue(k),max=k==='rating'?5:100;
 return `<div class="target"><div class="row"><label for="t-${k}">${keys[k][0]} · ${fmt(actual,k)}</label><output id="out-${k}">${t}${max===5?' ★':'%'}</output></div><input class="slider" id="t-${k}" type="range" min="${max===5?1:0}" max="${max}" step="${max===5?.1:1}" value="${t}" oninput="setPlan('${k}',+this.value)"><small id="gap-${k}">${actual==null?'No observations':targetGap(k,actual)}</small></div>`
 }).join(''))}
function setPlan(k,v){
 if(k==='completion')goal=v;else targets[k]=v;
 $('out-'+k).textContent=v+(k==='rating'?' ★':'%');
 if(selected[k]!=null){$('gap-'+k).innerHTML=targetGap(k,selected[k]);const badge=document.querySelectorAll('.kpi')[planningKeys.indexOf(k)+1].querySelector(':scope > small');if(badge&&badge.textContent.includes('vs target'))badge.innerHTML=targetGap(k,selected[k])}
 $('actionsList').innerHTML=planHTML(selected)
}
function contribution(d){
 let {label,now:n,old:b}=comparison(d),isGeo=driver==='Customer country',isAge=driver==='Customer age',people=isGeo||isAge;
 function totals(x){
 let map=new Map;
 for(let row of people?x.p:x.m){
 let id=row[2],age=people?D.c[id][1]:0,k=isGeo?D.c[id][0]:isAge?(age<25?'18–24':age<35?'25–34':age<50?'35–49':'50+'):driver==='Format'?id:D.p[row[1]];
 map.set(k,(map.get(k)||0)+(people?1:row[4]))
 }return map}
 let curr=totals(n),prev=b?totals(b):new Map,rows=[...new Set([...curr.keys(),...prev.keys()])].map(k=>[k,curr.get(k)||0,prev.get(k)||0]).map(([k,v,p])=>[k,v,p,v-p]).sort((a,b)=>Math.abs(b[3])-Math.abs(a[3]));
 let mx=Math.max(...rows.map(x=>Math.abs(x[3])),1);
 let body=rows.map(([k,v,p,diff])=>`<div class="driver"><span>${k}</span><div class="trackD"><i style="width:${Math.abs(diff)*100/mx}%;background:${diff<0?'#de916f':'#6199ed'}"></i></div><span>${b?num(p)+' → ':''}${num(v)}</span><span>${diff>0&&b?'+':''}${num(diff)}</span></div>`).join('');
 let split='';
 let mainLoss=rows.filter(x=>x[3]<0).sort((a,b)=>a[3]-b[3])[0];
 let detail=b&&mainLoss?'<p><strong>'+mainLoss[0]+'</strong> had the largest decrease of '+num(-mainLoss[3])+(people?' purchase events.':' clicks.')+'</p>':'';
 if(!people&&b?.views&&n.views){
 let reach=Math.round((n.views-b.views)*b.ctr/100),rate=n.clicks-b.clicks-reach;
 split='<div class="focus">At the prior CTR, the change in view volume accounts for '+num(reach)+' clicks. The remaining '+num(rate)+' reflect the CTR change at current volume. This split describes the numbers and cannot establish cause.</div>'
 }
 return card('What changed?',label+' · '+(people?'Purchase events':'Clicks')+' by '+driver.toLowerCase(),detail+'<div class="driver"><small>Group</small><small>'+(b?'Size of change':'Volume')+'</small><small>'+(b?'Prior → now':'Now')+'</small><small>'+(b?'Change':'Total')+'</small></div><div class="scroll drivers">'+(body||'<p>No observations.</p>')+'</div>'+split+'<p>'+(people?'Customer breakdowns use purchases because campaign clicks have no customer ID.':'Select a customer group to examine purchase events instead of clicks.')+'</p>',dropdown('Breakdown',['Format','Product','Customer country','Customer age'].map(n=>[n,n]),driver,'driver=this.value'),'wide')
}
function quality(d){let missing=d.e.filter(x=>x[5]==null).length;
 return card('Data quality','Selected events · '+num(d.e.length),bars([['Duration recorded',d.e.length-missing,pct(ratio(d.e.length-missing,d.e.length))],['Missing duration',missing,num(missing)]])+
 '<p>Full dataset · '+num(D.raw)+' events → '+num(D.e.length)+' after removing '+D.exact+' exact copies and '+(D.raw-D.exact-D.e.length)+' case variants. Missing durations are excluded from averages.</p><details><summary>'+D.checks.length+' build checks passed</summary><ul>'+D.checks.map(x=>'<li>'+esc(x.slice(6))+'</li>').join('')+'</ul></details>')}
function decisions(d){
 return summaryPanel(d).replace('<button onclick="go(6)">Explore decisions ↗</button>','')+grid(plans(d),alerts(d),'equal')+card('Recommended actions','Ranked by relative shortfall plus a 0.20 priority boost for a flagged rate or rating decline. Impact holds volume fixed and is illustrative.','<div id="actionsList">'+planHTML(d)+'</div>','','wide')+contribution(d)+research()+grid(quality(d),note('How to validate a change','Check tracking first. Randomly assign comparable visitors to one change at a time. Set a primary measure and test duration in advance. Track checkout completion and review quality as safeguards. Small differences can reflect chance.',link('Review products','go(5)')),'equal')
}
const regions={GBR:'UK',FRA:'France',DEU:'Germany',ESP:'Spain',ITA:'Italy',CHE:'Switzerland',NLD:'Netherlands',BEL:'Belgium',SWE:'Sweden',AUT:'Austria'};
function setMarket(k){market=k;refreshCustomers()}
function refreshCustomers(){
 let active=[...new Set(selected.e.map(x=>x[2]))];
 $('marketBox').innerHTML=mapInside(selected,active);
 $('segmentBox').innerHTML=segmentInside(selected,active);
}
function markets(d,a){return card('Customer geography','Select a country on the map or in the list. The selection also filters the customer segments.','<div id="marketBox">'+mapInside(d,a)+'</div>',dropdown('Map measure',['Active customers','Buyers','Buyer share'].map(x=>[x,x]),mapMeasure,'mapMeasure=this.value'),'wide')}
function mapInside(d,a){
 let countries=Object.entries(regions).map(([code,n])=>{
 let ids=a.filter(id=>D.c[id][0]==n),buyers=ids.filter(id=>d.b.has(id)).length;
 return {code,n,count:ids.length,buyers,v:mapMeasure==='Buyers'?buyers:mapMeasure==='Buyer share'?ratio(buyers,ids.length):ids.length}
 }).sort((a,b)=>b.v-a.v);
 let mx=Math.max(1,...countries.map(c=>c.v)),display=c=>mapMeasure==='Buyer share'?pct(c.v):num(c.v);
 let shapes=Object.entries(D.map).map(([k,path])=>{
 let c=countries.find(c=>c.code===k);
 if(!c)return '<path d="'+path+'" fill="#97abc52b"/>';
 let label=c.n+' · '+display(c);
 return `<path d="${path}" fill="${market===c.n?'#1746aa':'rgba(47,122,231,'+(.13+.7*c.v/mx)+')'}" role="button" tabindex="0" aria-label="${label}" onclick="setMarket('${c.n}')" onkeydown="if(event.key==='Enter')setMarket('${c.n}')"><title>${label}</title></path>`
 }).join('');
 let sel=countries.find(c=>c.n===market);
 return `<div class="geo"><svg viewBox="0 -80 405 590" aria-label="European customer markets">${shapes}</svg><div><div class="row"><h3>${market||'All markets'}</h3>${link('All markets',"setMarket('')")}</div><p>${sel?sel.count:a.length} active · ${sel?sel.buyers:d.buyers} buyers · ${pct(sel?ratio(sel.buyers,sel.count):ratio(d.buyers,a.length))} buyer share</p><div class="countries">${countries.map(c=>`<button aria-pressed="${market===c.n}" onclick="setMarket('${c.n}')"><span>${c.n}</span><span>${display(c)}</span></button>`).join('')}</div><p>Darker blue indicates a higher value. Navy marks the selection. Boundaries by Natural Earth.</p></div></div>`
}
function segments(d,a){return card('Customer segments','One group per active customer. Inactive buyers are counted first.','<div id="segmentBox">'+segmentInside(d,a)+'</div>')}
function segmentInside(d,a){
 let rows=a.filter(i=>!market||D.c[i][0]===market).map(i=>{
 let events=d.b.get(i)||[],days=events.length?(Date.parse(end)-Math.max(...events.map(r=>Date.parse(r[6]))))/86400000:null;
 return [events.length===0?'No purchase':days>=idleDays?'Inactive buyers':events.length===1?'One purchase':events.length<3?'Two purchases':'Frequent buyers',events.length]
 });
 let groups=['All active','No purchase','Inactive buyers','One purchase','Two purchases','Frequent buyers'],chosen=rows.filter(r=>segment==='All active'||r[0]===segment);
 return '<p>'+ (market||'All markets')+' · Frequent buyers have 3+ purchases. Inactivity uses the last purchase in this period.</p>'+dropdown('Inactivity threshold',[60,90,180,365].map(x=>[x,x+' days or more']),idleDays,'idleDays=+this.value')+bars(groups.map(g=>[link(g,"segment='"+g+"';refreshCustomers()"),rows.filter(r=>g==='All active'||r[0]===g).length]))+'<div class="focus">'+segment+' · '+chosen.length+' customers · '+sum(chosen,1)+' purchases</div>'
}

let studyYear='2025',studyMetric='CTR';
function research(){
 const {pairs,signals}=D.study;
 const test=pairs.find(r=>r.year==studyYear&&r.metric==studyMetric);
 const months=signals.filter(s=>s.metric==studyMetric&&s.month.startsWith(studyYear));
 const flagCount=months.filter(s=>s.flag).length;
 const groups=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const scale=Math.max(1,...test.changes.map(Math.abs));
 const graph=test.changes.map((x,i)=>`<div class="pair"><div><i style="height:${Math.abs(x)*48/scale}%;${x<0?'top:50%;background:#ce7755':'bottom:50%;background:#4285ed'}"></i></div><small>${groups[i]}</small></div>`).join('');
 return `<section class="study wide" id="evidence"><div class="row"><h2>Statistical evidence</h2><div class="chips">${dropdown('Study year',[['2025','2025 vs 2024'],['2024','2024 vs 2023']],studyYear,'studyYear=this.value')}${dropdown('Study metric',[['CTR','Click-through rate'],['Checkout','Checkout completion']],studyMetric,'studyMetric=this.value')}</div></div><p>Storewide study · Uses full calendar years independently of the dashboard filters.</p>
 <div class="grid equal"><div><h3>Matched months</h3><div class="big">${test.down} lower · ${test.up} higher${test.ties?' · '+test.ties+' tied':''}</div>
 <p>Median change ${test.median.toFixed(2)} percentage points. Adjusted p = ${test.adjusted.toFixed(4)}.</p>
 <div class="pairs">${graph}</div><p>Each bar shows the change from the same month a year earlier. Blue is higher, orange is lower.</p>
 <div class="focus">${test.adjusted<.05?'The decline was consistent across months. Check tracking changes and separate the effect of lower reach from weaker click response.':'The test does not establish a consistent direction. Review individual months and checkout volumes before drawing conclusions.'}</div></div>
 <div><h3>Historical anomaly monitor</h3><p>${flagCount} of 12 months outside the screening threshold. Select a month to inspect the underlying activity.</p>
 ${table(['Month','Observed','Expected','Count'],months.filter(x=>x.flag).map(x=>[link(monthName(x.month),"inspectSignal('"+x.month+"')"),pct(x.actual),pct(x.expected),num(x.count)+' / '+num(x.total)]))}
 ${flagCount?'':'<p>No flagged months for this measure and year.</p>'}
 <details><summary>Methods and limitations</summary><p>Two-sided exact sign test on 12 paired monthly rates, excluding ties. Bonferroni adjustment covers four tests. Adjacent months may be correlated, so p-values are exploratory. These comparisons cannot establish causality.</p><p>Each screen uses only the preceding 12 months. CTR uses a Theil–Sen trend with a robust residual scale of 1.4826 × MAD, floored at 0.5 percentage points. Flag at three scales. Checkout uses a beta-binomial predictive distribution with a Beta(0.5, 0.5) prior and a two-sided tail threshold below 0.05. Repeated screens can produce false positives.</p></details></div></div></section>`
}
function inspectSignal(m){
 $('item').value='';compare=false;zoomMonth(m);
 go(studyMetric==='CTR'?2:1)
}
