// Execute the actual rendering functions against a minimal in-memory output sink.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/../ShopEasy.html','utf8').split('<script>').slice(2).join('<script>').split('</script>')[0];
const elements=new Map();
function field(k){if(!elements.has(k)) elements.set(k,{value:'',innerHTML:'',setAttribute(){} });return elements.get(k)}
let saved;
const scope={location:{hash:""},Blob,URL:{createObjectURL(b){saved=b;return 'blob:test'}},setTimeout(){},document:{createElement(){return {click(){}}},addEventListener(){},getElementById:field,querySelector:field},window:{scrollTo(){}},assert};
vm.runInNewContext(script+`
let baseline=selectData('','');
assert.equal(baseline.purchases,198);
assert.equal(prior('2024-02-29'),'2023-02-28');
assert.equal(monthsBetween('2024-12-10','2025-01-05').length,2);
assert.equal(baseline.returning,54);
assert.equal(baseline.buyers,81);
assert.equal(fmt(baseline.completion,'completion'),'25.58%');
assert.equal(fmt(baseline.ctr,'ctr'),'19.57%');
assert.equal(fmt(baseline.rating,'rating'),'3.69');
assert.equal(D.checks.length,22);
assert.equal(D.raw-D.e.length,79);
assert.equal(D.study.signals.length,48);
assert.equal(D.study.signals.filter(x=>x.flag).length,6);
assert.ok(research().includes('12 lower'));
studyMetric='Checkout';assert.ok(research().includes('5 lower'));studyMetric='CTR';
assert.equal(D.exact,71);
assert.ok(leadChange(baseline).includes('133,102'));
assert.equal(comparison(baseline).now.clicks-comparison(baseline).old.clicks,-511370);
assert.equal(priorities(baseline)[0].k,'ctr');
assert.ok(planHTML(baseline).includes('34 more purchases'));
goal=31;assert.ok(planHTML(baseline).includes('42 more purchases'));goal=30;
assert.equal(Object.keys(regions).filter(k=>D.map[k]).length,10);
assert.equal(new Set(baseline.e.filter(x=>D.c[x[2]][0]=='Spain').map(x=>x[2])).size,18);
for(driver of ['Product','Format','Customer age','Customer country']) assert.ok(!contribution(baseline).match(/NaN|undefined/));
go(1);assert.equal($('impact').textContent,'+34 purchases');
for (let y of ['','2023','2024','2025']) for(let id of ['',...Object.keys(D.p)]){
 $('period').value=y;$('item').value=id;
 for(let i=0;i<7;i++){
 go(i);
 assert.ok(!$('view').innerHTML.match(/NaN|Infinity|undefined/),[y,id,i].join('/'));
 assert.equal(monthly.length,y?12:36);
 assert.equal(monthly.reduce((s,r)=>s+r.purchases,0),selectData(y,id).purchases);
 }
}
for(let [a,b] of [['2024-02-29','2024-02-29'],['2025-12-31','2025-12-31'],['2024-04-15','2025-02-08']]){
 custom=[a,b];$('period').value='custom';compare=true;
 for(let id of ['','7']){
 $('item').value=id;
 for(let i=0;i<7;i++){go(i);assert.ok(!$('view').innerHTML.match(/NaN|Infinity|undefined/));assert.ok($('view').innerHTML.includes(['Monthly trend','Journey activity','Campaign performance','Monthly buyer retention','Review explorer','Opportunity matrix','Recommended actions'][i]))}
 let expected=D.e.filter(x=>x[6]>=a&&x[6]<=b&&(!id||x[1]==id)).length;
 assert.equal(monthly.reduce((t,r)=>t+r.e.length,0),expected);
 }}
resetAll();selected=periodData('');brief();
`,scope);
(async()=>{const html=await saved.text();assert.ok(html.includes('Decision summary')&&html.includes('133,102')&&html.includes('25.58%')&&html.includes('198'));vm.runInNewContext('downloadCSV()',scope);const csv=await saved.text();assert.equal(csv.trim().split('\n').length,37);console.log('PASS · 42 additional date-range cases, leap-day handling, HTML and CSV content')})()

console.log('PASS · 588 page, period and product combinations plus baseline and scenario checks');
