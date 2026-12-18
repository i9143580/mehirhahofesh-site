(function(){"use strict";
/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('he-IL');
const nis=n=>(n<0?'-':'')+fmt(Math.abs(n))+' ₪';
const usd=n=>(n<0?'-':'')+'$'+fmt(Math.abs(n));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function pl(x,pts){ // piecewise linear, pts sorted by x
  if(x<=pts[0][0])return pts[0][1];
  for(let i=1;i<pts.length;i++){if(x<=pts[i][0]){const[a,b]=pts[i-1],[c,d]=pts[i];return b+(d-b)*(x-a)/(c-a);}}
  return pts[pts.length-1][1];
}
function erf(x){const s=Math.sign(x);x=Math.abs(x);const t=1/(1+0.3275911*x);const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return s*y;}
const Phi=z=>0.5*(1+erf(z/Math.SQRT2));
const col=s=>s>=80?'var(--good)':s>=55?'var(--mid)':s>=40?'#d0702b':'var(--bad)';
function v(id){const e=$(id);if(!e)return 0;const x=parseFloat(String(e.value).replace(/,/g,''));return isNaN(x)?0:x;}
function raw(id){const e=$(id);return e?e.value:'';}

/* ---------- TAB 1: form spec ---------- */
const SECTIONS=[
 {id:'gen',icon:'👤',title:'פרטים בסיסיים',sub:'כל הסכומים חודשיים ולכל משק הבית, אלא אם כתוב אחרת.',fields:[
  {id:'age',label:'קבוצת גיל',t:'s',o:[['22','18 עד 24'],['27','25 עד 29'],['32','30 עד 34'],['37','35 עד 39'],['42','40 עד 44'],['47','45 עד 49'],['52','50 עד 54'],['57','55 עד 59'],['62','60 עד 64'],['67','65 עד 69'],['72','70 ומעלה']]},
  {id:'emp',label:'מעמד תעסוקתי',t:'s',o:[['emp','שכיר'],['self','עצמאי'],['both','שכיר וגם עצמאי'],['unemp','מובטל או מחפש עבודה']]},
  {id:'earners',label:'כמה מפרנסים במשק הבית',t:'s',o:[['2','שניים או יותר'],['1','מפרנס אחד']]},
  {id:'deps',label:'יש מישהו שתלוי בהכנסה שלך? (ילדים, בן או בת זוג)',t:'s',o:[['yes','כן'],['no','לא']]},
  {id:'net',label:'הכנסה חודשית נטו',t:'n',u:'₪',d:'',p:'למשל 18,000',h:'מה שנכנס לחשבון היום, כולל קצבאות ודמי אבטלה.'},
  {id:'gross',label:'הכנסה חודשית ברוטו',t:'n',u:'₪',d:'',p:'למשל 24,000',h:'לעצמאי: ההכנסה החייבת במס. למובטל: השכר הרגיל ברוטו כשעבדת.'},
  {id:'exp',label:'סך ההוצאות החודשיות',t:'n',u:'₪',d:'',p:'למשל 15,500',h:'כל מה שיוצא, כולל משכנתא או שכר דירה והחזרי הלוואות.'},
  {id:'ess',label:'הוצאות חיוניות בלבד',t:'n',u:'₪',d:'',p:'למשל 11,000',h:'דיור, אוכל, חשבונות, תחבורה, ביטוחים, החזרים.'}
 ]},
 {id:'spend',icon:'💸',title:'הוצאות ותזרים',w:22,sub:'האם אתם חיים מתחת להכנסה ושולטים בה?',fields:[
  {id:'bills',label:'האם החשבונות משולמים בזמן?',t:'s',o:[['always','תמיד'],['mostly','כמעט תמיד'],['late','לפעמים מאחרים']]},
  {id:'od',label:'כמה פעמים החשבון במינוס?',t:'s',o:[['never','אף פעם'],['rare','לעיתים רחוקות'],['often','כמעט כל חודש'],['chronic','תמיד, מינוס קבוע']]},
  {id:'budget',label:'האם אתם עוקבים אחרי ההוצאות?',t:'s',o:[['detail','כן, תקציב מפורט'],['rough','בערך'],['no','לא']]}
 ]},
 {id:'save',icon:'🛟',title:'חיסכון ונזילות',w:18,sub:'מה קורה אם מחר מגיעה הוצאה לא צפויה, או שההכנסה נעצרת?',fields:[
  {id:'liquid',label:'חסכונות נזילים',t:'n',u:'₪',d:'',p:'למשל 40,000',h:'עו"ש בפלוס, פיקדונות, קרן כספית, מה שאפשר למשוך בתוך שבוע.'},
  {id:'sink',label:'יש חיסכון ייעודי להוצאות גדולות וצפויות? (רכב, חגים, תיקונים)',t:'s',o:[['yes','כן'],['part','חלקית'],['no','לא']]},
  {id:'auto',label:'יש העברה אוטומטית לחיסכון כל חודש?',t:'s',o:[['yes','כן'],['no','לא']]}
 ]},
 {id:'borrow',icon:'🏦',title:'חובות ואשראי',w:20,sub:'כמה מההכנסה הולך להחזרים, וכמה החוב עולה לכם.',fields:[
  {id:'cons',label:'החזרי הלוואות צרכניות בחודש',t:'n',u:'₪',d:'',p:'0 אם אין',h:'רכב, הלוואות בנק, תשלומים בכרטיס. בלי משכנתא.'},
  {id:'mort',label:'החזר משכנתא בחודש',t:'n',u:'₪',d:'',p:'0 אם אין',h:'אם אין משכנתא, משאירים ריק.'},
  {id:'hi',label:'יתרת חוב בריבית גבוהה',t:'n',u:'₪',d:'',p:'0 אם אין',h:'מינוס, אשראי מתגלגל, הלוואות בריבית מעל 8%.'},
  {id:'credit',label:'דירוג האשראי שלך (BDI או D&B)',t:'s',o:[['ex','מצוין'],['good','טוב'],['mid','בינוני'],['low','נמוך'],['unk','לא יודע']]}
 ]},
 {id:'protect',icon:'🛡️',title:'הגנה וביטוח',w:13,sub:'האם אירוע אחד יכול למוטט את משק הבית?',fields:[
  {id:'dis',label:'ביטוח אובדן כושר עבודה',t:'s',o:[['ok','יש, ובדקתי שהכיסוי מספיק'],['has','יש, אבל לא בדקתי'],['unk','לא יודע'],['none','אין']],h:'בדרך כלל כלול בקרן פנסיה מקיפה.'},
  {id:'life',label:'ביטוח חיים (ריסק)',t:'s',o:[['full','כיסוי של 5 שנות הכנסה ומעלה'],['part','כיסוי חלקי'],['pen','רק כיסוי השארים בפנסיה'],['none','אין']]},
  {id:'health',label:'ביטוחי בריאות',t:'s',o:[['checked','בדקתי כפילויות ויש לי מה שצריך'],['shaban','יש שב"ן, לא בדקתי'],['multi','כמה ביטוחים פרטיים, לא בדקתי כפילויות'],['basic','רק הסל הבסיסי']]},
  {id:'will',label:'צוואה ומוטבים',t:'s',o:[['both','צוואה ומוטבים מעודכנים'],['ben','מוטבים בלבד'],['none','אין']]}
 ]},
 {id:'retire',icon:'🧓',title:'פנסיה ופרישה',w:17,sub:'החיסכון שעובד בשבילכם עשרות שנים.',fields:[
  {id:'penRate',label:'שיעור ההפקדה הכולל לפנסיה',t:'n',u:'% מהשכר',d:18.5,h:'עובד, מעסיק ופיצויים. המינימום החוקי הוא 18.5%.',show:'emp'},
  {id:'seDep',label:'הפקדה חודשית לפנסיה (עצמאי)',t:'n',u:'₪',d:'',p:'למשל 1,500',h:'החובה ב-2026: 4.45% עד 6,884.5 ₪, ו-12.55% מעל זה עד 13,769 ₪.',show:'self'},
  {id:'unCov',label:'בזמן האבטלה: מה קורה עם הכיסוי הביטוחי בקרן הפנסיה?',t:'s',o:[['dep','ממשיך להפקיד'],['risk','עשיתי הסדר ריסק זמני'],['unk','לא יודע'],['none','לא עשיתי כלום']],h:'בלי הפקדות, הכיסוי למוות ולנכות עלול להיפסק אחרי כמה חודשים. הסדר ריסק זמני שומר עליו עד 24 חודשים.'},
  {id:'unBen',label:'דמי אבטלה מביטוח לאומי',t:'s',o:[['yes','מקבל'],['no','זכאי אבל לא הגשתי'],['na','לא זכאי או שהזכאות נגמרה']]},
  {id:'depFee',label:'דמי ניהול מההפקדה',t:'n',u:'%',d:'',p:'לא יודעים? השאירו ריק',h:'מופיע בדוח השנתי של הקרן.'},
  {id:'accFee',label:'דמי ניהול מהצבירה',t:'n',u:'% בשנה',d:'',p:'לא יודעים? השאירו ריק'},
  {id:'retSav',label:'סך החיסכון לטווח ארוך',t:'n',u:'₪',d:'',p:'למשל 250,000',h:'פנסיה, גמל, השתלמות ותיק השקעות, של כל משק הבית.'},
  {id:'hish',label:'קרן השתלמות',t:'s',o:[['max','מפקיד עד התקרה'],['part','מפקיד חלקית'],['old','יש קרן ישנה, לא מפקיד'],['none','אין']]}
 ]},
 {id:'invest',icon:'📈',title:'השקעות ותכנון',w:10,sub:'מה עושים עם הכסף שנשאר, ולאן הולכים.',fields:[
  {id:'invM',label:'השקעה שוטפת מעבר לפנסיה',t:'s',o:[['yes','כן, כל חודש בהוראת קבע'],['some','לפעמים'],['no','לא']]},
  {id:'invFee',label:'עלות שנתית כוללת של ההשקעות',t:'n',u:'%',d:'',p:'לא יודעים? השאירו ריק',h:'דמי ניהול של הקופה או הבית ההשקעות, ועוד דמי ניהול של הקרנות.'},
  {id:'div',label:'איך התיק מפוזר',t:'s',o:[['index','קרנות מחקות מדד רחבות'],['mix','מדדים ועוד מניות בודדות'],['narrow','כמה מניות בודדות או ענף אחד'],['cash','בעיקר מזומן ופיקדונות'],['na','אין השקעות']]},
  {id:'eq',label:'אחוז המניות בחיסכון לטווח ארוך',t:'n',u:'%',d:'',h:'כולל מסלול הפנסיה. אם לא יודעים, משאירים ריק.'},
  {id:'goals',label:'יעדים כלכליים',t:'s',o:[['written','כתובים, עם סכום ותאריך'],['general','יש כיוון כללי'],['none','אין']]}
 ]}
];

const escA=x=>String(x).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function shareBox(text,camp){
  const cn=document.querySelector('link[rel=canonical]');const base=(cn&&cn.href)||(location.origin+location.pathname);
  const link=m=>base+'?utm_source='+m+'&utm_medium=social&utm_campaign='+camp;
  const t=encodeURIComponent(text);
  return `<div class="fh-share" data-camp="${camp}"><b>שתפו ואתגרו חברים:</b>`+
   (navigator.share?`<button type="button" data-sh="native" data-t="${escA(text)}" data-u="${escA(link('native'))}">📤 שיתוף</button>`:'')+
   `<a href="https://wa.me/?text=${t}%20${encodeURIComponent(link('whatsapp'))}" target="_blank" rel="noopener" data-sh="whatsapp">וואטסאפ</a>`+
   `<a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link('facebook'))}" target="_blank" rel="noopener" data-sh="facebook">פייסבוק</a>`+
   `<a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link('linkedin'))}" target="_blank" rel="noopener" data-sh="linkedin">לינקדאין</a>`+
   `<button type="button" data-sh="copy" data-t="${escA(text)}" data-u="${escA(link('copy'))}">העתקת קישור</button></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sh]');if(!b)return;const m=b.dataset.sh;
  try{if(window.gtag)window.gtag('event','share',{method:m,content_type:(b.closest('[data-camp]')||{}).dataset?.camp||''});}catch(_){}
  if(m==='native'){e.preventDefault();navigator.share({text:b.dataset.t,url:b.dataset.u}).catch(()=>{});}
  else if(m==='copy'){e.preventDefault();const s=b.dataset.t+' '+b.dataset.u;
    (navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(()=>{b.textContent='✓ הועתק';setTimeout(()=>{b.textContent='העתקת קישור';},2000);}).catch(()=>{window.prompt('העתיקו את הטקסט:',s);});}
});
function buildForm(spec,host,blank){
  let h='';
  spec.forEach(s=>{
    h+=`<div class="fh-card"><h2>${s.icon} ${s.title}${s.w?`<span class="fh-w">משקל ${s.w}%</span>`:''}</h2><p class="fh-sub">${s.sub}</p><div class="fh-grid">`;
    s.fields.forEach(f=>{
      h+=`<div class="fh-f" id="wrap_${f.id}"><label for="${f.id}">${f.label}</label><div class="fh-in">`;
      if(f.t==='s'){h+=`<select id="${f.id}">${blank?'<option value="" disabled selected>בחרו…</option>':''}${f.o.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`;}
      else{h+=`<input id="${f.id}" type="number" inputmode="decimal" value="${f.d}" placeholder="${f.p||(f.d===''?'לא יודע':'')}">${f.u?`<span class="fh-u">${f.u}</span>`:''}`;}
      h+=`</div>${f.h?`<div class="fh-h">${f.h}</div>`:''}</div>`;
    });
    h+='</div></div>';
  });
  host.innerHTML=h;
}
const HAS1=!!$('form1'),HAS2=!!$('form2');
if(HAS1)buildForm(SECTIONS,$('form1'),true);

/* ---------- TAB 1: criteria ---------- */
function fidTarget(age){return pl(age,[[22,0.1],[25,0.35],[30,1],[40,3],[50,6],[60,8],[67,10],[90,10]]);}
function seObligation(inc){return 0.0445*Math.min(inc,6884.5)+0.1255*Math.max(0,Math.min(inc,13769)-6884.5);}
const SEL=(id,map)=>map[raw(id)];

function compute1(){
  const age=v('age'),emp=raw('emp'),earn=raw('earners'),deps=raw('deps')==='yes';
  const net=Math.max(v('net'),1),gross=Math.max(v('gross'),1),exp=v('exp'),ess=Math.max(v('ess'),1);
  const C=[]; // {sec,name,w,score|null,val,rule,tip}
  const add=(sec,name,w,score,val,rule,tip)=>C.push({sec,name,w,score:score==null?null:clamp(score,0,100),val,rule,tip});

  // SPEND
  const sr=(net-exp)/net*100;
  const unE=raw('emp')==='unemp', deficit=Math.max(0,exp-net), runway=deficit>0?v('liquid')/deficit:999;
  if(unE&&deficit>0){
    add('spend','כמה זמן החיסכון יחזיק בקצב הנוכחי',10,pl(runway,[[0,0],[3,40],[6,75],[12,100]]),runway.toFixed(1)+' חודשים',`גירעון של ${nis(deficit)} בחודש. 12 חודשים ומעלה = 100`,
      `לקצץ זמנית הוצאות לא חיוניות כדי להאריך את הזמן שהחיסכון מחזיק. כל 1,000 ₪ שנחסכים בחודש מוסיפים בערך ${(v('liquid')/Math.max(deficit-1000,1)-runway).toFixed(1)} חודשים.`);
  }else{
  add('spend','שיעור חיסכון חופשי מההכנסה נטו',10,pl(sr,[[-10,0],[0,25],[5,55],[10,75],[15,90],[20,100]]),sr.toFixed(1)+'%','20%+ = מלא. 10% = טוב (הפנסיה כבר נחסכת בנפרד)',
    sr<10?`להעלות את שיעור החיסכון ל-10%, כלומר לחסוך עוד בערך ${nis(Math.max(0,0.10*net-(net-exp)))} בחודש. כדאי להתחיל מבדיקת המנויים, הסלולר, הביטוחים והקניות הקטנות.`:'להמשיך כך, ולנתב את העודף לחיסכון אוטומטי.');
  }
  add('spend','תשלום חשבונות בזמן',4,SEL('bills',{always:100,mostly:60,late:15}),$('bills').selectedOptions[0].text,'תמיד = 100','להעביר את כל החשבונות להוראת קבע, ולהגדיר תזכורת יום אחרי המשכורת.');
  add('spend','מינוס בעו"ש',5,SEL('od',{never:100,rare:70,often:25,chronic:0}),$('od').selectedOptions[0].text,'אף פעם = 100. ריבית מינוס ממוצעת: כ-11.5%','לצאת מהמינוס: להמיר אותו להלוואה בריבית נמוכה עם תאריך סיום, ולהקטין את מסגרת האשראי בהדרגה.');
  add('spend','מעקב אחרי ההוצאות',3,SEL('budget',{detail:100,rough:65,no:20}),$('budget').selectedOptions[0].text,'תקציב מפורט = 100','חודש אחד של מעקב מלא (אפליקציה או גיליון) מגלה בדרך כלל 5 עד 10% הוצאות מיותרות.');

  // SAVE
  const months=v('liquid')/ess;
  const self=emp==='self'||emp==='both',un=emp==='unemp';
  const T=un?(earn==='1'?9:6):self?(earn==='1'?12:9):(earn==='1'?6:4);
  add('save','קרן חירום (בחודשי הוצאה חיונית)',12,pl(months/T,[[0,0],[0.17,20],[0.33,45],[0.66,75],[1,100]]),months.toFixed(1)+' חודשים',(un?'יעד במצב אבטלה: ':'יעד לפרופיל שלך: ')+T+' חודשים',
    months<T?`לבנות קרן חירום של ${T} חודשים, כלומר ${nis(T*ess)}. חסרים ${nis(Math.max(0,T*ess-v('liquid')))}. מקום טוב להחזיק אותה: קרן כספית או פיקדון נזיל.`:'קרן החירום מלאה. כסף נזיל מעבר לזה כדאי להשקיע.');
  add('save','חיסכון ייעודי להוצאות צפויות',3,SEL('sink',{yes:100,part:60,no:20}),$('sink').selectedOptions[0].text,'כן = 100','לפתוח "קופה" נפרדת לרכב, לחגים ולתיקונים, ולהפריש אליה כל חודש 1/12 מהעלות השנתית.');
  add('save','חיסכון אוטומטי',3,SEL('auto',{yes:100,no:40}),$('auto').selectedOptions[0].text,'הוראת קבע = 100','להגדיר הוראת קבע לחיסכון יום אחרי המשכורת. מה שלא רואים, לא מוציאים.');

  // BORROW
  const cr=v('cons')/net*100;
  add('borrow','החזרי הלוואות צרכניות מההכנסה נטו',7,pl(cr,[[0,100],[5,90],[10,75],[15,55],[20,35],[30,10],[40,0]]),cr.toFixed(1)+'%','עד 10% טוב, 20%+ זה כבר כבד (CFPB)','לפרוע קודם את ההלוואה עם הריבית הגבוהה ביותר, ולא לקחת הלוואה חדשה לצריכה.');
  const mr=v('mort')/net*100;
  add('borrow','החזר משכנתא מההכנסה נטו',6,v('mort')>0?pl(mr,[[0,100],[25,100],[30,92],[35,80],[40,60],[45,35],[50,15],[60,0]]):null,v('mort')>0?mr.toFixed(1)+'%':'אין משכנתא','עד 30% נוח. מעל 40% הבנק מחזיק הון נוסף, 50% זו התקרה (בנק ישראל)','לבדוק מחזור משכנתא, או פריסה מחדש של המסלולים הצמודים והפריים.');
  const hiM=v('hi')/net;
  add('borrow','חוב בריבית גבוהה (בחודשי הכנסה)',4,pl(hiM,[[0,100],[0.5,70],[1,45],[3,20],[5,0]]),hiM.toFixed(2)+' חודשים','0 = 100','לחסל את החוב היקר לפני כל השקעה. כל שקל שמחזירים בו "מרוויח" 10 עד 18% בשנה, בלי סיכון.');
  add('borrow','דירוג אשראי',3,SEL('credit',{ex:100,good:75,mid:45,low:10,unk:40}),$('credit').selectedOptions[0].text,'מצוין = 100','לבדוק את הדוח חינם בלשכת אשראי (BDI או דן אנד ברדסטריט). אם יש בו טעות, אפשר לבקש תיקון.');

  // PROTECT
  add('protect','ביטוח אובדן כושר עבודה',4,SEL('dis',{ok:100,has:70,unk:25,none:0}),$('dis').selectedOptions[0].text,'כיסוי שנבדק = 100. משלם עד 75% מהשכר','לבדוק בדוח הפנסיה מה שיעור הכיסוי ומה הגדרת "אובדן כושר" (עיסוקית או כללית).');
  add('protect','ביטוח חיים (ריסק)',4,deps?SEL('life',{full:100,part:60,pen:45,none:0}):null,deps?$('life').selectedOptions[0].text:'אין תלויים, לא רלוונטי','יש תלויים: כיסוי של 5 שנות הכנסה ומעלה = 100','להשוות מחירי ריסק טהור. כיסוי של 5 עד 10 שנות הכנסה עולה בדרך כלל עשרות שקלים בחודש בגיל צעיר.');
  add('protect','ביטוחי בריאות וכפילויות',2,SEL('health',{checked:100,shaban:70,multi:50,basic:55}),$('health').selectedOptions[0].text,'נבדק ואין כפילויות = 100','לעשות בדיקה בהר הביטוח ולבטל כפילויות. זה חוסך בדרך כלל מאות שקלים בחודש.');
  add('protect','צוואה ומוטבים',3,SEL('will',deps?{both:100,ben:70,none:20}:{both:100,ben:80,none:50}),$('will').selectedOptions[0].text,'צוואה ומוטבים מעודכנים = 100','לעדכן מוטבים בכל קופה (בדיקה של 10 דקות באזור האישי), ולשקול צוואה הדדית.');

  // RETIRE
  if(un){
    add('retire','שמירה על הכיסוי הפנסיוני בזמן אבטלה',5,SEL('unCov',{dep:100,risk:85,unk:30,none:0}),$('unCov').selectedOptions[0].text,'הפקדה או הסדר ריסק זמני = 85 עד 100','להתקשר לקרן הפנסיה ולבקש הסדר ריסק זמני. זה עולה מעט, ושומר על ביטוח למוות ולנכות עד 24 חודשים.');
    add('spend','מיצוי דמי אבטלה',4,raw('unBen')==='na'?null:SEL('unBen',{yes:100,no:0}),$('unBen').selectedOptions[0].text,'מי שזכאי ומקבל = 100','להגיש תביעה לדמי אבטלה באתר ביטוח לאומי ולהירשם בשירות התעסוקה. זה כסף שמגיע לך, וכל חודש בלי תביעה הוא כסף שהולך לאיבוד.');
  }else if(emp==='self'){
    const ob=seObligation(gross), pct=v('seDep')/gross*100, obp=ob/gross*100;
    add('retire','הפקדה לפנסיה (עצמאי)',5,pl(pct,[[0,0],[Math.max(obp,0.1),60],[16.5,100]]),pct.toFixed(1)+'% מההכנסה',`חובה: ${nis(ob)} בחודש (${obp.toFixed(1)}%). הטבת מס מלאה ב-16.5%`,
      pct<16.5?`להגדיל את ההפקדה ל-16.5% מההכנסה (${nis(0.165*gross)} בחודש). רוב ההפרש חוזר אליכם כניכוי וזיכוי במס.`:'ההפקדה מלאה.');
  }else{
    const r=v('penRate');
    add('retire','שיעור ההפקדה לפנסיה',5,pl(r,[[0,0],[12.5,40],[15,60],[18.5,90],[21,100]]),r+'%','18.5% זה המינימום, 20.5%+ מעולה','לבדוק בתלוש שההפקדה מחושבת על כל השכר הקבוע, ולבקש מהמעסיק הפקדה מוגדלת או הגדלת פיצויים ל-8.33%.');
  }
  const dF=v('depFee'),aF=v('accFee'),dU=raw('depFee')==='',aU=raw('accFee')==='';
  const fs=((dU?40:pl(dF,[[0,100],[1,100],[1.5,80],[2.5,50],[4,20],[6,0]]))+(aU?40:pl(aF,[[0,100],[0.15,100],[0.22,85],[0.3,65],[0.4,40],[0.5,15]])))/2;
  add('retire','דמי ניהול בפנסיה',4,fs,`${dU?'לא ידוע':dF+'%'} / ${aU?'לא ידוע':aF+'%'}`,'ממוצע שוק: כ-1.54% / 0.144%. ברירת מחדל: 1% / 0.22%',
    'להתקשר לקרן ולבקש הורדה. אם לא מסכימים, לעבור לקרן ברירת מחדל. ירידה של 0.1% מהצבירה שווה עשרות אלפי שקלים עד הפרישה.');
  const tgt=fidTarget(age),mult=v('retSav')/(gross*12);
  add('retire','חיסכון לטווח ארוך ביחס לשכר וגיל',5,pl(mult/tgt,[[0,0],[0.25,30],[0.5,55],[0.75,80],[1,100]]),`פי ${mult.toFixed(1)} מהשכר השנתי`,`יעד לגילך (${$('age').selectedOptions[0].text}): פי ${tgt.toFixed(1)} (Fidelity)`,
    mult<tgt?`כדי להגיע ליעד לגילך (${nis(tgt*gross*12)}) חסרים ${nis(Math.max(0,tgt*gross*12-v('retSav')))}. אם חסר הרבה, אפשר להוסיף הפקדות לגמל להשקעה או לתיק מסחר עצמאי.`:'החיסכון בקצב שמתאים לגיל.');
  add('retire','קרן השתלמות',3,un?null:SEL('hish',{max:100,part:65,old:30,none:emp==='emp'?0:10}),$('hish').selectedOptions[0].text,'הפקדה עד התקרה = 100','זה אפיק החיסכון הפטור ממס הכי טוב בישראל. לשכיר: לבקש מהמעסיק 7.5% ו-2.5%. לעצמאי: עד 20,566 ₪ בשנה.');

  // INVEST
  const noInv=raw('div')==='na';
  add('invest','השקעה שוטפת מעבר לפנסיה',3,SEL('invM',{yes:100,some:55,no:10}),$('invM').selectedOptions[0].text,'הוראת קבע חודשית = 100','להגדיר הוראת קבע חודשית לקופת גמל להשקעה או לקרן מחקה מדד, אפילו 500 ₪ זה התחלה.');
  add('invest','עלות ההשקעות',2,noInv?null:(raw('invFee')===''?40:pl(v('invFee'),[[0,100],[0.2,100],[0.5,80],[1,50],[1.5,25],[2,5]])),noInv?'אין השקעות':(raw('invFee')===''?'לא ידוע':v('invFee')+'% בשנה'),'עד 0.2% = 100. מעל 1% זה יקר','לעבור לקרנות מחקות זולות או לקופה עם דמי ניהול נמוכים. 1% בשנה על 30 שנה אוכל כרבע מהתיק.');
  add('invest','פיזור',2,noInv?null:SEL('div',{index:100,mix:75,narrow:35,cash:30}),noInv?'אין השקעות':$('div').selectedOptions[0].text,'מדדים רחבים = 100','לרכז את רוב התיק במדדים רחבים (עולמי או S&P 500), ולהשאיר למניות בודדות עד 10%.');
  const eqRaw=raw('eq'),eqT=clamp(110-age,30,90);
  add('invest','חשיפה למניות ביחס לגיל',1.5,eqRaw===''?40:pl(Math.abs(v('eq')-eqT),[[0,100],[10,100],[20,70],[30,40],[45,10]]),eqRaw===''?'לא ידוע':v('eq')+'%',`יעד לגילך בערך ${eqT}% (110 פחות הגיל)`,`לבדוק את מסלול ההשקעה בפנסיה. בגילך מקובל בערך ${eqT}% מניות. מסלול "לפי גיל" עושה את זה אוטומטית.`);
  add('invest','יעדים ותכנון',1.5,SEL('goals',{written:100,general:60,none:15}),$('goals').selectedOptions[0].text,'יעדים כתובים = 100','לכתוב 3 יעדים עם סכום ותאריך (למשל קרן חירום, דירה, חופש כלכלי) ולחשב כמה צריך לחסוך בחודש לכל אחד.');

  // aggregate
  let sw=0,ss=0;const secAgg={};
  C.forEach(c=>{if(c.score==null)return;sw+=c.w;ss+=c.w*c.score;(secAgg[c.sec]=secAgg[c.sec]||{w:0,s:0});secAgg[c.sec].w+=c.w;secAgg[c.sec].s+=c.w*c.score;});
  const s100=ss/sw;let s10=1+9*s100/100;
  // caps
  const caps=[];
  if(sr<0&&!(unE&&runway>=6))caps.push([5.5,'ההוצאות גבוהות מההכנסה. אין התנהלות "נכונה" כשהחוב גדל כל חודש.']);
  if(raw('od')==='chronic')caps.push([6,'מינוס קבוע בעו"ש. זה החוב היקר ביותר במערכת הבנקאית.']);
  if(raw('bills')==='late')caps.push([6,'איחורים בתשלום חשבונות פוגעים בדירוג האשראי.']);
  if(months<0.5)caps.push([6.5,'אין כמעט כרית ביטחון. הוצאה אחת לא צפויה תוביל לחוב.']);
  if(cr+mr>50)caps.push([5,'החזרי החובות יחד עוברים 50% מההכנסה נטו.']);
  const cap=caps.length?Math.min(...caps.map(c=>c[0])):10;
  const capped=s10>cap;if(capped)s10=cap;
  return {C,s100,s10,secAgg,caps,capped,cap,sr,months,cr,mr,mult,tgt,age,net,emp};
}

const SECNAMES={spend:'הוצאות ותזרים',save:'חיסכון ונזילות',borrow:'חובות ואשראי',protect:'הגנה וביטוח',retire:'פנסיה ופרישה',invest:'השקעות ותכנון'};
function tierOf(s10){const s=(s10-1)/9*100;return s>=80?['בריא כלכלית','var(--good)','ההתנהלות שלכם תקינה בכמעט כל המדדים. לפי סקר Pulse 2025, רק כשליש ממשקי הבית בארה"ב מגיעים לרמה הזו.']:s>=40?['מתמודד','var(--mid)','חלק מהתחומים בסדר וחלק דורשים טיפול. כך נמצאים רוב משקי הבית. הרשימה למטה אומרת מה הכי משתלם לתקן קודם.']:['פגיע','var(--bad)','יש כמה נורות אדומות. החדשות הטובות: הצעדים הראשונים (מינוס, קרן חירום, תקציב) משפרים את הציון הכי מהר.'];}

function gaugeSVG(s10){
  if(s10==null)return `<svg viewBox="0 0 200 120" width="200" height="120" role="img" aria-label="הציון עוד לא מוכן"><path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#efe3cf" stroke-width="16" stroke-linecap="round"/><text x="100" y="88" text-anchor="middle" font-size="34" font-weight="800" fill="#b9ab98">?</text><text x="100" y="110" text-anchor="middle" font-size="12" fill="#6f645b">מתוך 10</text></svg>`;
  const a=(s10-1)/9, R=80, cx=100, cy=95;
  const ang=Math.PI*(1-a), x=cx+R*Math.cos(ang), y=cy-R*Math.sin(ang);
  const t=tierOf(s10);
  return `<svg viewBox="0 0 200 120" width="200" height="120" role="img" aria-label="ציון ${s10.toFixed(1)} מתוך 10">
  <defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#b23a2b"/><stop offset=".45" stop-color="#c98a1b"/><stop offset=".7" stop-color="#e0a43a"/><stop offset="1" stop-color="#2f7d4f"/></linearGradient></defs>
  <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="#efe3cf" stroke-width="16" stroke-linecap="round"/>
  <path d="M20 95 A80 80 0 0 1 180 95" fill="none" stroke="url(#gg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(Math.PI*R*a).toFixed(1)} 999"/>
  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#fff" stroke="${t[1].includes('var')?'#2b2420':t[1]}" stroke-width="3"/>
  <text x="100" y="88" text-anchor="middle" font-size="34" font-weight="800" fill="#2b2420">${s10.toFixed(1)}</text>
  <text x="100" y="110" text-anchor="middle" font-size="12" fill="#6f645b">מתוך 10</text></svg>`;
}

function render1(){
  // show/hide
  const emp=raw('emp');
  $('wrap_penRate').classList.toggle('hide',emp==='self'||emp==='unemp');
  $('wrap_seDep').classList.toggle('hide',emp!=='self');
  $('wrap_unCov').classList.toggle('hide',emp!=='unemp');
  $('wrap_unBen').classList.toggle('hide',emp!=='unemp');
  $('wrap_hish').classList.toggle('hide',emp==='unemp');
  $('wrap_life').classList.toggle('hide',raw('deps')!=='yes');
  const noInv=raw('div')==='na';
  $('wrap_invFee').classList.toggle('hide',noInv);

  const REQ=['net','gross','exp','ess','liquid','retSav','seDep'];
  const qs=[...document.querySelectorAll('#form1 .fh-f')].filter(w=>!w.classList.contains('hide')).map(w=>w.querySelector('select,input')).filter(el=>el&&(el.tagName==='SELECT'||REQ.includes(el.id)));
  const miss=qs.filter(el=>el.value==='');
  document.querySelectorAll('.fh-after').forEach(e=>e.classList.toggle('hide',miss.length>0));
  if(miss.length){
    const done=qs.length-miss.length,pct=Math.round(done/qs.length*100);
    $('liveLbl').textContent='הציון יופיע אחרי שתענו על כל השאלות';
    $('liveScore').textContent=`נשארו ${miss.length}`;$('liveTier').textContent='';
    $('gauge').innerHTML=gaugeSVG(null);
    $('tierBox').innerHTML=`<b>עניתם על ${done} מתוך ${qs.length} שאלות</b><div class="fh-bar" style="margin:8px 0"><i style="width:${pct}%;background:var(--rust)"></i></div>`;
    $('tierText').textContent='אפשר גם ללחוץ על אחת הדוגמאות למעלה כדי לראות איך התוצאה נראית. השאלות שעוד חסרות:';
    $('capBox').innerHTML='<div class="fh-miss">'+miss.slice(0,6).map(el=>`<button type="button" data-go="${el.id}">${$('wrap_'+el.id).querySelector('label').textContent}</button>`).join('')+(miss.length>6?`<span class="fh-note" style="align-self:center">ועוד ${miss.length-6}</span>`:'')+'</div>';
    $('secBars').innerHTML='';$('shareScore').innerHTML='';
    return;
  }
  $('liveLbl').textContent='הציון שלך:';
  const R=compute1(),t=tierOf(R.s10);
  $('liveScore').textContent=R.s10.toFixed(1)+' מתוך 10';$('liveTier').textContent=t[0];
  $('gauge').innerHTML=gaugeSVG(R.s10);
  $('tierBox').innerHTML=`<span class="tier" style="background:${t[1]}">${t[0]}</span> <span class="fh-note">ציון מקורי לפני תקרות: ${(1+9*R.s100/100).toFixed(1)}</span>`;
  $('tierText').innerHTML=t[2]+'<br><span style="font-size:.8rem">הסולם: בריא 8.2 ומעלה · מתמודד 4.6 עד 8.1 · פגיע עד 4.5</span>';
  $('capBox').innerHTML=R.caps.length?R.caps.map(c=>`<div class="flag">🚩 <b>נורה אדומה (תקרה ${c[0]}):</b> ${c[1]}</div>`).join('')+(R.capped?'':'<div class="fh-note">הציון שלכם כבר נמוך מהתקרה, אז היא לא שינתה אותו. ועדיין, כדאי לטפל בנורות האלה קודם.</div>'):'<div class="fh-note">✅ אין נורות אדומות, אף תקרה לא הופעלה.</div>';
  $('shareScore').innerHTML=shareBox(`קיבלתי ${R.s10.toFixed(1)} מתוך 10 בבדיקת ההתנהלות הכלכלית של מחיר החופש (24 מדדים). כמה אתם מקבלים?`,'score');
  // sections
  $('secBars').innerHTML=Object.keys(SECNAMES).map(k=>{const a=R.secAgg[k];if(!a)return'';const s=a.s/a.w;return`<div class="fh-row"><span>${SECNAMES[k]}</span><div class="fh-bar"><i style="width:${s}%;background:${col(s)}"></i></div><b>${Math.round(s)}</b></div>`}).join('');
  // recs
  const tot=R.C.filter(c=>c.score!=null).reduce((a,c)=>a+c.w,0);
  const recs=R.C.filter(c=>c.score!=null&&c.score<90).map(c=>({...c,gain:(100-c.score)*c.w/tot*0.09})).sort((a,b)=>b.gain-a.gain).slice(0,7);
  $('recs').innerHTML=recs.length?recs.map(r=>`<li><b>${r.name}</b> <span class="gain">עד +${r.gain.toFixed(2)}</span><br><span class="fh-note">${r.tip}</span></li>`).join(''):'<li>כל המדדים מעל 90. מה שנשאר זה לשמור על המצב.</li>';
  if(R.capped)$('recs').insertAdjacentHTML('afterbegin',`<li><b>להסיר קודם את הנורה האדומה</b> <span class="gain">משחרר תקרה של ${R.cap}</span><br><span class="fh-note">כל עוד התקרה פעילה, שיפור במדדים אחרים לא יעלה את הציון מעל ${R.cap}.</span></li>`);
  // compare
  const cmp=[];
  cmp.push(R.sr>=0?`✅ <b>תזרים חיובי (${R.sr.toFixed(0)}%).</b> לפי הלמ"ס, ב-2022 כמחצית ממשקי הבית בישראל הוציאו יותר משהכניסו, אז אתם בחצי הטוב.`:`🔴 <b>תזרים שלילי.</b> אתם בחברה גדולה: ב-2022 כמחצית ממשקי הבית בישראל היו בתזרים שלילי (למ"ס). אבל זה מצב שאי אפשר להחזיק לאורך זמן.`);
  cmp.push(raw('od')==='chronic'?'🔴 <b>מינוס קבוע:</b> לפי בנק ישראל, רק כ-6.4% מהחשבונות עם מסגרת נמצאים במינוס קבוע של 5,000 ₪ ומעלה. כאן אתם בקבוצה הקטנה והפגיעה.':'✅ <b>בלי מינוס קבוע.</b> כמו רוב בעלי החשבונות: כ-6.4% בלבד נמצאים במינוס קבוע של 5,000 ₪ ומעלה (בנק ישראל).');
  cmp.push(R.months>=3?`✅ <b>${R.months.toFixed(1)} חודשי ביטחון.</b> בסקר הבסיס של FinHealth, כ-45% מהאמריקאים לא החזיקו חיסכון ל-3 חודשי מחיה.`:`🟠 <b>${R.months.toFixed(1)} חודשי ביטחון.</b> אתם בקבוצה הגדולה: כ-45% מהאמריקאים לא החזיקו 3 חודשי מחיה בצד (סקר הבסיס של FinHealth).`);
  const s=(R.s10-1)/9*100;
  cmp.push(`📊 <b>לפי סולם FinHealth</b> (2025, ארה"ב): כ-31% "בריאים", כ-15% "פגיעים" והשאר "מתמודדים". הציון שלכם (${Math.round(s)} מתוך 100) שם אתכם בקבוצת <b>${t[0]}</b>.`);
  cmp.push(R.mult>=R.tgt?`✅ <b>חיסכון לטווח ארוך:</b> פי ${R.mult.toFixed(1)} מהשכר, מעל היעד של Fidelity לגילכם.`:`🟠 <b>חיסכון לטווח ארוך:</b> פי ${R.mult.toFixed(1)} מהשכר, מול יעד של פי ${R.tgt.toFixed(1)} לגילכם. ההשוואה המלאה לבני גילכם נמצאת בלשונית ②.`);
  $('cmp').innerHTML=cmp.map(x=>`<li>${x}</li>`).join('');
  // table
  let h='<tr><th>מדד</th><th>הערך שלך</th><th>ציון</th><th>משקל</th><th>הסף</th></tr>',last='';
  R.C.forEach(c=>{if(c.sec!==last){h+=`<tr><td colspan="5" style="background:var(--soft);font-weight:800">${SECNAMES[c.sec]}</td></tr>`;last=c.sec;}
    h+=`<tr><td>${c.name}</td><td>${c.val}</td><td>${c.score==null?'<span class="fh-note">לא רלוונטי</span>':`<span class="pill" style="background:${col(c.score)}">${Math.round(c.score)}</span>`}</td><td>${c.w}%</td><td class="fh-note">${c.rule}</td></tr>`;});
  $('critTable').innerHTML=h;
  $('weightsList').innerHTML=R.C.map(c=>`<li>${SECNAMES[c.sec]} · ${c.name}: ${c.w}%</li>`).join('');
}

/* presets tab1 */
const P1={
 young:{age:'27',emp:'emp',earners:'1',deps:'no',net:11500,gross:14500,exp:9800,ess:7200,bills:'always',od:'rare',budget:'rough',liquid:18000,sink:'part',auto:'yes',cons:600,mort:0,hi:0,credit:'good',dis:'has',life:'none',health:'shaban',will:'ben',penRate:18.5,depFee:1,accFee:0.22,retSav:95000,hish:'part',invM:'some',invFee:0.6,div:'index',eq:80,goals:'general'},
 family:{age:'37',emp:'emp',earners:'2',deps:'yes',net:26000,gross:34000,exp:23500,ess:18500,bills:'always',od:'rare',budget:'rough',liquid:55000,sink:'part',auto:'yes',cons:1400,mort:7200,hi:0,credit:'good',dis:'has',life:'pen',health:'multi',will:'ben',penRate:18.5,depFee:1.6,accFee:0.18,retSav:620000,hish:'max',invM:'some',invFee:0.9,div:'mix',eq:60,goals:'general'},
 self:{age:'47',emp:'self',earners:'2',deps:'yes',net:21000,gross:26000,exp:17000,ess:13500,bills:'always',od:'never',budget:'detail',liquid:160000,sink:'yes',auto:'yes',cons:0,mort:5200,hi:0,credit:'ex',dis:'ok',life:'full',health:'checked',will:'both',seDep:4300,depFee:1,accFee:0.15,retSav:1500000,hish:'max',invM:'yes',invFee:0.25,div:'index',eq:65,goals:'written'},
 unemp:{age:'42',emp:'unemp',earners:'2',deps:'yes',net:14500,gross:22000,exp:15800,ess:13000,bills:'always',od:'rare',budget:'detail',liquid:60000,sink:'part',auto:'no',cons:900,mort:4800,hi:0,credit:'good',dis:'unk',life:'pen',health:'shaban',will:'ben',unCov:'unk',unBen:'yes',depFee:1.2,accFee:0.2,retSav:540000,hish:'old',invM:'no',invFee:0.5,div:'index',eq:'',goals:'general'},
 trouble:{age:'32',emp:'emp',earners:'1',deps:'yes',net:13000,gross:16500,exp:14200,ess:12000,bills:'late',od:'chronic',budget:'no',liquid:2000,sink:'no',auto:'no',cons:2600,mort:0,hi:14000,credit:'unk',dis:'unk',life:'none',health:'basic',will:'none',penRate:18.5,depFee:3,accFee:0.4,retSav:60000,hish:'none',invM:'no',invFee:0,div:'na',eq:'',goals:'none'}
};
function applyPreset(p){Object.entries(p).forEach(([k,val])=>{const e=$(k);if(e)e.value=val;});}
if(HAS1){$('capBox').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const el=$(b.dataset.go);el.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>el.focus({preventScroll:true}),350);});
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{applyPreset(P1[b.dataset.p]);render1();});
$('form1').addEventListener('input',render1);$('form1').addEventListener('change',render1);}

/* ---------- TAB 2: data ---------- */
// UBS Global Wealth Report 2026 (end-2025), USD per adult: [name, mean, median]
const UBS=[
 ['שווייץ',910382,145555],['לוקסמבורג',654732,394005],['הונג קונג',648267,187968],['אוסטרליה',616306,210783],['סינגפור',527217,96434],
 ['דנמרק',523344,203771],['ניו זילנד',449852,206617],['נורווגיה',425391,140003],['הולנד',415287,127407],['בלגיה',407920,277166],
 ['שוודיה',406406,84039],['קנדה',399886,147811],['גרמניה',346613,53485],['צרפת',341359,121898],['טייוואן',332533,113137],
 ['אירלנד',314167,98413],['ישראל',312108,83843],['דרום קוריאה',311260,101739],['ספרד',306412,111575],['בריטניה',292808,125335],
 ['אוסטריה',279989,71378],['איטליה',279439,131001],['יפן',211846,135745],['פינלנד',209135,89695],['פורטוגל',195761,76978],
 ['קטאר',188505,95499],['מלטה',163655,114033],['יוון',143343,59162],['ארה"ב',696277,68998]
];
// SCF 2025 household net worth percentiles (2025 USD): age band -> [p25,p50,p75,p90]
const SCF=[[35,[3100,32820,145090,351200]],[45,[18000,156000,467520,1233620]],[55,[54730,254670,941970,2557390]],[65,[71790,411340,1416200,3457640]],[75,[118105,431900,1312100,3656000]],[200,[144060,504600,1417000,4188260]]];
const SCF_LBL=['מתחת ל-35','35 עד 44','45 עד 54','55 עד 64','65 עד 74','75 ומעלה'];
// Life-cycle multiplier (median at age / median of all adults), SCF-shaped, dampened & normalised (see method)
const LIFE=[[18,0.06],[20,0.1],[25,0.28],[30,0.55],[35,0.85],[40,1.05],[45,1.25],[50,1.45],[55,1.65],[60,1.85],[65,1.95],[70,1.95],[75,2.0],[85,2.1],[100,2.1]];
const VAR_LIFE=0.43; // variance of ln(multiplier) across Israeli adult age mix
const Z={25:-0.6745,50:0,75:0.6745,90:1.2816};
function countryModel(c,age){ // returns {m, s}
  const sT=0.85*Math.sqrt(2*Math.log(c[1]/c[2]));
  const s=Math.sqrt(Math.max(sT*sT-VAR_LIFE,0.5));
  return {m:c[2]*pl(age,LIFE),s};
}
function pctModel(wUSD,M){ if(wUSD<=500)return Math.max(0.5,100*Phi((Math.log(500)-Math.log(M.m))/M.s)*(wUSD<=0?0.5:1)); return 100*Phi((Math.log(wUSD)-Math.log(M.m))/M.s);}
const atPct=(M,p)=>Math.exp(Math.log(M.m)+M.s*Z[p]);
function scfBand(age){for(let i=0;i<SCF.length;i++)if(age<SCF[i][0])return i;return SCF.length-1;}
function pctSCF(w,age){
  const p=SCF[scfBand(age)][1];
  if(w<=0)return 8;
  if(w<p[0])return 10+15*w/p[0];
  const pts=[[Math.log(p[0]),Z[25]],[Math.log(p[1]),0],[Math.log(p[2]),Z[75]],[Math.log(p[3]),Z[90]]];
  const lw=Math.log(w);let z;
  if(lw<=pts[3][0]){for(let i=1;i<4;i++){if(lw<=pts[i][0]){z=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*(lw-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);break;}}}
  else{const sl=(pts[3][1]-pts[2][1])/(pts[3][0]-pts[2][0]);z=pts[3][1]+sl*(lw-pts[3][0]);}
  return Math.min(99.9,100*Phi(z));
}

const SEC2=[
 {icon:'👤',title:'פרטים',sub:'הגיל קובע את קבוצת ההשוואה.',fields:[
  {id:'w_age',label:'גיל',t:'n',u:'שנים',d:'',p:'למשל 35'},
  {id:'w_adults',label:'מבוגרים במשק הבית',t:'s',o:[['1','1'],['2','2 (זוג)']],h:'העושר למבוגר הוא העושר של משק הבית חלקי מספר המבוגרים.'},
  {id:'w_inc',label:'הכנסה שנתית ברוטו של משק הבית',t:'n',u:'₪',d:'',p:'למשל 288,000',h:'לנוסחת "המיליונר מהבית ממול".'},
  {id:'w_inh',label:'ירושות ומתנות גדולות שקיבלתם',t:'n',u:'₪',d:'',p:'0 אם אין'},
  {id:'w_rate',label:'שער דולר',t:'n',u:'₪ לדולר',d:3.33}
 ]},
 {icon:'🏦',title:'חיסכון פנסיוני וארוך טווח',sub:'הסכומים מהדוח השנתי או מהמסלקה הפנסיונית (בכל משק הבית).',fields:[
  {id:'a_pen',label:'קרן פנסיה',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_bm',label:'ביטוח מנהלים וקופות גמל לתגמולים',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_hish',label:'קרן השתלמות',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_gemel',label:'קופת גמל להשקעה או פוליסת חיסכון',t:'n',u:'₪',d:'',p:'0'}
 ]},
 {icon:'📈',title:'השקעות ונזילות',sub:'שווי נוכחי.',fields:[
  {id:'a_cash',label:'עו"ש, פיקדונות, קרן כספית',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_inv',label:'תיק השקעות (מניות, קרנות סל, אג"ח)',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_alt',label:'קריפטו, זהב והשקעות אלטרנטיביות',t:'n',u:'₪',d:'',p:'0'}
 ]},
 {icon:'🏠',title:'נדל"ן ונכסים',sub:'בשווי שוק של היום, לא במחיר שקניתם.',fields:[
  {id:'a_home',label:'דירת מגורים',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_re2',label:'נדל"ן נוסף (להשקעה, בחו"ל, קרקע)',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_car',label:'רכבים',t:'n',u:'₪',d:'',p:'0'},
  {id:'a_oth',label:'עסק ונכסים אחרים',t:'n',u:'₪',d:'',p:'0'}
 ]},
 {icon:'📉',title:'התחייבויות',sub:'יתרות חוב נוכחיות.',fields:[
  {id:'l_mort',label:'יתרת משכנתא',t:'n',u:'₪',d:'',p:'0'},
  {id:'l_loan',label:'הלוואות (רכב, בנק, חוץ-בנקאי)',t:'n',u:'₪',d:'',p:'0'},
  {id:'l_od',label:'מינוס ואשראי בכרטיס',t:'n',u:'₪',d:'',p:'0'}
 ]}
];
if(HAS2){buildForm(SEC2,$('form2'));
$('cmpCountry').innerHTML=UBS.filter(c=>c[0]!=='ישראל').map(c=>`<option value="${c[0]}" ${c[0]==='בריטניה'?'selected':''}>${c[0]}</option>`).join('');}

function ladder(host,pct,marks){ // marks: [[p,label]]
  const pos=p=>`right:${clamp(p,0,100)}%`;
  host.innerHTML=marks.map(m=>`<span class="fh-tl" style="${pos(m[0])}"></span><span class="fh-tk" style="${pos(m[0])}">${m[1]}</span>`).join('')+
   `<span class="fh-me" style="${pos(pct)}">אתם · ${pct<1?'<1':Math.round(pct)}%</span>`;
}
function chartSVG(age,wUSD,rate){
  const W=420,H=300,L=52,Rr=10,T=14,B=34;
  const IL=UBS.find(c=>c[0]==='ישראל');
  const ys=[1e4,3e4,1e5,3e5,1e6,3e6,1e7];
  const toY=val=>{const lv=Math.log10(clamp(val,1e4,1e7));return T+(H-T-B)*(1-(lv-4)/3);};
  const toX=a=>L+(W-L-Rr)*(a-20)/60; // LTR svg axis, ages 20..80
  const line=p=>{let d='';for(let a=20;a<=80;a+=1){const M=countryModel(IL,a);const x=toX(a),y=toY(atPct(M,p)*rate);d+=(a===20?'M':'L')+x.toFixed(1)+' '+y.toFixed(1);}return d;};
  let g='';
  ys.forEach(y=>{g+=`<line x1="${L}" x2="${W-Rr}" y1="${toY(y)}" y2="${toY(y)}" stroke="#efe3cf"/><text x="${L-6}" y="${toY(y)+4}" text-anchor="end" font-size="13" fill="#6f645b">${y>=1e6?(y/1e6)+'M':(y/1e3)+'K'} ₪</text>`;});
  for(let a=20;a<=80;a+=10)g+=`<text x="${toX(a)}" y="${H-12}" text-anchor="middle" font-size="13" fill="#6f645b">${a}</text>`;
  const S=[[90,'#2f7d4f','90%'],[75,'#7fa45a','75%'],[50,'#a64b2a','חציון'],[25,'#c98a1b','25%']];
  S.forEach(s=>{g+=`<path d="${line(s[0])}" fill="none" stroke="${s[1]}" stroke-width="${s[0]===50?3:2}" ${s[0]===50?'':'stroke-dasharray="5 4"'}/>`;const M=countryModel(IL,80);g+=`<text x="${toX(80)-2}" y="${toY(atPct(M,s[0])*rate)-5}" text-anchor="end" font-size="13" font-weight="700" fill="${s[1]}">${s[2]}</text>`;});
  const ux=toX(clamp(age,20,80)),uy=toY(Math.max(wUSD*rate,1e4));
  g+=`<circle cx="${ux}" cy="${uy}" r="8" fill="#2b2420" stroke="#fff" stroke-width="3"/><text x="${ux}" y="${uy-14}" text-anchor="middle" font-size="14" font-weight="800" fill="#2b2420">אתם</text>`;
  if(wUSD*rate<1e4)g+=`<text x="${ux}" y="${uy+22}" text-anchor="middle" font-size="12" fill="#6f645b">(מתחת לסקאלה)</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="direction:ltr" role="img" aria-label="עקומת עושר לפי גיל">${g}<text x="${(L+W)/2}" y="${H-0}" text-anchor="middle" font-size="13" fill="#6f645b">גיל</text></svg>`;
}

function renderMix(G,assets,liab){
  const L=[['pen','פנסיה וביטוח מנהלים','#a64b2a'],['hish','קרן השתלמות','#c4643f'],['gemel','גמל להשקעה ופוליסות','#d98a5f'],['liq','נזיל (עו"ש, פיקדונות)','#4f6b49'],['inv','תיק השקעות ואלטרנטיבי','#7fa45a'],['home','דירת מגורים','#8a5a00'],['re2','נדל"ן נוסף','#e0a43a'],['car','רכב, עסק ואחר','#8c7a68']];
  const tot=Math.max(assets,1);
  const fin=G.pen+G.hish+G.gemel+G.liq+G.inv;
  $('mixBar').innerHTML=L.filter(l=>G[l[0]]>0).map(l=>`<i title="${l[1]}" style="width:${G[l[0]]/tot*100}%;background:${l[2]}"></i>`).join('');
  $('mixList').innerHTML=L.filter(l=>G[l[0]]>0).map(l=>`<li><span><b style="color:${l[2]}">●</b> ${l[1]}</span><span>${nis(G[l[0]])} · ${Math.round(G[l[0]]/tot*100)}%</span></li>`).join('')+
   `<li><span>➖ התחייבויות</span><span>${nis(liab)}</span></li><li class="you"><span>= הון נקי</span><span>${nis(assets-liab)}</span></li>`;
  const notes=[];
  notes.push(`נכסים פיננסיים (פנסיה, השתלמות, גמל, נזיל, השקעות): <b>${Math.round(fin/tot*100)}%</b> מהנכסים שלך. לפי UBS, יותר מ-80% מהעושר הגולמי של ישראלים הוא בנכסים פיננסיים, אחד השיעורים הגבוהים בעולם.`);
  if(assets>0&&G.home/tot>0.7)notes.push('🟠 יותר מ-70% מהעושר שלך בדירת המגורים. זה עושר אמיתי, אבל לא נזיל ולא מייצר הכנסה. כדאי לבנות לצידו נכסים פיננסיים.');
  if(assets>0&&(G.pen+G.hish+G.gemel)/tot>0.85)notes.push('🟢 רוב העושר בחיסכון פנסיוני. זה בריא, אבל רוב הכסף נעול עד גיל הפרישה. לחופש כלכלי מוקדם צריך גם נכסים נזילים.');
  if(liab>assets*0.6)notes.push('🔴 החובות גבוהים מ-60% מהנכסים. יש לך מינוף גבוה, ושינוי קטן בשווי הדירה משפיע מאוד על ההון הנקי.');
  $('mixNote').innerHTML=notes.map(x=>`<p style="margin:.4rem 0">${x}</p>`).join('');
}
function render2(){
  const AF=['a_pen','a_bm','a_hish','a_gemel','a_cash','a_inv','a_alt','a_home','a_re2','a_car','a_oth','l_mort','l_loan','l_od'];
  const ready=raw('w_age')!==''&&AF.some(i=>raw(i)!=='');
  document.querySelectorAll('.fh-after').forEach(e=>e.classList.toggle('hide',!ready));
  if(!ready){$('liveW').innerHTML='מלאו גיל ולפחות נכס או חוב אחד, ותראו איפה אתם בסולם של בני גילכם.';return;}
  const age=clamp(v('w_age'),18,100),adults=+raw('w_adults')||1,rate=v('w_rate')||3.33;
  const G={pen:v('a_pen')+v('a_bm'),hish:v('a_hish'),gemel:v('a_gemel'),liq:v('a_cash'),inv:v('a_inv')+v('a_alt'),home:v('a_home'),re2:v('a_re2'),car:v('a_car')+v('a_oth')};
  const assets=Object.values(G).reduce((x,y)=>x+y,0);
  const liab=v('l_mort')+v('l_loan')+v('l_od');
  renderMix(G,assets,liab);
  const nw=assets-liab, nwAd=nw/adults, nwAdUSD=nwAd/rate, nwUSD=nw/rate;
  const IL=UBS.find(c=>c[0]==='ישראל'), Mil=countryModel(IL,age);
  const pIL=pctModel(nwAdUSD,Mil), rung=clamp(Math.ceil(pIL/10),1,10);
  $('liveW').innerHTML=`אתם בשלב <b id="liveRung">${rung}</b> מתוך 10 בסולם העושר של בני גילכם בישראל`;
  $('ilSub').innerHTML=`הון נקי של משק הבית: <b>${nis(nw)}</b>, כלומר <b>${nis(nwAd)}</b> למבוגר. בני ${Math.round(age)} בישראל: בערך <b>${pIL<1?'פחות מ-1':Math.round(pIL)}%</b> מהם מחזיקים פחות מכם (אומדן).`;
  $('rungs').innerHTML=Array.from({length:10},(_,i)=>`<span class="${i+1===rung?'on':''}">${i+1}</span>`).join('');
  ladder($('ladderIL'),pIL,[[25,'25%'],[50,'חציון'],[75,'75%'],[90,'90%']]);
  const med=atPct(Mil,50)*rate,p75=atPct(Mil,75)*rate,p90=atPct(Mil,90)*rate,p25=atPct(Mil,25)*rate;
  $('kpis').innerHTML=[
   ['האחוזון שלכם',(pIL<1?'<1':Math.round(pIL))+'%'],
   ['חציון בני גילכם (למבוגר)',nis(med)],
   ['רבעון עליון (75%) מתחיל ב-',nis(p75)],
   ['עשירון עליון (90%) מתחיל ב-',nis(p90)],
   ['רבעון תחתון (25%) עד',nis(p25)],
   ['העושר שלכם למבוגר',nis(nwAd)]
  ].map(k=>`<div class="fh-kpi"><div class="fh-t">${k[0]}</div><div class="fh-v">${k[1]}</div></div>`).join('');
  const gap=x=>x>nwAd?`חסרים <b>${nis((x-nwAd)*adults)}</b> למשק הבית`:'✅ כבר עברתם';
  $('ilTargets').innerHTML=`🎯 עד החציון: ${gap(med)} · עד הרבעון העליון: ${gap(p75)} · עד העשירון העליון: ${gap(p90)}.`;
  $('shareW').innerHTML=shareBox(`אני בשלב ${rung} מתוך 10 בסולם העושר של בני גילי בישראל (לפי מחיר החופש). באיזה שלב אתם?`,'wealth');

  // chosen country
  const cn=raw('cmpCountry'),cc=UBS.find(c=>c[0]===cn);
  if(cn==='ארה"ב'){
    const p=pctSCF(nwUSD,age);ladder($('ladderCT'),p,[[25,'25%'],[50,'חציון'],[75,'75%'],[90,'90%']]);
    $('ctSub').innerHTML=`מול משקי בית בארה"ב בגילכם (נתוני SCF): אתם בערך באחוזון <b>${Math.round(p)}</b>.`;$('ctNote').textContent='בארה"ב ההשוואה היא לפי משק בית, לפי נתוני הסקר עצמו.';
  }else{
    const M=countryModel(cc,age),p=pctModel(nwAdUSD,M);
    ladder($('ladderCT'),p,[[25,'25%'],[50,'חציון'],[75,'75%'],[90,'90%']]);
    $('ctSub').innerHTML=`אם הייתם בני ${Math.round(age)} ב${cn}, בערך <b>${p<1?'פחות מ-1':Math.round(p)}%</b> מבני גילכם היו מחזיקים פחות מכם (אומדן מודל). החציון לגילכם שם הוא בערך <b>${usd(atPct(M,50))}</b> (${nis(atPct(M,50)*rate)}) למבוגר.`;
    $('ctNote').textContent=`המקור: UBS 2026, עם חציון של ${usd(cc[2])} וממוצע של ${usd(cc[1])} למבוגר ב${cn}. על זה מופעלים אותה עקומת גיל ואותו כיול כמו בישראל. אין התאמה ליוקר המחיה.`;
  }
  // US SCF
  const pUS=pctSCF(nwUSD,age),band=SCF[scfBand(age)][1];
  ladder($('ladderUS'),pUS,[[25,'25%'],[50,'חציון'],[75,'75%'],[90,'90%']]);
  $('usNote').innerHTML=`קבוצת הגיל ${SCF_LBL[scfBand(age)]}: אחוזון 25 הוא ${usd(band[0])}, החציון ${usd(band[1])}, אחוזון 75 ${usd(band[2])} ואחוזון 90 ${usd(band[3])}. ההון של משק הבית שלכם הוא <b>${usd(nwUSD)}</b>, בערך באחוזון <b>${Math.round(pUS)}</b>.`;

  // chart
  $('chart').innerHTML=chartSVG(age,nwAdUSD,rate);

  // Millionaire next door
  const noInc=raw('w_inc')==='';
  const exp=Math.max(0,age*v('w_inc')/10-v('w_inh'));
  const ratio=exp>0?nw/exp:0;
  const cls=ratio>=2?['PAW: צובר מצטיין','var(--good)']:ratio>0.5?['AAW: צובר ממוצע','var(--mid)']:['UAW: צובר חלש','var(--bad)'];
  $('mnd').innerHTML=[['עושר צפוי לפי הנוסחה',nis(exp)],['העושר שלכם',nis(nw)],['יחס',`<span style="color:${cls[1]}">פי ${ratio.toFixed(2)}</span>`]].map(k=>`<div class="fh-kpi"><div class="fh-t">${k[0]}</div><div class="fh-v">${k[1]}</div></div>`).join('');
  if(noInc){$('mnd').innerHTML='';$('mndNote').innerHTML='כדי לחשב, מלאו למעלה את ההכנסה השנתית ברוטו של משק הבית.';}
  else $('mndNote').innerHTML=`הקטגוריה שלכם: <b style="color:${cls[1]}">${cls[0]}</b>. ל-PAW צריך ${nis(2*exp)}. הערה: סטנלי עצמו הזהיר שהנוסחה מחמירה עם מי שצעיר בהרבה מ-57, ושכדאי להוריד מהגיל את השנים שבהן לא עבדתם במשרה מלאה (צבא, לימודים).`;

  // country list
  const rows=UBS.map(c=>[c[0],c[2]]).sort((a,b)=>b[1]-a[1]);
  let inserted=false,h='',beat=0;
  rows.forEach(r=>{if(!inserted&&nwAdUSD>=r[1]){h+=`<li class="you"><span>⬅ אתם (למבוגר)</span><span>${usd(nwAdUSD)}</span></li>`;inserted=true;}
    if(nwAdUSD>=r[1])beat++;h+=`<li class="${nwAdUSD>=r[1]?'below':''}"><span>${r[0]}${r[0]==='ישראל'?' 🇮🇱':''}</span><span>${usd(r[1])}</span></li>`;});
  if(!inserted)h+=`<li class="you"><span>⬅ אתם (למבוגר)</span><span>${usd(nwAdUSD)}</span></li>`;
  $('clist').innerHTML=`<li style="background:none;font-weight:700"><span>העושר שלכם גבוה מהמבוגר החציוני ב-${beat} מתוך ${rows.length} המדינות</span><span></span></li>`+h;
}
if(HAS2){$('form2').addEventListener('input',render2);$('form2').addEventListener('change',render2);$('cmpCountry').onchange=render2;}
const Z0={a_pen:0,a_bm:0,a_hish:0,a_gemel:0,a_cash:0,a_inv:0,a_alt:0,a_home:0,a_re2:0,a_car:0,a_oth:0,l_mort:0,l_loan:0,l_od:0};
const P2={w30:{...Z0,w_age:30,w_adults:'1',w_inc:180000,w_inh:0,a_pen:95000,a_hish:25000,a_cash:35000,a_inv:25000,a_car:30000,l_loan:15000},
 w42:{...Z0,w_age:42,w_adults:'2',w_inc:420000,w_inh:150000,a_pen:620000,a_bm:60000,a_hish:180000,a_gemel:40000,a_cash:70000,a_inv:120000,a_home:2600000,a_car:60000,l_mort:1100000,l_loan:30000},
 w58:{...Z0,w_age:58,w_adults:'2',w_inc:380000,w_inh:0,a_pen:1500000,a_bm:350000,a_hish:250000,a_gemel:150000,a_cash:150000,a_inv:250000,a_home:3200000,a_re2:900000,a_car:50000,l_mort:150000}};
if(HAS2)document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{applyPreset(P2[b.dataset.w]);render2();});


if(HAS1)render1();if(HAS2)render2();
})();