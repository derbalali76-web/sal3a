/* ═══════════ STATE ═══════════ */
/* 🏷️ رقم النسخة — يظهر في الإعدادات لمعرفة أي إصدار محمّل فعلاً */
window.APP_VERSION='v283';
/* 👆 تفويض النقر على بطاقة ذهب البيع (يعمل مهما أُعيد تصيير محتواها) */
if(!window._gsCardBound){
    window._gsCardBound=true;
    document.addEventListener('click',(e)=>{
        const t=e.target;
        if(t&&t.closest&&t.closest('#goldSaleCard')){
            if(window.openGoldSaleSettle)openGoldSaleSettle();
        }
    },true);
}
/* 👆 إغلاق أي نافذة منبثقة بلمس الخلفية خارجها */
if(!window._modalOutsideBound){
    window._modalOutsideBound=true;
    document.addEventListener('DOMContentLoaded',()=>{
        document.querySelectorAll('.modal-overlay').forEach(ov=>{
            ov.addEventListener('pointerdown',(e)=>{
                if(e.target!==ov)return;              /* اللمس داخل النافذة → تجاهل */
                ov._outsideStart=true;
            });
            ov.addEventListener('pointerup',(e)=>{
                if(e.target===ov&&ov._outsideStart)closeModal(ov.id);
                ov._outsideStart=false;
            });
        });
    });
}
/* عند التركيز على حقل داخل نافذة، مرّره للمنتصف كي لا يغطّيه كيبورد الهاتف */
if(!window._focusScrollBound){
    window._focusScrollBound=true;
    document.addEventListener('focusin',(e)=>{
        const t=e.target;
        if(!t||!(t.matches&&t.matches('input,select,textarea')))return;
        const modal=t.closest('.modal,.modal-box'); if(!modal)return;
        setTimeout(()=>{ try{t.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){ } },250);
    });
}

/* 🏷️ اسم العرض: 'دولار' اسم تخزين قديم — يُعرض دائماً «سلعة»
   ('ذهب 730' القديم يُعرض «ذهب 705» لأن الديون وُحّدت على 705) */
window._tDisp=(t)=>t==='دولار'?'سلعة':(t==='ذهب 730'?'ذهب 705':t);
/* 🏷️ أسماء العمليات القديمة كانت تستعمل «دولار» — تُعرض «سلعة» */
window._tName=(t)=>({
    'بيع دولار':'بيع سلعة',
    'شراء دولار':'شراء سلعة',
    'دولار وارد':'سلعة واردة',
    'دولار صادر':'سلعة صادرة',
    'دولار':'سلعة',
    'دفع دينار':'دفعت دينار',
    'قبض دينار':'أخذت دينار',
    'أخذ دينار':'أخذت دينار'
}[t]||t||'');

/* هل فاتورة هذه العملية فيها ذهب/مكوّن (سلع/لاكاص/كاصي بالصوارد/أجرة بالكاصي/كاصي حي)؟ */
window._invIsGoods=(o)=>{
    const inv=(typeof dollInvoices!=='undefined'?dollInvoices:[]).find(x=>x.id===(o&&o.did));
    if(!inv)return false;
    const goodsEq=((Array.isArray(inv.items)?inv.items:[]).reduce((s,it)=>s+(((it.w||0)>0.001)?(Number(it.eq)||((Number(it.w)||0)*(Number(it.k)||705)/705)):0),0))-((inv.rot&&inv.rot.eq)||0);
    return goodsEq>0.001||(inv.kass&&inv.kass.eq>0.001)||(inv.cashiCash&&(inv.cashiCash.amt||0)>0.001)||(inv.cashiFee&&inv.cashiFee.eq>0.001)||(inv.liveKassi&&(inv.liveKassi.w||0)>0.001);
};
/* 🩹 تطبيع نوع العمليات القديمة المخزّنة «قبض/دفع دينار» لكنها فعلياً سلعة
   (فاتورتها فيها كاصي بالصوارد أو ذهب) — سُجّلت قبل إصلاح التصنيف */
window._normOpType=(o)=>{
    const t=(o&&o.t)||'';
    if((t==='قبض دينار'||t==='دفع دينار')&&_invIsGoods(o)) return (t==='دفع دينار')?'شراء سلعة':'بيع سلعة';
    return t;
};
/* 🏷️ الاسم الحقيقي للعملية حسب محتواها — يصحّح العمليات القديمة «بيع/شراء سلعة»
   التي كانت فعلياً دينار صرف (بلا ذهب) فتُعرض «دفع/قبض دينار» */
window._realOpName=(o)=>{
    const t=_normOpType(o);
    if(t==='شراء سلعة'||t==='بيع سلعة'){
        const inv=(typeof dollInvoices!=='undefined'?dollInvoices:[]).find(x=>x.id===o.did);
        if(inv){
            const goodsEq=((Array.isArray(inv.items)?inv.items:[]).reduce((s,it)=>s+(((it.w||0)>0.001)?(Number(it.eq)||((Number(it.w)||0)*(Number(it.k)||705)/705)):0),0))-((inv.rot&&inv.rot.eq)||0);
            const hasGoods=goodsEq>0.001;
            const hasCash=(inv.cash||0)>0.001;   /* دينار صرف فقط — كاصي بالصوارد مكوّن مستقل */
            if(!hasGoods){
                /* اعرض كل المكوّنات الذهبية المُدخَلة، ومعها «دينار» إن وُجد دينار صرف */
                const comps=[];
                if(inv.kass&&inv.kass.eq>0.001)comps.push('لاكاص');
                if(inv.cashiCash&&(inv.cashiCash.amt||0)>0.001)comps.push('كاصي بالصوارد');
                if(inv.cashiFee&&inv.cashiFee.eq>0.001)comps.push('أجرة بالكاصي');
                if(inv.liveKassi&&(inv.liveKassi.w||0)>0.001)comps.push('كاصي حي');
                if(comps.length){
                    if(hasCash)comps.push('دينار');
                    return comps.join(' + ');
                }
                if(hasCash)return t==='شراء سلعة'?'دفعت دينار':'أخذت دينار';
            }
        }else if(Math.abs(o.a||0)<0.001){
            return t==='شراء سلعة'?'دفعت دينار':'أخذت دينار';
        }
    }
    return _tName(t);
};
/* 🔢 المبلغ المعروض لعملية السلعة: إن خُزّن 0 (كاصي حي/لاكاص/أجرة بالكاصي وحدها) نستخرج الوزن من الفاتورة */
window._opDispAmt=(o)=>{
    let a=Number(o&&o.a)||0;
    let unit=(o&&o.m==='دينار')?'DZD':'g';
    const origT=(o&&o.t)||'';
    const t=_normOpType(o);
    if(t==='بيع سلعة'||t==='شراء سلعة'){
        const inv=(typeof dollInvoices!=='undefined'?dollInvoices:[]).find(x=>x.id===o.did);
        if(inv){
            /* عملية قديمة «قبض/دفع دينار» مطبّعة، أو مبلغ مخزّن صفر → احسب المكافئ الذهبي من الفاتورة */
            if(origT==='قبض دينار'||origT==='دفع دينار'||Math.abs(a)<0.001){
                const goodsEq=((Array.isArray(inv.items)?inv.items:[]).reduce((s,it)=>s+(((it.w||0)>0.001)?(Number(it.eq)||((Number(it.w)||0)*(Number(it.k)||705)/705)):0),0))-((inv.rot&&inv.rot.eq)||0);
                const lk =(inv.liveKassi&&(inv.liveKassi.w||0)>0.001)?Number(inv.liveKassi.w):0;
                const kEq=(inv.kass&&inv.kass.eq>0.001)?Number(inv.kass.eq):0;
                const cfEq=(inv.cashiFee&&inv.cashiFee.eq>0.001)?Number(inv.cashiFee.eq):0;
                const ccEq=(inv.cashiCash&&(inv.cashiCash.eq||0)>0.001)?Number(inv.cashiCash.eq):0;
                const comp=Math.round((goodsEq+lk+kEq+cfEq+ccEq)*1000)/1000;
                if(Math.abs(comp)>0.001){ a=comp; unit='g'; }
            }
        }
    }
    return {a,unit};
};
/* 🏷️ اسم ومبلغ عرض فاتورة السلعة في الأرشيف (يعكس المكوّن الفعلي بدل «بيع سلعة 0») */
window._dollDispName=(d)=>{
    try{ return _realOpName({t:(d.isBuy?'شراء سلعة':'بيع سلعة'), did:d.id, a:d.a||0}); }
    catch(e){ return d.isBuy?'شراء سلعة':'بيع سلعة'; }
};
window._dollDispAmt=(d)=>{
    if(Math.abs(d.a||0)>0.001) return fmt(d.a||0,2)+' غ (705)';   /* سلع فعلية */
    const goldComp=(d.kass&&d.kass.eq>0?d.kass.eq:0)+(d.cashiFee&&d.cashiFee.eq>0?d.cashiFee.eq:0)
        +(d.liveKassi&&d.liveKassi.w>0?Number(d.liveKassi.w):0)+(d.cashiCash&&d.cashiCash.eq>0?d.cashiCash.eq:0);
    if(goldComp>0.001) return fmt(goldComp,2)+' غ (705)';
    const cashTot=(d.cash||0)+((d.cashiCash&&d.cashiCash.amt)||0);
    if(cashTot>0.001) return fmt(cashTot,0)+' دج';
    return fmt(d.a||0,2)+' غ (705)';
};

let B={دينار:0,'ذهب 730':0,'ذهب 24':0,دولار:0,vg730:0,vg24:0};
let ops=[],invoices=[],debts=[],loans=[],rafInvoices=[],dollInvoices=[],dubaiInvoices=[],goodsStock=[];
let goldPrice=12500,dollarRate=24800,dollarSellRate=0,dollarBuyRate=0,liveSpotPrice=0;
let g24=[],g730=[];
let invItems=[],currentRafBars=[];
let targetBar=null,targetBarType=null;
let invType='24',gtType='give',darkMode=false;
/* ── نطاق المستخدم الحالي (يُعيَّن بعد تسجيل الدخول) ── */
let _currentUser='',_LSKEY='gp12',_LSDRAFT='gp12_draft',_SITE='';

/* ═══════════ UTILS ═══════════ */
/* ── تنسيق حي للأرقام أثناء الكتابة ── */
function liveNum(el){
    const raw=el.value.replace(/\s/g,'').replace(/,/g,'.');
    if(raw===''||raw==='-'||raw==='.')return;
    const neg=raw.startsWith('-');
    const abs=neg?raw.slice(1):raw;
    const dotIdx=abs.indexOf('.');
    const intPart=dotIdx>=0?abs.slice(0,dotIdx):abs;
    const decPart=dotIdx>=0?abs.slice(dotIdx+1):null;
    const intFmt=intPart.replace(/\B(?=(\d{3})+(?!\d))/g,' ');
    el.value=(neg?'-':'')+intFmt+(decPart!==null?','+decPart:'');
}
/* إدخال بدون فاصلة — آخر رقمين هما الكسر (÷100) */
function liveNum2(el){
    const sel=el.selectionStart;
    const digits=el.value.replace(/[^\d]/g,'');
    if(!digits){el.value='';return;}
    const num=parseInt(digits,10)/100;
    const intPart=Math.floor(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
    const decPart=(num%1).toFixed(2).slice(2);
    const prev=el.value;
    el.value=intPart+','+decPart;
    /* حافظ على موضع المؤشر تقريباً */
    const diff=el.value.length-prev.length;
    try{el.setSelectionRange(sel+diff,sel+diff);}catch(e){}
}
function readNum(id){
    const el=document.getElementById(id);
    if(!el)return 0;
    return parseFloat(el.value.replace(/\s/g,'').replace(/,/g,'.').replace(/[−–]/g,'-'))||0;
}
function liveSet(id,val){
    const el=document.getElementById(id);if(!el)return;
    el.value=String(val);liveNum(el);
}
/* ✂️ بتر (قطع) نحو الصفر إلى d خانات بعد الفاصلة — بلا تقريب.
   مثال: 4.197 → "4.19" (وليس 4.2) · آمن من أخطاء الفاصلة العائمة.
   التطبيق كله لا يتجاوز رقمين بعد الفاصلة. يُعيد سلسلة بالنقطة بلا فواصل آلاف. */
function _truncFix(n,d=2){
    if(typeof n!=='number'||!isFinite(n))return '0';
    if(d>2)d=2;
    const neg=n<0, abs=Math.abs(n);
    const s=abs.toFixed(d+4);                 /* دقة إضافية ثم نقطع — يتفادى 4.19→4.18 */
    const dot=s.indexOf('.');
    const cut=d>0?s.slice(0,dot+1+d):s.slice(0,dot);
    return (neg?'-':'')+cut;
}
/* رقم مبتور (لمن يحتاج Number) */
function _truncNum(n,d=2){ return parseFloat(_truncFix(n,d))||0; }
/* تنسيق مبتور بنمط fr-FR (مسافة ضيقة للآلاف، يحذف الأصفار الزائدة) — بديل toLocaleString */
function _locTrunc(n,d=2){
    if(d>2)d=2;
    return _truncNum(n,d).toLocaleString('fr-FR',{maximumFractionDigits:d});
}
function fmt(n,d=2){
    if(typeof n!=='number')return n;
    if(d>2)d=2;
    const neg=n<0;
    const abs=Math.abs(n);
    const fixed=_truncFix(abs,d);
    const [int,dec]=fixed.split('.');
    const intFmt=int.replace(/\B(?=(\d{3})+(?!\d))/g,'\u202F');
    return (neg?'−':'')+intFmt+(d>0?','+dec:'');
}
/* 💵 تنسيق الدينار: يُقرّب لأقرب ألف (آخر 3 خانات = 000) بلا فواصل.
   مثال: 31914893.62 → 31915000 */
function fmtDin(n){
    if(typeof n!=='number'||isNaN(n))return '0';
    const neg=n<0;
    const rounded=Math.round(Math.abs(n)/1000)*1000;
    const intFmt=String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202F');
    return (neg?'−':'')+intFmt;
}
window.fmtDin=fmtDin;
/* FIX: uid() غير قابل للاستخدام في onclick بدون quotes — نستخدم base36 نظيف */
function uid(){return '_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36)}


/* 🎙️ تطبيق أندرويد (APK): WebView لا يدعم SpeechRecognition — نستعمل محرّك الهاتف عبر إضافة Capacitor
   ونقلّد واجهة المتصفح نفسها، فتعمل كل أزرار الميكروفون (الفاتورة، الرئيسية، المساعد) بلا تعديل. */
(function(){
    const C=window.Capacitor;
    if(!C||!(C.isNativePlatform&&C.isNativePlatform()))return;
    if(window.SpeechRecognition||window.webkitSpeechRecognition)return;
    const P=(C.Plugins&&C.Plugins.SpeechRecognition)||(C.registerPlugin&&C.registerPlugin('SpeechRecognition'));
    if(!P)return;
    class NativeSR{
        constructor(){this.lang='ar-DZ';this.continuous=false;this.interimResults=false;this.maxAlternatives=1;
            this.onstart=null;this.onresult=null;this.onerror=null;this.onend=null;this._live=false;}
        _fire(n,e){try{const f=this['on'+n];if(typeof f==='function')f.call(this,e||{});}catch(_){}}
        async start(){
            if(this._live)return; this._live=true;
            try{
                const av=await P.available().catch(()=>({available:false}));
                if(!av||!av.available)throw {error:'service-not-allowed'};
                let perm=await P.checkPermissions().catch(()=>null);
                if(!perm||perm.speechRecognition!=='granted')perm=await P.requestPermissions();
                if(!perm||perm.speechRecognition!=='granted')throw {error:'not-allowed'};
                this._fire('start');
                const r=await P.start({language:this.lang||'ar-DZ',maxResults:Math.max(1,this.maxAlternatives||1),partialResults:false,popup:true,prompt:'تكلم الآن…'});
                const m=(r&&r.matches)||[];
                if(!m.length)throw {error:'no-speech'};
                const res=m.map(t=>({transcript:t,confidence:1})); res.isFinal=true;
                this._fire('result',{resultIndex:0,results:[res]});
            }catch(e){
                const code=(e&&e.error)||((e&&String(e.message||e).match(/permission/i))?'not-allowed':'no-speech');
                this._fire('error',{error:code});
            }finally{ this._live=false; this._fire('end'); }
        }
        stop(){ try{P.stop();}catch(_){} }
        abort(){ this.stop(); }
    }
    window.SpeechRecognition=NativeSR; window.webkitSpeechRecognition=NativeSR;
})();
/* ═══════════ VOICE INPUT ═══════════ */
let _voiceActive=false;
window.startVoice=function(target){
    if(!('webkitSpeechRecognition' in window||'SpeechRecognition' in window))
        return toast('⚠️ المتصفح لا يدعم الإدخال الصوتي (جرّب Chrome)','error');
    if(_voiceActive)return;
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const r=new SR();
    r.lang='ar-DZ';
    r.continuous=false;
    r.interimResults=false;
    const btn=document.getElementById(target==='inv'?'voiceBtnInv':'voiceBtnRaf');
    const origStyle=btn?btn.style.cssText:'';
    function setListening(on){
        _voiceActive=on;
        if(!btn)return;
        if(on){btn.textContent='🔴';btn.style.borderColor='#ef4444';btn.style.color='#ef4444';}
        else{btn.textContent='🎙️';btn.style.cssText=origStyle;}
    }
    r.onstart=()=>{setListening(true);toast('🎙️ استمع... تكلم الآن','info');};
    r.onend=()=>setListening(false);
    r.onerror=()=>{setListening(false);toast('⚠️ لم يتم التعرف على الصوت — حاول مجدداً','error');};
    r.onresult=(e)=>{
        const txt=e.results[0][0].transcript||'';
        _applyVoice(txt,target);
    };
    r.start();
};
/* ═══════════ محرّك الأرقام العربية المنطوقة ═══════════
   يحوّل: الأرقام الهندية (٣٤٥→345)، الكلمات (ثلاثة، خمسمية، تمنطاش)،
   المضاعفات (ألف/مليون/مليار + جموعها ملاير/ملايين/آلاف)، والأرقام المركّبة
   المعطوفة بـ"و" (3 ملاير و650 مليون و400 ألف → 3650400000 بالجمع الصحيح). */
function _arNormTok(t){
    return t.replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ء/g,'');
}
const _AR_ONES={'صفر':0,'واحد':1,'واحده':1,'وحد':1,'وحده':1,'اثنان':2,'اثنين':2,'اثنتين':2,'ثنين':2,'اتنين':2,'زوج':2,'جوج':2,'ثلاثه':3,'ثلاث':3,'تلاته':3,'تلات':3,'تلاث':3,'اربعه':4,'اربع':4,'ربعه':4,'خمسه':5,'خمس':5,'سته':6,'ست':6,'سبعه':7,'سبع':7,'ثمانيه':8,'ثمان':8,'تمنيه':8,'تمن':8,'تسعه':9,'تسع':9};
const _AR_TEENS={'عشره':10,'عشر':10,'احدعشر':11,'حداش':11,'احداش':11,'اثناعشر':12,'طناش':12,'اثناش':12,'تلطاش':13,'ربعطاش':14,'اربعطاش':14,'خمسطاش':15,'ستطاش':16,'سبعطاش':17,'تمنطاش':18,'ثمنطاش':18,'تسعطاش':19};
const _AR_TENS={'عشرين':20,'ثلاثين':30,'تلاتين':30,'اربعين':40,'ربعين':40,'خمسين':50,'ستين':60,'سبعين':70,'ثمانين':80,'تمانين':80,'تسعين':90};
const _AR_HUND={'ميتين':200,'مياتين':200,'ثلاثميه':300,'تلاتميه':300,'اربعميه':400,'ربعميه':400,'خمسميه':500,'ستميه':600,'سبعميه':700,'تمنميه':800,'ثمنميه':800,'تسعميه':900};
const _AR_HUNDRED_WORD=new Set(['ميه','مايه','مئه']); /* تضرب ما قبلها ×100 */
const _AR_FRAC={'نص':0.5,'نصف':0.5,'ربع':0.25,'ثلث':1/3};
const _AR_DUAL={'الفين':2000,'الفان':2000,'مليونين':2000000,'مليارين':2000000000};
const _AR_MULT={'الف':1e3,'الاف':1e3,'اله':1e3,'مليون':1e6,'ملاين':1e6,'ملايين':1e6,'مليار':1e9,'مليارد':1e9,'ملاير':1e9,'ملايير':1e9};
function _arClass(raw){
    if(/^\d+(?:\.\d+)?$/.test(raw)) return {t:'num',v:parseFloat(raw)};
    const w=_arNormTok(raw);
    if(w in _AR_DUAL) return {t:'num',v:_AR_DUAL[w]};
    if(w in _AR_FRAC) return {t:'add',v:_AR_FRAC[w]};
    if(w in _AR_ONES) return {t:'add',v:_AR_ONES[w]};
    if(w in _AR_TEENS) return {t:'add',v:_AR_TEENS[w]};
    if(w in _AR_TENS) return {t:'add',v:_AR_TENS[w]};
    if(_AR_HUNDRED_WORD.has(w)) return {t:'hund'};
    if(w in _AR_HUND) return {t:'add',v:_AR_HUND[w]};
    if(w in _AR_MULT) return {t:'mult',v:_AR_MULT[w]};
    return null;
}
function _arIsNumTok(raw){ return raw!=='و'&&raw!==''&&_arClass(raw)!==null; }
function _arEvalRun(toks){
    let total=0,current=0;
    for(const tok of toks){
        if(tok==='و'||tok==='') continue;
        const c=_arClass(tok); if(!c) continue;
        if(c.t==='num'||c.t==='add'){ current+=c.v; }
        else if(c.t==='hund'){ current=(current||1)*100; }
        else if(c.t==='mult'){ if(current===0)current=1; current*=c.v; total+=current; current=0; }
    }
    return total+current;
}
function _arNumberize(s){
    /* فاصل الآلاف: 600,000 → 600000 و 1,234,567 → 1234567 (لا يمسّ الكسور مثل 3,5) */
    s=s.replace(/[,،](?=\d{3}(?:\D|$))/g,'');
    /* كسور بصيغة عبارة قبل التقطيع */
    s=s.replace(/نص\s*مليار/g,'500000000').replace(/ربع\s*مليار/g,'250000000')
       .replace(/نص\s*مليون/g,'500000').replace(/ربع\s*مليون/g,'250000').replace(/ثلث\s*مليون/g,'333333')
       .replace(/مليار\s*ونص/g,'1500000000').replace(/مليون\s*ونص/g,'1500000').replace(/مليون\s*وربع/g,'1250000');
    /* فصل "و" الملتصقة بعدد أو كلمة-عدد دون لمس "واحد/وحد" */
    const parts=s.split(/\s+/), expanded=[];
    for(const p of parts){
        if(p.length>1&&p[0]==='و'){
            const rest=p.slice(1);
            if(/^\d/.test(rest)||_arIsNumTok(rest)){ expanded.push('و'); expanded.push(rest); continue; }
        }
        expanded.push(p);
    }
    /* اجمع مقاطع الأرقام المتتالية (عدد و عدد ...) في رقم واحد */
    const out=[]; let i=0;
    while(i<expanded.length){
        if(_arIsNumTok(expanded[i])){
            const run=[expanded[i]]; let j=i+1;
            while(j<expanded.length){
                if(_arIsNumTok(expanded[j])){ run.push(expanded[j]); j++; }
                else if(expanded[j]==='و'&&j+1<expanded.length&&_arIsNumTok(expanded[j+1])){ run.push('و'); j++; }
                else break;
            }
            out.push(String(Math.round(_arEvalRun(run)*1000)/1000)); i=j;
        }else{ out.push(expanded[i]); i++; }
    }
    return out.join(' ');
}
function _parseArabicNum(s){
    /* أرقام هندية/فارسية → لاتينية */
    s=(s||'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x0660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x06F0);
    /* فصل الرقم عن الحرف الملتصق: "100غ"→"100 غ" ، "عيار750"→"عيار 750" */
    s=s.replace(/(\d)([\u0621-\u064A])/g,'$1 $2').replace(/([\u0621-\u064A])(\d)/g,'$1 $2');
    return _arNumberize(s).replace(/\s+/g,' ').trim();
}
function _extractVoice(txt){
    const t=_parseArabicNum(txt);
    /* وزن: رقم قبل "غ"/"غرام" أو رقم بعد "ميزان"/"وزن"/"يزن" */
    let wm=t.match(/([\d]+(?:[.,][\d]+)?)\s*(?:غ\b|غرام)/i);
    if(!wm) wm=t.match(/(?:الميزان|ميزان|الوزن|وزن|يزن)\s*([\d]+(?:[.,][\d]+)?)/i);
    /* عيار: رقم بعد "عيار" أو "قيراط" أو "عير" */
    const km=t.match(/(?:عيار|قيراط|عير)\s*([\d]+)/i);
    /* سعر: رقم بعد "سعر" أو "بـ" (يسمح بمسافة) */
    const pm=t.match(/(?:سعر|بـ)\s*([\d]+(?:[.,][\d]+)?)/i);
    /* fallback: أول عددين في النص */
    const nums=(t.match(/[\d]+(?:[.,][\d]+)?/g)||[]).map(n=>parseFloat(n.replace(',','.')));
    const w=wm?parseFloat(wm[1].replace(',','.')):nums[0]||null;
    const k=km?parseInt(km[1]):nums[1]||null;
    const p=pm?parseFloat(pm[1].replace(',','.')):null;
    return{w,k,p,raw:txt};
}
function _applyVoice(txt,target){
    const{w,k,p,raw}=_extractVoice(txt);
    if(!w&&!k)return toast(`⚠️ لم أفهم: "${raw}"  — قل مثلاً: 100 غ عيار 750`,'error');
    if(target==='raf'){
        /* أجد أول سطر فارغ في الرافيناج */
        let placed=false;
        for(let i=1;i<=rafRows;i++){
            const wEl=document.getElementById('rafW_'+i);
            if(wEl&&!wEl.value){
                if(w!=null)wEl.value=w;
                const kEl=document.getElementById('rafK_'+i);
                if(kEl&&k!=null)kEl.value=k;
                calcRaf();
                placed=true;
                toast(`✅ ${w??''}غ عيار ${k??''}`,'info');
                break;
            }
        }
        if(!placed){addRafRow();setTimeout(()=>_applyVoice(txt,target),150);}
    }else{
        /* أجد أول سطر فارغ في الفاتورة */
        let placed=false;
        for(let i=1;i<=invRows;i++){
            const wEl=document.getElementById('inv_w_'+i);
            if(wEl&&!wEl.value){
                if(w!=null)wEl.value=w;
                const kEl=document.getElementById('inv_k_'+i);
                if(kEl&&k!=null)kEl.value=k;
                const pEl=document.getElementById('inv_p_'+i);
                if(pEl&&p!=null)pEl.value=p;
                calcInvRow(i);
                placed=true;
                toast(`✅ ${w??''}غ عيار ${k??''}${p?' سعر '+p:''}`,'info');
                break;
            }
        }
        if(!placed){addInvRow();setTimeout(()=>_applyVoice(txt,target),150);}
    }
}
/* ═══════════ VOICE — HOME ═══════════ */
window.startHomeVoice=function(){
    if(!('webkitSpeechRecognition' in window||'SpeechRecognition' in window))
        return toast('⚠️ المتصفح لا يدعم الإدخال الصوتي (جرّب Chrome)','error');
    if(_voiceActive)return;
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const r=new SR();
    r.lang='ar-DZ';r.continuous=false;r.interimResults=false;
    const btn=document.getElementById('voiceBtnHome');
    const origText=btn?btn.innerHTML:'';
    function setListening(on){
        _voiceActive=on;
        if(!btn)return;
        if(on){
            btn.innerHTML='<span style="font-size:1.15rem">🔴</span><span>يستمع... تكلم الآن</span>';
            btn.style.borderColor='#ef4444';btn.style.color='#fca5a5';
        }else{
            btn.innerHTML=origText;
            btn.style.borderColor='#8b5cf6';btn.style.color='#c4b5fd';
        }
    }
    r.onstart=()=>setListening(true);
    r.onend=()=>setListening(false);
    r.onerror=()=>{setListening(false);toast('⚠️ لم يتم التعرف على الصوت — حاول مجدداً','error');};
    r.onresult=(e)=>{const txt=e.results[0][0].transcript||'';console.log('🎙️ Chrome قال:',txt);toast(`🎙️ سمع: "${txt}"`,'info');_applyHomeVoice(txt);};
    r.start();
};

/* تحويل الأعداد المكتوبة بكلمات إلى أرقام (عربي + درجة جزائرية) */
function _wordToNum(txt){
    /* نفصل "و" المُلصقة بأرقام أو وحيدة بين كلمات (‌\bو\b لا يعمل مع عربي) */
    const T=_parseArabicNum(txt)
        .replace(/و(\d)/g,' $1')   /* و4  →  4  */
        .replace(/(\d)و/g,'$1 ')   /* 4و  →  4  */
        .replace(/\s+و\s+|\sو$|^و\s/g,' ');
    const W={
        'صفر':0,'واحد':1,'وحدة':1,'اثنين':2,'اثنان':2,'جوج':2,'ثلاثة':3,'ثلاث':3,
        'أربعة':4,'أربع':4,'خمسة':5,'خمس':5,'ستة':6,'ست':6,'سبعة':7,'سبع':7,
        'ثمانية':8,'ثماني':8,'تسعة':9,'تسع':9,
        'عشرة':10,'عشر':10,
        'عشرين':20,'ثلاثين':30,'أربعين':40,'خمسين':50,
        'ستين':60,'سبعين':70,'ثمانين':80,'تسعين':90,
        'مية':100,'مئة':100,'مائة':100,
        'ميتين':200,'مئتين':200,'مئتان':200,'ويتين':200,'مياتين':200,'ميتان':200,
        'ثلاثمية':300,'ثلاثمائة':300,'ثلثمية':300,
        'أربعمية':400,'أربعمائة':400,'ربعمية':400,
        'خمسمية':500,'خمسمائة':500,
        'ستمية':600,'ستمائة':600,
        'سبعمية':700,'سبعمائة':700,
        'ثمانمية':800,'ثمانمائة':800,
        'تسعمية':900,'تسعمائة':900,
        'ألف':1000,'آلاف':1000,'الف':1000,
        /* كيلو = مضاعف ×1000 مثل ألف */
        'كيلو':1000,'كيلوغرام':1000,'كغ':1000,
        'مليون':1000000,'مليار':1000000000
    };
    /* نقرأ التوكنات بالترتيب — كل توكن قد يكون رقماً أو كلمة */
    let total=0,cur=0;
    const tokens=T.split(/\s+/).filter(Boolean);
    for(const w of tokens){
        /* رقم مباشر (Chrome غالباً يعيد الأعداد الكبيرة بالأرقام) */
        const dv=parseFloat(w.replace(',','.'));
        if(!isNaN(dv)&&/^\d/.test(w)){
            /* إن كان cur مُجمَّع (مثل ميتين) نعطيه الرقم المباشر كمضاعف */
            if(cur>0)cur+=dv; else cur=dv;
            continue;
        }
        const v=W[w];
        if(v===undefined)continue;
        if(v===1000){
            /* ألف: تضاعف cur أو تبدأ من 1 */
            cur=cur===0?1000:cur*1000;
        }else if(v>=1000000){
            /* مليون/مليار: cur×مقياس → يُضاف لـtotal */
            if(cur===0)cur=1;
            cur*=v;total+=cur;cur=0;
        }else{
            cur+=v;
        }
    }
    total+=cur;
    return total>0?total:null;
}

/* يصحّح اسم الزبون المنطوق بمقارنته مع دفتر الأسماء في VA */
function _normCust(spoken){
    if(!spoken||!window.VA?.matchName)return spoken;
    const res=VA.matchName(spoken);
    if(res.ok&&res.name!==spoken){
        toast(`🔁 صُحِّح الاسم: "${spoken}" ← "${res.name}"`,'info');
        return res.name;
    }
    return spoken;
}
/* ═══════════ حصيلة الفترة (تقديرية) — اليوم/الشهر ═══════════ */
function _periodSummary(fromTs,toTs){
    const inR=o=>(o._ts||0)>=fromTs&&(o._ts||0)<=toTs;
    let buyG=0,sellGlocal=0,dubaiUSD=0,dubaiDZD=0,expDZD=0,expUSD=0,shipW=0,dubaiCount=0,buyCount=0;
    (ops||[]).forEach(o=>{
        if(!inR(o))return;
        const a=Number(o.a)||0;
        switch(o.t){
            case 'شراء': buyG+=a; buyCount++; break;
            case 'بيع': sellGlocal+=a; break;
            case 'بيع دبي': dubaiUSD+=a; dubaiDZD+=a*(Number(o.rate)||dollarRate||0); dubaiCount++; break;
            case 'شحن': shipW+=a; break;
            case 'مصاريف': if(o.m==='دولار')expUSD+=a; else expDZD+=a; break;
        }
    });
    const expUSDtoDZD=expUSD*(dollarRate||0);
    const net=(dubaiDZD+sellGlocal)-(buyG+expDZD+expUSDtoDZD);
    return {buyG,sellGlocal,dubaiUSD,dubaiDZD,expDZD,expUSD,expUSDtoDZD,shipW,dubaiCount,buyCount,net};
}
function _dayRange(d){const s=new Date(d);s.setHours(0,0,0,0);const e=new Date(d);e.setHours(23,59,59,999);return [s.getTime(),e.getTime()];}
function _monthRange(d){const s=new Date(d.getFullYear(),d.getMonth(),1,0,0,0,0);const e=new Date(d.getFullYear(),d.getMonth()+1,0,23,59,59,999);return [s.getTime(),e.getTime()];}
window.showPeriodSummary=(scope)=>{
    const now=new Date();
    const [from,to]=scope==='month'?_monthRange(now):_dayRange(now);
    const r=_periodSummary(from,to);
    const lbl=scope==='month'?'هذا الشهر':'اليوم';
    const f0=n=>Math.round(n).toLocaleString('fr-FR');
    let m=document.getElementById('periodSumModal');
    if(!m){m=document.createElement('div');m.id='periodSumModal';m.className='modal-overlay';document.body.appendChild(m);}
    m.innerHTML=`<div class="modal-box" style="max-width:430px">
        <div class="modal-header"><h3 style="font-size:.95rem">📊 حصيلة ${lbl}</h3><button class="close-btn" onclick="closeModal('periodSumModal')">✕</button></div>
        <div style="padding:.9rem;font-family:Tajawal,sans-serif;text-align:right;direction:rtl">
          <table style="width:100%;border-collapse:collapse;font-size:.84rem">
            ${r.dubaiCount?`<tr><td style="padding:.35rem 0">🏙️ مبيعات دبي (${r.dubaiCount})</td><td style="text-align:left;font-weight:800">${f0(r.dubaiDZD)} دج <span style="color:var(--t3);font-size:.74rem">(${f0(r.dubaiUSD)} $)</span></td></tr>`:''}
            ${r.sellGlocal?`<tr><td style="padding:.35rem 0">🟡 مبيعات محلية</td><td style="text-align:left;font-weight:800">${f0(r.sellGlocal)} دج</td></tr>`:''}
            <tr><td style="padding:.35rem 0">🛒 مشتريات الذهب${r.buyCount?` (${r.buyCount})`:''}</td><td style="text-align:left;font-weight:800;color:#dc2626">− ${f0(r.buyG)} دج</td></tr>
            ${(r.expDZD||r.expUSD)?`<tr><td style="padding:.35rem 0">💸 مصاريف</td><td style="text-align:left;font-weight:800;color:#dc2626">− ${f0(r.expDZD+r.expUSDtoDZD)} دج</td></tr>`:''}
            ${r.shipW?`<tr><td style="padding:.35rem 0;color:var(--t3)">🚢 وزن مشحون</td><td style="text-align:left;color:var(--t3)">${fmt(r.shipW,2)} غ</td></tr>`:''}
            <tr><td colspan="2"><hr style="border:none;border-top:1px solid var(--border);margin:.45rem 0"></td></tr>
            <tr><td style="padding:.35rem 0;font-weight:800">📊 صافي تقديري</td><td style="text-align:left;font-weight:900;font-size:1.05rem;color:${r.net>=0?'#16a34a':'#dc2626'}">${f0(r.net)} دج</td></tr>
          </table>
          <div style="font-size:.66rem;color:var(--t3);margin-top:.7rem;line-height:1.6">⚠️ رقم تقديري يجمع حركات ${lbl} فقط. قد يتأثّر إن اشتريت في فترة وبِعت في أخرى — الشهري أدقّ من اليومي. مبيعات دبي محوّلة بسعر صرف كل فاتورة وقت بيعها.</div>
        </div></div>`;
    m.classList.add('active');
};

function _applyHomeVoice(rawTxt){
    const txt=_parseArabicNum(rawTxt);

    /* ══════════════════════════════════════════════════════
       📊  الفائدة/الحصيلة — يومية أو شهرية
       أمثلة: "الفائدة اليوم" · "حصيلة الشهر" · "كم ربحت اليوم"
    ══════════════════════════════════════════════════════ */
    if(/(فايده|حصيله|ربح|ارباح|مربوح|الربح)/.test(txt.replace(/[إأآٱ]/g,'ا').replace(/[ؤئ]/g,'ي').replace(/ء/g,'').replace(/ى/g,'ي').replace(/ة/g,'ه'))||/مد ?لي الفا/.test(txt)){
        const _nt=txt.replace(/ة/g,'ه');
        const isMonth=/(شهر|شهري)/.test(_nt)||/مد ?لي الفا/.test(txt);
        if(isMonth)showMonthlyProfit(); else showPeriodSummary('day');
        return;
    }

    /* ══════════════════════════════════════════════════════
       🚢  شحن — مثال: "شحن 4004 سعر 3.1 مكتب خليل"
    ══════════════════════════════════════════════════════ */
    if(/^شحن|^ارسل|^أرسل|^بعثت\b|شحنة/.test(txt)){
        /* الوزن: أول رقم في الجملة */
        const allNums=(txt.match(/\d+(?:[.,]\d+)?/g)||[]).map(n=>parseFloat(n.replace(',','.')));
        const weight=allNums[0]||null;
        /* السعر: الرقم بعد كلمة "سعر" */
        let price=0;
        const sM=txt.match(/سعر\s*(\d+(?:[.,]\d+)?)/);
        if(sM)price=parseFloat(sM[1].replace(',','.'));
        /* المكتب: النص بعد "مكتب" أو ما تبقى بعد حذف الكلمات المعروفة */
        let office='';
        const oM=txt.match(/مكتب\s+([\u0600-\u06FF][^\d\n]*?)(?:\s*\d|$)/);
        if(oM)office=oM[1].trim();
        if(!office){
            office=txt.replace(/شحن|ارسل|أرسل|سعر/g,'')
                       .replace(/\d+(?:[.,]\d+)?/g,'')
                       .replace(/\s+/g,' ').trim();
        }
        if(!weight)return toast('⚠️ لم أفهم الوزن — قل: شحن 4000 سعر 3.1 مكتب خليل','error');
        if(!office)return toast('⚠️ لم أفهم اسم المكتب','error');
        openShipping();
        setTimeout(()=>{
            document.getElementById('shipWeight').value=weight;
            document.getElementById('shipPrice').value=price||'';
            document.getElementById('shipOffice').value=office;
            toast(`🚢 شحن ${weight} غ — سعر ${price} — مكتب ${office} | اضغط حفظ للتأكيد`,'info');
        },400);
        return;
    }

    /* ══════════════════════════════════════════════════════
       🛍️  بيع / شراء سلعة (نقبل أيضاً كلمة دولار للتوافق مع العادة)
       مثال بيع : "بيع سلعة خاتم 150000"
       مثال شراء: "شراء سلعة سلسلة 500000"
    ══════════════════════════════════════════════════════ */
    const isBuyDoll =/(?:شراء|اشتريت|اشتري|جبت|جيبي)\s+(?:سلعة|دولار)/.test(txt);
    const isSellDoll=/(?:بيع|بعت|بيعت)\s+(?:سلعة|دولار)/.test(txt);
    if(isBuyDoll||isSellDoll){
        /* السعر: آخر رقم في الجملة */
        const amNums=(txt.match(/\d+(?:[.,]\d+)?/g)||[]).map(n=>parseFloat(n.replace(',','.')));
        const amount=amNums.length?amNums[amNums.length-1]:null;
        /* اسم السلعة: النص العربي بين "سلعة/دولار" وأول رقم */
        let gname='';
        const gPos=txt.search(/سلعة|دولار/);
        if(gPos>-1){
            const afterKw=txt.slice(gPos+5).trim();
            const cM=afterKw.match(/^([\u0600-\u06FF][^\d]*?)(?=\d)/);
            if(cM)gname=cM[1].replace(/سعر|شراء|بيع|من|إلى/g,'').trim();
        }
        if(!gname||!amount)
            return toast('⚠️ قل مثلاً: بيع سلعة خاتم 150000','error');
        openDollar(isBuyDoll?'buy':'sell');
        setTimeout(()=>{
            const row=document.querySelector('#goodsRows .g-row');
            if(row){
                row.querySelector('.g-n').value=gname;
                const pEl=row.querySelector('.g-p'); pEl.value=String(amount); liveNum(pEl);
                _gRowsChanged();
            }
            toast(`🛍️ ${isBuyDoll?'شراء':'بيع'} سلعة — ${gname}: ${fmt(amount,0)} دج | اضغط حفظ للتأكيد`,'info');
        },420);
        return;
    }

    /* ── اتجاه العملية (أخذ / إعطاء) ── */
    const giveRe=/أعطيت|سلّمت|سلمت|دفعت|أدفعت|وزّعت|أخذ|اخذ|خذ|ياخذ|يأخذ|آخذ/;
    const recvRe=/دفع|سلّم|سلم|أعطى|أعطا|أرسل|ارسل|جاب|ودع|أودع/;
    let action=giveRe.test(txt)?'give':recvRe.test(txt)?'receive':null;
    if(!action)action='receive'; /* افتراضي */
    /* ── نوع المعدن ── */
    const typeMap=[
        /* لانقو / لانكو / لانجو / لينجو / لانغو + langou/lango/lanjo (نطق STT) */
        {re:/ل[اي]?ن[قكغجءأ][وى]|لن[قكغجء][وى]|لانق|لانك|لانجو|لينجو|لانغو|langou?|lanjo|lanko|langu|lingot|سبيكة|سبائك|ذهب.?24|عيار.?ألف|عيار.?1000/i,val:'ذهب 24'},
        /* طرونط / سات طرونط / sept trente = كلها تعني ذهب 730 */
        {re:/مكسر|730|ذهب.?730|ذهب.?مكسر|طرونط|ترونط|ترونت|tront|trente|سبعمية.?ثلاثين/i,val:'ذهب 730'},
        {re:/دولار|دلار|\$/,val:'دولار'},
        {re:/دينار|دج|فلوس/,val:'دينار'},
        {re:/ذهب/,val:'ذهب 730'},
    ];
    let metal='دينار';
    for(const{re,val}of typeMap){if(re.test(txt)){metal=val;break;}}
    /* ── المبلغ ── */
    const amount=_wordToNum(txt);
    /* ── اسم الزبون ── */
    /* جملة من نوع: "[اسم] دفع X" أو "دفعت/سلّمت [اسم] X" */
    let customer='';
    const custBefore=txt.match(/^([\u0600-\u06FF ]+?)\s+(?:دفع|سلّم|سلم|أعطى|أعطا|أرسل|جاب|ودع|أخذ|اخذ|خذ|ياخذ|يأخذ)/);
    const custAfter=txt.match(/(?:أعطيت|سلّمت|سلمت|دفعت|أدفعت)\s+([\u0600-\u06FF ]+?)\s+\d/);
    if(custBefore) customer=custBefore[1].trim();
    else if(custAfter) customer=custAfter[1].trim();
    /* تنظيف الكلمات غير الاسمية */
    const stripWords=/\b(دينار|ذهب|دولار|لانقو|لينقو|لانجو|لينجو|لانغو|مكسر|سبيكة|كيلو|فلوس|دج)\b/g;
    customer=customer.replace(stripWords,'').replace(/\s+/g,' ').trim();
    /* fallback: أول كلمة عربية في النص إن لم نجد */
    if(!customer){
        const firstWord=txt.match(/^([\u0600-\u06FF]+)/);
        if(firstWord)customer=firstWord[1];
    }
    /* تصحيح الاسم من دفتر الأسماء */
    customer=_normCust(customer);
    if(!customer||!amount){
        return toast(`⚠️ لم أفهم جيداً: "${rawTxt}" — قل مثلاً: عثمان دفع 5000 دينار`,'error');
    }
    /* ── فتح المودال وملء الحقول ── */
    openGiveTake(action);
    setTimeout(()=>{
        document.getElementById('gtCustomer').value=customer;
        document.getElementById('gtMetal').value=metal;
        liveSet('gtAmount',amount);
        showGTBalance&&showGTBalance();
        window.toggleGTKarat&&window.toggleGTKarat();  /* يضبط التسمية والعرض */
        toast(`✅ ${action==='give'?'تسليم':'استلام'} — ${customer}: ${amount.toLocaleString('ar-DZ')} ${metal}`,'info');
    },420);
}
/* ═══════════ EXPORT / IMPORT — مُعرَّف في firebase.js ═══════════ */
/* ═══════════ 📲 النسخ الاحتياطي التلقائي إلى تلغرام ═══════════ */
window._tgCfg=()=>({
    token:(localStorage.getItem('gp_tg_token')||'').trim(),
    chat:(localStorage.getItem('gp_tg_chat')||'').trim(),
    auto:localStorage.getItem('gp_tg_auto')==='1'
});
/* تعبئة حقول الإعدادات من التخزين */
window.tgLoadToSettings=()=>{
    const c=_tgCfg();
    const t=document.getElementById('tgToken'); if(t)t.value=c.token;
    const ch=document.getElementById('tgChat'); if(ch)ch.value=c.chat;
    const a=document.getElementById('tgAuto'); if(a)a.checked=c.auto;
};
/* حفظ إعدادات تلغرام من الحقول */
window.tgSaveFromSettings=()=>{
    try{
        localStorage.setItem('gp_tg_token',(document.getElementById('tgToken')?.value||'').trim());
        localStorage.setItem('gp_tg_chat',(document.getElementById('tgChat')?.value||'').trim());
        localStorage.setItem('gp_tg_auto',document.getElementById('tgAuto')?.checked?'1':'0');
        toast('✅ حُفظت إعدادات تلغرام','success');
    }catch(e){ toast('⚠️ تعذّر الحفظ','error'); }
};
/* بناء النسخة المشفّرة كـ Blob */
window._tgBuildBlob=()=>{
    const out=(typeof _encryptBackup==='function')
        ? _encryptBackup({events:_allEvents,_exported:Date.now(),_user:_currentUser})
        : JSON.stringify({events:(typeof _allEvents!=='undefined'?_allEvents:[])});
    return new Blob([out],{type:'application/json'});
};
/* إرسال النسخة إلى تلغرام عبر Bot API (من متصفّح المستخدم مباشرة) */
window.sendBackupToTelegram=async(silent)=>{
    const {token,chat}=_tgCfg();
    if(!token||!chat){ if(!silent)toast('⚠️ أدخل توكن البوت و Chat ID واحفظ أولاً','error'); return false; }
    try{
        if(!silent)toast('⏳ جاري الإرسال إلى تلغرام...','info');
        const blob=_tgBuildBlob();
        const n=(typeof _allEvents!=='undefined'?_allEvents.length:0);
        const fname=`GoldPro_${_currentUser}_${new Date().toISOString().slice(0,10)}.json`;
        const fd=new FormData();
        fd.append('chat_id',chat);
        fd.append('caption',`🔒 نسخة GoldPro — ${_currentUser}\n📅 ${new Date().toLocaleString('fr-FR')}\n📊 ${n} عملية`);
        fd.append('document',blob,fname);
        const r=await fetch(`https://api.telegram.org/bot${token}/sendDocument`,{method:'POST',body:fd});
        const j=await r.json();
        if(j&&j.ok){ if(!silent)toast('✅ أُرسلت النسخة إلى تلغرام','success'); return true; }
        if(!silent)toast('⚠️ فشل: '+((j&&j.description)||'تحقق من التوكن و Chat ID'),'error');
        return false;
    }catch(e){ if(!silent)toast('⚠️ خطأ في الاتصال بتلغرام','error'); return false; }
};
/* جلب Chat ID تلقائياً من آخر رسالة وصلت للبوت */
window.tgFetchChatId=async()=>{
    const token=(document.getElementById('tgToken')?.value||'').trim();
    if(!token)return toast('أدخل التوكن أولاً','error');
    toast('⏳ جاري البحث... (تأكد أنك أرسلت رسالة للبوت)','info');
    try{
        const r=await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
        const j=await r.json();
        if(j&&j.ok&&j.result&&j.result.length){
            for(let i=j.result.length-1;i>=0;i--){
                const u=j.result[i];
                const id=(u.message&&u.message.chat&&u.message.chat.id)||(u.channel_post&&u.channel_post.chat&&u.channel_post.chat.id);
                if(id){ const e=document.getElementById('tgChat'); if(e)e.value=id; toast('✅ Chat ID: '+id+' — اضغط حفظ','success'); return; }
            }
        }
        toast('⚠️ لم أجد رسالة — أرسل رسالة للبوت أولاً ثم أعد المحاولة','error');
    }catch(e){ toast('⚠️ خطأ — تحقّق من التوكن','error'); }
};
/* إرسال تلقائي مُخفَّض (debounce) — يُستدعى من emitEvent بعد كل عملية */
window._tgAutoSend=()=>{
    const c=_tgCfg();
    if(!c.auto||!c.token||!c.chat)return;
    clearTimeout(window._tgTimer);
    window._tgTimer=setTimeout(()=>{ sendBackupToTelegram(true); },25000);  /* 25ث بعد آخر تغيير */
};
/* exportData و importData مُعرَّفتان في firebase.js وتعملان على متجر الأحداث */
/* ═══════════ DARK MODE ═══════════ */
function applyDark(){
    document.body.classList.toggle('dark',darkMode);
    document.getElementById('darkBtn').innerHTML=darkMode?'<i class="fas fa-sun"></i>':'<i class="fas fa-moon"></i>';
}
function toggleDark(){darkMode=!darkMode;applyDark();save()}
function toggleFullscreen(){
    const btn=document.getElementById('fsBtn');
    if(!document.fullscreenElement){
        document.documentElement.requestFullscreen().catch(()=>{});
        if(btn)btn.innerHTML='<i class="fas fa-compress"></i>';
    }else{
        document.exitFullscreen().catch(()=>{});
        if(btn)btn.innerHTML='<i class="fas fa-expand"></i>';
    }
}
document.addEventListener('fullscreenchange',()=>{
    const btn=document.getElementById('fsBtn');
    if(btn)btn.innerHTML=document.fullscreenElement
        ?'<i class="fas fa-compress"></i>'
        :'<i class="fas fa-expand"></i>';
});

/* ═══════════ 🖥️ وضع الكشك (Kiosk) — ملء الشاشة الدائم على الحاسوب ═══════════ */
window._kioskOn=(()=>{try{return localStorage.getItem('gp_kiosk')==='1';}catch(e){return false;}})();
function _isDesktopDev(){ return !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''); }
function _enterFs(){ try{ if(document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{}); }catch(e){} }
function _updKioskUI(){
    const b=document.getElementById('kioskToggleBtn'); if(!b)return;
    b.innerHTML=window._kioskOn?'🖥️ وضع الكشك: مُفعّل ✓':'🖥️ وضع الكشك: متوقّف';
    b.style.background=window._kioskOn?'rgba(22,163,74,.12)':'transparent';
    b.style.borderColor=window._kioskOn?'#16a34a':'var(--border)';
    b.style.color=window._kioskOn?'#16a34a':'var(--t2)';
}
window._updKioskUI=_updKioskUI;
window.toggleKiosk=function(){
    window._kioskOn=!window._kioskOn;
    try{localStorage.setItem('gp_kiosk',window._kioskOn?'1':'0');}catch(e){}
    _updKioskUI();
    if(window._kioskOn){ _enterFs(); if(window.toast)toast('🖥️ وضع الكشك مُفعّل — ملء الشاشة'); }
    else{ try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}catch(e){} if(window.toast)toast('أُلغي وضع الكشك'); }
};
(function(){
    function arm(){
        _updKioskUI();
        if(!window._kioskOn||!_isDesktopDev())return;
        /* ملء الشاشة يتطلّب تفاعلاً: ادخله عند أوّل نقرة/ضغطة */
        const once=()=>{ _enterFs(); window.removeEventListener('pointerdown',once); window.removeEventListener('keydown',once); };
        window.addEventListener('pointerdown',once); window.addEventListener('keydown',once);
        /* كشك دائم: إن خرج المستخدم، أعد الدخول عند أوّل تفاعل تالٍ (زر الإعدادات يُطفئه) */
        document.addEventListener('fullscreenchange',()=>{
            if(window._kioskOn&&_isDesktopDev()&&!document.fullscreenElement){
                const re=()=>{ if(window._kioskOn&&!document.fullscreenElement)_enterFs(); window.removeEventListener('pointerdown',re); };
                window.addEventListener('pointerdown',re,{once:true});
            }
        });
    }
    if(document.readyState!=='loading') arm(); else document.addEventListener('DOMContentLoaded',arm);
    setTimeout(_updKioskUI,700);
})();

/* ═══════════ SETTINGS ═══════════ */
function openSettings(){
    document.getElementById('settingGoldPrice').value=goldPrice;
    /* 🔒 عزل الموظف: أخفِ إعدادات الأدمين مباشرةً (لا نعتمد على CSS وحده) */
    const _isEmp=window._userRole==='employee';
    const _adminSec=document.getElementById('adminOnlySettings');
    if(_adminSec)_adminSec.style.display=_isEmp?'none':'';
    /* لوحة الأدمن */
    const isAdmin=!_isEmp&&window._userRole!=='partner'&&_usersCache[_currentUser]?.isAdmin;
    const ap=document.getElementById('adminPanel');
    if(ap)ap.style.display=isAdmin?'block':'none';
    if(isAdmin)renderUsersList();
    if(!_isEmp){ renderGoodsNamesList(); if(typeof renderGoodsCodesList==='function')renderGoodsCodesList(); renderPortalCustList(); }
    document.getElementById('settingsModal').classList.add('active');
    const _vb=document.getElementById('appVerBadge'); if(_vb)_vb.textContent='النسخة: '+(window.APP_VERSION||'؟');
    if(window.tgLoadToSettings)tgLoadToSettings();   /* تعبئة حقول تلغرام */
    /* حمّل كاش زبائن بوابة هذا المحل إن لم يصل من السحابة بعد (بلا دوس على الأحدث) */
    if(window._loadPortalLocal && !Object.keys(window._portalCust||{}).length)_loadPortalLocal();
    if(!_isEmp)setTimeout(()=>{const e=document.getElementById('settingGoldPrice');if(e)e.focus();},320);
}
function saveSettings(){
    const gp=parseFloat(document.getElementById('settingGoldPrice').value);
    if(!isNaN(gp)&&gp>0)goldPrice=gp;
    closeModal('settingsModal');updAll();save();toast('✅ تم حفظ الإعدادات');
}

/* ═══════════ OPENING BALANCES (مرة واحدة فقط) ═══════════ */
const _LIQ_USED_KEY_BASE='gp12_liq_set';
/* مفتاح منفصل لكل موظف كي تكون أرصدته الافتتاحية لمرة واحدة مستقلة عن الأدمين */
function _liqUsedKey(){ return window._userRole==='employee'?(_LIQ_USED_KEY_BASE+'_emp_'+(window._currentUser||'')):_LIQ_USED_KEY_BASE; }
/* ── سلعة الكوفر الافتتاحية بالتفصيل ── */
window._addLiqGoodsRow=(vals)=>{
    const box=document.getElementById('liqGoodsRows');
    if(!box||box.children.length>=30)return;
    const div=document.createElement('div');
    div.className='lg-row';
    div.style.cssText='display:flex;gap:.35rem';
    div.innerHTML=`
        <select class="lg-n" style="flex:1.4;margin:0;min-width:0">${typeof _goodsOptions==='function'?_goodsOptions(vals&&vals.n?String(vals.n):''):'<option value="">السلعة…</option>'}</select>
        <input type="text" inputmode="decimal" class="lg-w" placeholder="⚖️ الميزان" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:right">
        <input type="text" inputmode="decimal" class="lg-k" placeholder="🏷️ العيار" dir="ltr" style="flex:.8;margin:0;min-width:0;text-align:right">
        <input type="text" inputmode="decimal" class="lg-f" placeholder="💰 أجرة" dir="ltr" style="flex:.8;margin:0;min-width:0;text-align:right" title="الأجرة دج/غ (اختياري)">`;
    div.querySelector('select.lg-n').addEventListener('change',function(){_handleGoodsSelect(this);_liqGoodsChanged();});
    div.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{liveNum(inp);_liqGoodsChanged();}));
    box.appendChild(div);
};
function _liqGoodsChanged(){
    const box=document.getElementById('liqGoodsRows'); if(!box)return;
    const last=box.lastElementChild;
    const gv=(r,c)=>{const el=r.querySelector(c);return el?el.value.trim():'';};
    if(last&&(gv(last,'.lg-n')||gv(last,'.lg-w')||gv(last,'.lg-k')))window._addLiqGoodsRow();
}
window._readLiqGoods=()=>{
    const items=[];
    document.querySelectorAll('#liqGoodsRows .lg-row').forEach(row=>{
        const gv=c=>{const el=row.querySelector(c);return el?el.value.trim():'';};
        const gn=c=>{const el=row.querySelector(c);return el?(parseFloat(el.value.replace(/\s/g,'').replace(/,/g,'.'))||0):0;};
        const n=gv('.lg-n'),w=gn('.lg-w'),k=gn('.lg-k'),p=gn('.lg-f');
        if(n&&w>0&&k>0)items.push({n,w,k,p,eq:Math.round(w*k/705*1000)/1000});
    });
    return items;
};
let _liqDebtCnt=0;
let _liq730Cnt=0;
window._add730BarRow=(w,k)=>{
    _liq730Cnt++; const i=_liq730Cnt;
    const box=document.getElementById('liq730Bars'); if(!box)return;
    const row=document.createElement('div'); row.id='liq730Row_'+i;
    row.style.cssText='display:flex;gap:.35rem;margin-bottom:.3rem;align-items:center';
    row.innerHTML=`
        <input type="text" inputmode="decimal" id="liq730W_${i}" placeholder="الوزن (غ)" value="${w!=null?w:''}" dir="ltr" oninput="liveNum(this)"
            style="flex:2;padding:.4rem;border-radius:7px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.74rem;font-weight:800;text-align:right">
        <input type="text" inputmode="numeric" id="liq730K_${i}" placeholder="العيار" value="${k!=null?k:730}" dir="ltr"
            style="flex:1;padding:.4rem;border-radius:7px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.74rem;font-weight:800;text-align:center">
        <button type="button" onclick="document.getElementById('liq730Row_${i}').remove()"
            style="border:none;background:transparent;color:var(--rd);cursor:pointer;font-size:.9rem;padding:.1rem .3rem">🗑️</button>`;
    box.appendChild(row);
    const wEl=document.getElementById('liq730W_'+i); if(wEl)wEl.focus();
};

window.openLiqEdit=()=>{
    const _me=window._currentUser, _isEmp=window._userRole==='employee';
    /* ♾️ النافذة تعمل دائماً — كل اعتماد يُضاف للأرصدة (لا قيد مرة واحدة) */
    /* تصفير الحقول */
    ['liqDinar'].forEach(id=>{
        const el=document.getElementById(id);if(el)el.value='';
    });
    /* أسطر سلعة الكوفر بالتفصيل (إضافة تلقائية) */
    const lg=document.getElementById('liqGoodsRows'); if(lg)lg.innerHTML='';
    /* أسطر السبائك */
    const lb=document.getElementById('liq730Bars'); if(lb)lb.innerHTML='';
    /* 👤 الموظف: يدخل الكوفر والزبائن فقط — بلا سلعة ولا سبائك */
    const _goodsSec=document.getElementById('liqGoodsSection');
    if(_goodsSec)_goodsSec.style.display=_isEmp?'none':'';
    const _barsSec=document.getElementById('liqBarsSection');
    if(_barsSec)_barsSec.style.display=_isEmp?'none':'';
    if(!_isEmp){ window._addLiqGoodsRow(); window._add730BarRow(); }
    /* تصفير جدول الديون وإضافة صف أول */
    _liqDebtCnt=0;
    const tbody=document.getElementById('liqDebtRows');
    if(tbody)tbody.innerHTML='';
    _addLiqDebtRow();
    document.getElementById('liqModal').classList.add('active');
    setTimeout(()=>document.getElementById('liqDinar').focus(),320);
};

window._addLiqDebtRow=()=>{
    _liqDebtCnt++;
    const i=_liqDebtCnt;
    const tbody=document.getElementById('liqDebtRows');
    if(!tbody)return;
    const tr=document.createElement('tr');
    tr.id='liqRow_'+i;
    tr.style.cssText='border-bottom:1px solid var(--brd)';
    tr.innerHTML=`
        <td style="padding:.25rem .3rem">
            <input type="text" id="liqDC_${i}" placeholder="اسم الزبون"
                style="width:100%;min-width:80px;padding:.3rem .4rem;border-radius:6px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.72rem;font-weight:700">
        </td>
        <td style="padding:.25rem .3rem">
            <select id="liqDK_${i}"
                style="width:100%;min-width:64px;padding:.3rem .2rem;border-radius:6px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.7rem;font-weight:700">
                <option value="market">🏪 سوق</option>
                <option value="workshop">🔧 ورشة</option>
            </select>
        </td>
        <td style="padding:.25rem .3rem">
            <input type="text" inputmode="decimal" id="liqDDin_${i}" placeholder="± 0" dir="ltr"
                style="width:100%;min-width:70px;padding:.3rem .4rem;border-radius:6px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.72rem;font-weight:700;text-align:right"
                oninput="liveNum(this)">
        </td>
        <td style="padding:.25rem .3rem">
            <input type="text" inputmode="decimal" id="liqDGd_${i}" placeholder="± 0 غ" dir="ltr"
                style="width:100%;min-width:70px;padding:.3rem .4rem;border-radius:6px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.72rem;font-weight:700;text-align:right"
                oninput="liveNum(this)">
        </td>
        <td style="padding:.25rem;text-align:center">
            <button onclick="document.getElementById('liqRow_${i}').remove()"
                style="border:none;background:transparent;color:var(--rd);cursor:pointer;font-size:.85rem">🗑️</button>
        </td>`;
    tbody.appendChild(tr);
}

window.confirmLiqEdit=()=>{
    /* ♾️ لا قيد مرة واحدة — كل اعتماد يُضاف */
    const dinar  = readNum('liqDinar');
    /* 🛍️ سلعة الكوفر بالتفصيل (اسم + ميزان + عيار) — تدخل المخزون */
    const goodsItems=_readLiqGoods();
    const dollar = Math.round(goodsItems.reduce((s,it)=>s+it.eq,0)*1000)/1000; /* مكافئ 705 إجمالي */
    /* 🧱 سبائك المخزون (وزن + عيار) — تدخل مخزون 705 */
    const bars730=[];
    document.querySelectorAll('#liq730Bars > div').forEach(row=>{
        const wEl=row.querySelector('[id^="liq730W_"]'), kEl=row.querySelector('[id^="liq730K_"]');
        const w=wEl?(parseFloat((wEl.value||'').replace(/\s/g,'').replace(/,/g,'.'))||0):0;
        const k=kEl?(parseFloat((kEl.value||'').replace(/\s/g,'').replace(/,/g,'.'))||730):730;
        if(w>0&&k>0)bars730.push({w,k});
    });
    const g730v=0;

    /* ديون الزبائن: دينار ± وسلعة (705) ± موقّعة مباشرة + النوع (ورشة/سوق) */
    const debtRows=[];
    const custKinds={};
    document.querySelectorAll('#liqDebtRows tr[id^="liqRow_"]').forEach(tr=>{
        const i=tr.id.replace('liqRow_','');
        const c=(document.getElementById('liqDC_'+i)?.value||'').trim();
        if(!c)return;
        const kind=document.getElementById('liqDK_'+i)?.value||'market';
        custKinds[c]=kind;
        const _emp=window._userRole==='employee'?_currentUser:null;
        const din=readNum('liqDDin_'+i);
        const gd =readNum('liqDGd_'+i);
        if(din)debtRows.push({c,type:'دينار',amt:din,dir:'لنا',kind,empOwner:_emp});   /* الإشارة في القيمة نفسها */
        if(gd) debtRows.push({c,type:'دولار',amt:gd, dir:'لنا',kind,empOwner:_emp});
    });

    const sumLines=[];
    if(dinar !==0&&!isNaN(dinar)&&dinar) sumLines.push(`💵 دينار: ${fmt(dinar,0)} دج`);
    if(goodsItems.length){
        sumLines.push(`🛍️ سلعة الكوفر (${goodsItems.length}):`);
        goodsItems.forEach(it=>sumLines.push(`  • ${it.n}: ${fmt(it.w,2)} غ عيار ${fmt(it.k,0)}${it.p?' · أجرة '+fmt(it.p,0)+' دج/غ':''} → ${fmt(it.eq,2)} غ (705)`));
        sumLines.push(`  = المجموع بالمكافئ: ${fmt(dollar,2)} غ (705)`);
    }
    if(debtRows.length){
        sumLines.push('');sumLines.push('ديون الزبائن:');
        debtRows.forEach(r=>sumLines.push(
            `  ${r.amt>=0?'🟢':'🔴'} ${r.c}: ${fmt(r.amt,2)} ${r.type==='دولار'?'غ سلعة (705)':'دج'}`
        ));
    }
    if(bars730.length){
        sumLines.push('');sumLines.push(`🧱 سبائك المخزون (${bars730.length}):`);
        bars730.forEach(b=>sumLines.push(`  • ${fmt(b.w,2)} غ عيار ${fmt(b.k,0)} → ${fmt(b.w*b.k/705,2)} غ (705)`));
    }
    if(!sumLines.length) return toast('أدخل رصيداً أو ديناً واحداً على الأقل','error');
    if(!confirm(`سيتم إضافة الأرصدة التالية:\n\n${sumLines.join('\n')}\n\nهل أنت متأكد؟`))return;

    const dt=new Date().toLocaleDateString('fr-FR');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const barsAdd=[];
    const dispBars={};
    bars730.forEach(b=>{
        const bid=uid();
        barsAdd.push({id:bid,pool:'730',w:b.w,k:b.k});
        dispBars[bid]={desc:'رصيد افتتاحي',dt,src:'افتتاحي'};
    });
    emitEvent('OPENING',
        {dinar,dollar,g730v,debtRows,barsAdd,goodsItems,goldPrice},
        {
            bars:Object.keys(dispBars).length?dispBars:undefined,
            op:{c:'النظام',t:'رصيد افتتاحي',m:'متعدد',a:dinar||dollar||g730v,
                _ts:Date.now(),dt:nowStr}
        }
    );

    /* ♾️ لا نُخفي الأزرار ولا نضع قيد المرة الواحدة — النافذة تعمل دائماً */
    closeModal('liqModal');
    toast(`✅ أُضيفت الأرصدة${debtRows.length?' مع '+debtRows.length+' دين':''}${bars730.length?' و '+bars730.length+' سبيكة':''}`);
};

/* ═══════════ BALANCE ═══════════ */
function syncBal(){
    /* 👤 رصيد الأدمين = سبائكه فقط (سبائك الموظفين لها بطاقة لاقوبال منفصلة) */
    const adminBars24=g24.filter(b=>!b.empOwner);
    const adminBars730=g730.filter(b=>!b.empOwner);
    B['ذهب 24'] =adminBars24.reduce((s,b)=>s+(b.w||0),0);
    /* المخزون 730 = مجموع (وزن × عيار ÷ 730) لكل قطعة (بلا سبائك الموظفين) */
    B['ذهب 730']=adminBars730.reduce((s,b)=>s+(b.w||0)*((b.k||730)/730),0);
}
function _netBuckets(){
    /* 👤 حسابات الأدمين المالية تستثني ديون الموظفين (لها لاقوبال منفصل) */
    const _ad=debts.filter(d=>!d.empOwner);
    const d_din =_ad.reduce((s,d)=>d.type==='دينار'  ?s+(d.a||0):s,0);
    const d_dol =_ad.reduce((s,d)=>d.type==='دولار'  ?s+(d.a||0):s,0);  /* ديون السلعة (غ 705) */
    const d_730 =_ad.reduce((s,d)=>d.type==='ذهب 730'?s+(d.a||0):s,0);  /* بمكافئ 730 */
    const d_24  =_ad.reduce((s,d)=>d.type==='ذهب 24' ?s+(d.a||0):s,0);  /* بالغرام الخام 24 */

    /* ═══ كل الذهب موحَّد بمكافئ 705 ثم × سعر الذهب ═══
       المكوّنات (كلها بمكافئ 705):
       • السلعة (B.دولار مخزَّنة بالفعل بمكافئ 705)
       • مخزون 705 (B['ذهب 730'] مخزَّن بمكافئ 730 → ×730/705)
       • مخزون 24 (خام 24 → ×1000/705)
       • صافي ديون السلعة (d_dol بمكافئ 705)
       • صافي ديون 24 (خام 24 → ×1000/705)
    */
    const inv705    = B.دولار;                                   /* السلعة */
    const stock705  = (B['ذهب 730']+(B.vg730||0)) * (730/705);   /* مخزون 705 */
    /* مخزون 24 كمكافئ 705 — بعيار كل سبيكة (لا افتراض 1000 للجميع) */
    const stock24_705 = (typeof g24!=='undefined'?g24:[]).reduce((s,b)=>s+(b.w||0)*((b.k||1000)/705),0)
                      + (B.vg24||0)*(1000/705);
    const debtGoods705 = d_dol;                                  /* صافي ديون السلعة */
    const debt24_705   = d_24 * (1000/705);                      /* صافي ديون 24 كمكافئ 705 */
    /* ديون 705/730 القديمة (إن وُجدت) بمكافئ 705 */
    const debt730_705  = d_730 * (730/705);

    const gold705Total = inv705 + stock705 + stock24_705 + debtGoods705 + debt24_705 + debt730_705;
    const goldValue    = gold705Total * goldPrice;               /* × سعر الذهب */

    /* السيولة + صافي ديون الدينار */
    const cashValue    = B.دينار + d_din;

    /* توافق مع العرض القديم للتفاصيل */
    const raw_din  = B.دينار      + d_din;
    const raw_dol  = inv705       + debtGoods705;
    const raw_730  = (B['ذهب 730']+(B.vg730||0)) + d_730;
    const raw_24   = (B['ذهب 24'] +(B.vg24||0))  + d_24;
    return{
        din:cashValue, dol:raw_dol*goldPrice*(1), g730:stock705*goldPrice, g24:stock24_705*goldPrice,
        raw_din, raw_dol, raw_730, raw_24,
        goldValue, cashValue, gold705Total
    };
}
/* 🔥 إجمالي كاصي حي (الخام غير المُذوّب) كوزن 705 */
window._liveKassiTotal=()=>{ let w=0; try{(window._liveKassi||[]).forEach(x=>{if(x&&!x.melted)w+=Number(x.w)||0;});}catch(e){} return Math.round(w*1000)/1000; };
function net(){
    const b=_netBuckets();
    /* مجموع الأصول = (ذهب 705 بدون ترباح + كاصي حي) × سعر الإعدادات + ديون الرصيد + صوارد الكوفر */
    return b.goldValue + (_liveKassiTotal()*goldPrice) + b.cashValue;
}
function getCustBal(c,metal){return debts.filter(d=>d.c===c&&d.type===metal).reduce((s,d)=>s+(d.a||0),0)}

/* ═══════════ UI ═══════════ */
function upd(){
    document.getElementById('dinarBal').innerHTML=fmtDin(B.دينار)+'<small> DZD</small>';
    /* بطاقة 705: القيمة الداخلية مكافئ 730 — نعرضها مكافئ 705 (×730÷705) */
    document.getElementById('g730Bal').innerHTML=fmt((B['ذهب 730']+(B.vg730||0))*(730/705),2)+'<small> غ (705)</small>';
    document.getElementById('g24Bal').innerHTML=fmt(B['ذهب 24']+(B.vg24||0),2)+'<small> g</small>';
    document.getElementById('usdBal').innerHTML=fmt(B.دولار,2)+'<small> غ</small>';
    /* 👁️ إخفاء البطاقات الفارغة (قيمتها ≈ 0) في الصفحة الرئيسية */
    try{
        const _hideIf=(sel,empty)=>{const el=document.querySelector(sel);if(el)el.style.display=empty?'none':'';};
        _hideIf('.bcard-din',  Math.abs(Number(B.دينار)||0)<1);
        _hideIf('.bcard-g730', Math.abs((Number(B['ذهب 730'])||0)+(Number(B.vg730)||0))<0.001);
        _hideIf('.bcard-g24',  Math.abs((Number(B['ذهب 24'])||0)+(Number(B.vg24)||0))<0.001);
        _hideIf('.bcard-dol',  Math.abs(Number(B.دولار)||0)<0.001);
    }catch(e){}
    /* 🔥 بطاقة الكاصي الحي: تظهر فقط إن كان فيه قطع غير مذوّبة */
    try{
        const lk=(window._liveKassi||[]).filter(x=>!x.melted);
        const card=document.getElementById('liveKassiCard');
        if(card){
            const totW=lk.reduce((s,x)=>s+(Number(x.w)||0),0);
            if(lk.length){ card.style.display=''; const b=document.getElementById('liveKassiBal'); if(b)b.innerHTML=fmt(totW,2)+'<small> g</small>'; }
            else card.style.display='none';
        }
    }catch(e){}
    /* 👤 بطاقة لاقوبال: تظهر للأدمين إن كان هناك موظفون */
    try{
        const card=document.getElementById('laGobalCard');
        if(card&&window._userRole!=='employee'&&window._userRole!=='partner'){
            const emps=new Set();
            Object.keys(window._empCoffer||{}).forEach(e=>emps.add(e));
            (debts||[]).forEach(d=>{ if(d.empOwner)emps.add(d.empOwner); });
            (ops||[]).forEach(o=>{ if(o.empOwner)emps.add(o.empOwner); });
            /* 👥 اكتشف الموظفين من سجلّهم أيضاً (يظهرون حتى قبل أي عملية) */
            try{ const _uc=(typeof _usersCache!=='undefined'?_usersCache:{}); Object.keys(_uc).forEach(u=>{ if((_uc[u]||{}).role==='employee')emps.add(u); }); }catch(e){}
            const n=[...emps].filter(Boolean).length;
            if(n>0){ card.style.display=''; const b=document.getElementById('laGobalBal'); if(b)b.innerHTML=n+'<small> موظف</small>'; }
            else card.style.display='none';
        }else if(card)card.style.display='none';
    }catch(e){}
    const _bk=_netBuckets();
    /* ═══ ذهب البيع = إجمالي الذهب بمكافئ 705 ═══
       ديون 705 + ديون 24 محوّلة + سلعة + مخزون 705 + مخزون 24  (كلها في gold705Total)
       + صافي الترباح + كاصي حي (يُحسب كأنه 705) */
    const _gsc=document.getElementById('goldSaleContent');
    if(_gsc){
        const _num=v=>{const n=parseFloat(String(v||'').replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:0;};
        /* صافي الترباح: شراء = +وزن (تملكه للبيع) · بيع = −وزن */
        let _tbNet=0;
        try{ (window._tarbahList||[]).forEach(x=>{ const w=_num(x.weight);
            if(w>0){ if(x.type==='buy')_tbNet+=w; else if(x.type==='sell')_tbNet-=w; } }); }catch(e){}
        /* كاصي حي (الخام غير المُذوّب) يُحسب كوزن 705 */
        const _lkW=_liveKassiTotal();
        const _total705=Math.round(((_bk.gold705Total||0)+_tbNet+_lkW)*1000)/1000;
        const _val=Math.round(_total705*goldPrice);
        const col=_total705<0?'#f87171':'#34d399';
        window._gsCurrentTotal=_total705;        /* تُستعمل في نافذة «تسوية إلى حانوت» */
        _gsc.innerHTML=`<div class="gs-val" style="font-size:1.4rem;color:${col};line-height:1.05;word-break:break-word" dir="ltr">${fmt(_total705,2)}<small style="font-size:.72rem"> غ</small></div>
            <div class="gs-lbl" style="margin-top:.2rem">مكافئ 705</div>
            <div style="margin-top:.35rem;font-size:.58rem;color:#f59e0b;font-weight:800;opacity:.9">👆 اضغط للتسوية</div>`;
        /* اجعل البطاقة قابلة للضغط لفتح نافذة التسوية */
        const _card=document.getElementById('goldSaleCard');
        if(_card){ _card.style.cursor='pointer'; _card.onclick=()=>openGoldSaleSettle(); }
    }
    const _nv=net();
    const _nwEl=document.getElementById('netWorth');
    _nwEl.textContent=fmtDin(_nv)+' DZD';
    _nwEl.style.color=_nv<0?'var(--rd)':'var(--g400)';
    /* تفاصيل كل وعاء بالدينار */
    const _parts=[];
    const _lkG=_liveKassiTotal();
    _parts.push(`🥇 الذهب (705): ${fmt((_bk.gold705Total||0)+_lkG,2)} غ = ${fmtDin(_bk.goldValue+_lkG*goldPrice)} دج`);
    _parts.push(`💵 السيولة+الديون: ${fmtDin(_bk.cashValue)} دج`);
    document.getElementById('netWorthDetails').textContent=_parts.join(' | ');
    document.getElementById('goldPriceDisplay').textContent=fmt(goldPrice,0);
}
function addOp(c,t,m,a,ex={}){
    /* no-op — الكتابة تتم عبر emitEvent() فقط */
}
function updDebt(c,m,a){
    const x=debts.find(d=>d.c===c&&d.type===m);
    if(x){x.a+=a;if(Math.abs(x.a)<0.001)debts=debts.filter(d=>d!==x)}
    else if(Math.abs(a)>0.001)debts.push({c,type:m,a});
}
function updAll(){
    upd(); updDL();                 /* لوحة الأرقام وقائمة الأسماء — خفيفة ودائماً مفيدة */
    const act=(document.querySelector('.page.active')||{}).id||'';
    if(act==='page-log') renderLog();
    else if(act==='page-archive') renderArchive();
    else if(act==='page-debts') renderDebts();
    else if(act==='page-profit') renderProfit();
    /* الصفحات غير النشطة تُرسَم عند التبديل إليها عبر switchPage — فلا داعي لرسمها هنا */
}
function updDL(){
    const names=[...new Set([...debts.map(d=>d.c),...loans.map(l=>l.c)])].filter(Boolean);
    document.getElementById('customersDatalist').innerHTML=names.map(n=>`<option value="${n}">`).join('');
}
function toast(m,t='success'){
    const el=document.getElementById('toast');
    const icon=t==='success'?'check-circle':t==='error'?'exclamation-circle':'info-circle';
    el.innerHTML=`<i class="fas fa-${icon}"></i> ${m}`;
    el.className=`toast ${t} show`;
    clearTimeout(el._t);
    el._t=setTimeout(()=>el.classList.remove('show'),2800);
}
function closeModal(id){
    const er=window._editRestore;
    if(er&&er.modalId===id){ window._editRestore=null; if(typeof _reemitSnapshot==='function')_reemitSnapshot(er.snap); toast('↩️ أُلغي التعديل واستُعيدت الفاتورة','info'); }
    document.getElementById(id).classList.remove('active');
}
/* window.resetAllData مُعرَّفة في firebase.js */


/* ═══════════ GIVE / TAKE ═══════════ */
window.toggleGTKarat=()=>{
    const m=document.getElementById('gtMetal').value;
    const l=document.getElementById('gtAmountLabel');
    const eq=document.getElementById('gtEqBox');
    const kr=document.getElementById('gtKaratRow');
    const ex=document.getElementById('gt730Extra');
    if(m==='ذهب 730'){
        l.textContent='الوزن (غ)';
        if(kr)kr.style.display='';
        eq.style.display='block';
        /* قائمة سبائك إضافية تظهر فقط عند الاستلام (قبضت) */
        if(ex)ex.style.display=(gtType==='take')?'block':'none';
        calcGTEq();
    }else{
        l.textContent='الكمية / المبلغ';
        if(kr)kr.style.display='none';
        eq.style.display='none';
        if(ex)ex.style.display='none';
    }
};
let _gt730Cnt=0;
window._addGT730Bar=(w,k)=>{
    _gt730Cnt++; const i=_gt730Cnt;
    const box=document.getElementById('gt730Bars'); if(!box)return;
    const row=document.createElement('div'); row.id='gt730Row_'+i;
    row.style.cssText='display:flex;gap:.35rem;margin-bottom:.3rem;align-items:center';
    row.innerHTML=`
        <input type="text" inputmode="decimal" id="gt730W_${i}" placeholder="وزن إضافي (غ)" value="${w!=null?w:''}" dir="ltr" oninput="liveNum(this);window.calcGTEq()"
            style="flex:2;padding:.4rem;border-radius:7px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.74rem;font-weight:800;text-align:right">
        <input type="text" inputmode="numeric" id="gt730K_${i}" placeholder="العيار" value="${k!=null?k:730}" dir="ltr" oninput="window.calcGTEq()"
            style="flex:1;padding:.4rem;border-radius:7px;border:1px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.74rem;font-weight:800;text-align:center">
        <button type="button" onclick="document.getElementById('gt730Row_${i}').remove();window.calcGTEq()"
            style="border:none;background:transparent;color:var(--rd);cursor:pointer;font-size:.9rem;padding:.1rem .3rem">🗑️</button>`;
    box.appendChild(row);
    const wEl=document.getElementById('gt730W_'+i); if(wEl)wEl.focus();
};
/* يجمع كل سبائك 730 المُدخَلة: الحقل الرئيسي + الصفوف الإضافية */
function _collectGT730Bars(){
    const bars=[];
    const aw=readNum('gtAmount');
    const ak=parseFloat(document.getElementById('gtKarat')?.value)||730;
    if(aw>0)bars.push({w:aw,k:ak});
    document.querySelectorAll('#gt730Bars [id^="gt730Row_"]').forEach(row=>{
        const i=row.id.replace('gt730Row_','');
        const w=readNum('gt730W_'+i);
        const k=parseFloat(String(document.getElementById('gt730K_'+i)?.value||'730').replace(',','.'))||730;
        if(w>0)bars.push({w,k});
    });
    return bars;
}
window.calcGTEq=()=>{
    if(document.getElementById('gtMetal').value!=='ذهب 730')return;
    /* عند الاستلام: اجمع كل السبائك (الرئيسي + الإضافية) */
    if(gtType==='take'){
        const bars=_collectGT730Bars();
        if(bars.length>1){
            const tw=bars.reduce((s,b)=>s+b.w,0);
            const pure=bars.reduce((s,b)=>s+b.w*b.k/1000,0);
            const eq730=bars.reduce((s,b)=>s+b.w*b.k/730,0);
            document.getElementById('gtEqBox').innerHTML=
                `${bars.length} سبيكة | الوزن الكلي: <strong>${fmt(tw,2)} غ</strong> | خالص م.24: <strong>${fmt(pure,3)} غ</strong> | مكافئ 730: <strong>${fmt(eq730,3)} غ</strong>`;
            return;
        }
    }
    const w=readNum('gtAmount');
    const k=parseFloat(document.getElementById('gtKarat')?.value)||730;
    const pure=w*k/1000;
    document.getElementById('gtEqBox').innerHTML=
        `الوزن: <strong>${fmt(w,2)} غ</strong> | عيار: <strong>${k}</strong> | خالص م.24: <strong>${fmt(pure,3)} غ</strong>`;
};
document.getElementById('gtAmount').addEventListener('input',window.calcGTEq);
window.showGTBalance=()=>{
    const c=document.getElementById('gtCustomer').value.trim();
    const m=document.getElementById('gtMetal').value;
    const box=document.getElementById('gtBalBox');
    if(!c){box.style.display='none';return}
    const b=getCustBal(c,m),unit=m==='دينار'?'دج':'غ';
    box.innerHTML=`👤 رصيد ${_tDisp(m)}: <strong style="color:${b>=0?'var(--gr)':'var(--rd)'}">${fmt(b,2)} ${unit}</strong>`;
    box.style.display='block';
};
window.openGiveTake=(t)=>{
    gtType=(t==='give')?'give':'take';
    document.getElementById('gtTitle').textContent=(t==='give'?'🟢 تسليم (أعطيت)':'🔴 استلام (قبضت)')+'';
    document.getElementById('gtSaveBtn').className=t==='give'?'bg':'br';
    document.getElementById('gtCustomer').value='';
    document.getElementById('gtAmount').value='';
    document.getElementById('gtMetal').value='دينار';
    document.getElementById('gtNote').value='';
    const kEl=document.getElementById('gtKarat');if(kEl)kEl.value='730';
    /* تصفير قائمة سبائك 730 الإضافية */
    _gt730Cnt=0; const gb=document.getElementById('gt730Bars'); if(gb)gb.innerHTML='';
    window.toggleGTKarat();
    document.getElementById('gtBalBox').style.display='none';
    document.getElementById('gtModal').classList.add('active');
    setTimeout(()=>document.getElementById('gtCustomer').focus(),350);
};
window.saveGT=()=>{
    const c=document.getElementById('gtCustomer').value.trim();
    const m=document.getElementById('gtMetal').value;
    const a=readNum('gtAmount');
    const k=m==='ذهب 730'?(parseFloat(document.getElementById('gtKarat')?.value)||730):730;
    const isG730=m==='ذهب 730',isG24=m==='ذهب 24';
    /* استلام ذهب 730: قد يكون عدّة سبائك */
    let gt730Bars=null;
    if(isG730&&gtType==='take'){
        gt730Bars=_collectGT730Bars();
        if(!c||!gt730Bars.length)return toast('أدخل الاسم ووزن سبيكة واحدة على الأقل','error');
    }else{
        if(!c||isNaN(a)||a<=0)return toast('تأكد من البيانات','error');
    }
    const totW = gt730Bars?gt730Bars.reduce((s,b)=>s+b.w,0):a;
    const uniformK = gt730Bars?(gt730Bars.every(b=>b.k===gt730Bars[0].k)?gt730Bars[0].k:0):k;
    const finalAmount = gt730Bars
        ? gt730Bars.reduce((s,b)=>s+b.w*b.k/730,0)
        : (isG730?(a*k)/730:a);
    const note=document.getElementById('gtNote').value.trim();
    const dt=new Date().toLocaleDateString('fr-FR');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});

    let barsAdd=[],barsRemove=[],barUpdates=[];
    if(gtType==='give'){
        if((B[m]||0)<finalAmount-0.001)return toast('⚠️ رصيد غير كافٍ','error');
        if(isG730||isG24){
            const r=_pickBarsToRemove(isG730?'730':'24',a);
            if(isG730&&r.short>0.001)
                return toast(`⚠️ لا توجد سبائك 705 كاملة بهذا الوزن — لا قصّ في مخزون 705 (عجز ${fmt(r.short,2)} غ). أعطِ سبائك كاملة.`,'error');
            barsRemove=r.barsRemove;barUpdates=r.barUpdates;
        }
    }else{
        if(isG730){ gt730Bars.forEach(b=>{ barsAdd.push({id:uid(),pool:'730',w:b.w,k:b.k}); }); }
        else if(isG24){const bid=uid();barsAdd.push({id:bid,pool:'24',w:a,k:1000});}
    }
    const dispBars={};
    barsAdd.forEach(b=>{
        dispBars[b.id]={
            desc:gtType==='take'?`استلام من ${c} (عيار ${b.k})`:`تسليم لـ ${c}`,
            dt,src:gtType==='take'?'استلام':'تسليم'
        };
    });
    emitEvent('GT',
        {gtType,c,m,finalAmount,realW:isG730?totW:undefined,realK:isG730?(uniformK||730):undefined,note,barsAdd,barsRemove,barUpdates},
        {
            bars:Object.keys(dispBars).length?dispBars:undefined,
            op:{c,t:gtType==='give'?'أعطيت':'استلمت',m,a:finalAmount,
                _ts:Date.now(),dt:nowStr,
                ...(isG730?{realW:totW,realK:(uniformK||'متعدد'),note,bars730:gt730Bars||undefined}:{note})}
        }
    );
    document.getElementById('gtCustomer').value='';
    document.getElementById('gtAmount').value='';
    document.getElementById('gtNote').value='';
    const gb=document.getElementById('gt730Bars'); if(gb)gb.innerHTML=''; _gt730Cnt=0;
    document.getElementById('gtBalBox').style.display='none';
    closeModal('gtModal');
    toast(gt730Bars&&gt730Bars.length>1?`✅ تم استلام ${gt730Bars.length} سبيكة`:'✅ تم الحفظ بنجاح');
};

/* ═══════════ سلعة (كانت DOLLAR — نحافظ على نوع الحدث للتوافق) ═══════════ */
/* ═══════════ 📱 بوابة الزبائن — كشف الحساب برقم الهاتف ═══════════ */
window._portalCust=window._portalCust||{}; /* {phone:{n,pin}} — خاص بكل محل */
/* 🔑 مفتاح تخزين محلي خاص بكل سيريال/محل — يمنع تسرّب زبائن محل إلى آخر على نفس الجهاز */
window._portalLSKey=()=>'gp12_portalCust_'+(window._shopId?_shopId():String(window._currentUser||'x').toLowerCase());
/* تحميل كاش زبائن المحل الحالي (إن عُرف المحل) — المصدر الموثوق هو Firebase لكل محل */
window._loadPortalLocal=()=>{ try{ const v=JSON.parse(localStorage.getItem(_portalLSKey())||'{}'); window._portalCust=(v&&typeof v==='object')?v:{}; if(typeof renderPortalCustList==='function')renderPortalCustList(); }catch(e){ window._portalCust={}; } };
function _persistPortalCust(){
    try{localStorage.setItem(_portalLSKey(),JSON.stringify(window._portalCust));}catch(e){}
    if(window._savePortalCustFb)try{window._savePortalCustFb(window._portalCust);}catch(e){}
    renderPortalCustList();
    if(window._publishPortalDebounced)window._publishPortalDebounced();
}
window._normPhone=(p)=>String(p||'').replace(/[^0-9]/g,'');
/* 🏪 هوية المحل في مسار البوابة = اسم المستخدم (يطابق بريد المصادقة فتفرضه القواعد) */
/* هوية المحل = اسم المستخدم (مطابق لبريد المصادقة فتفرضه قاعدة البوابة).
   الأسماء فريدة عالمياً فلا تصادم بين محلّين. */
window._shopId=()=>String(_currentUser||'').toLowerCase().replace(/[.$#\[\]\/\s]/g,'_');
window.addPortalCust=()=>{
    const nEl=document.getElementById('portalCustName');
    const phEl=document.getElementById('portalCustPhone');
    const pinEl=document.getElementById('portalCustPin');
    const n=(nEl?.value||'').trim();
    const ph=window._normPhone(phEl?.value);
    const pin=(pinEl?.value||'').trim().replace(/[\/\.\#\$\[\]\s]/g,'');
    if(!n)return toast('أدخل اسم الزبون','error');
    if(!ph||ph.length<8)return toast('أدخل رقم هاتف صحيح (8 خانات على الأقل)','error');
    if(!pin||pin.length<4)return toast('اختر كلمة سر للزبون (4 خانات على الأقل)','error');
    /* تأكّد أن الخريطة كائن */
    if(!window._portalCust||typeof window._portalCust!=='object')window._portalCust={};
    window._portalCust[ph]={n,pin};
    /* احفظ فوراً: محلياً (بمفتاح هذا المحل) + Firebase */
    try{localStorage.setItem(_portalLSKey(),JSON.stringify(window._portalCust));}catch(e){}
    if(window._cfgRef){
        window._cfgRef.child('custPhones').set(window._portalCust)
            .then(()=>{ toast(`✅ حُفظ ${n} — يدخل بالرقم ${ph} وكلمة السر ${pin}`,'success'); })
            .catch(err=>{
                const _msg=(err&&err.message||'').toLowerCase();
                if(_msg.includes('permission')) toast('⚠️ الحفظ مرفوض — انشر database.rules.json في Firebase','error');
                else toast('⚠️ تعذّر الحفظ: '+(err&&err.message||'خطأ')+' — البيانات محفوظة محلياً','error');
            });
    }else{
        toast(`✅ ${n} (محلياً) — سجّل الدخول لمزامنته`,'success');
    }
    if(nEl)nEl.value='';
    if(phEl)phEl.value='';
    if(pinEl)pinEl.value='';
    renderPortalCustList();
    if(window._publishPortalDebounced)window._publishPortalDebounced();
};
window.delPortalCust=(ph)=>{
    const _e=window._portalCust[ph];
    if(!confirm(`إلغاء وصول ${_e&&_e.n?_e.n:_e} (${ph})؟`))return;
    const _pin=_e&&_e.pin?_e.pin:null;
    delete window._portalCust[ph];
    /* نحذف عقدة محلّنا فقط — لا نمسّ كشوف المحلات الأخرى لنفس الرقم */
    if(_pin&&window._delPortalNodeFb)try{window._delPortalNodeFb(ph,_pin,window._shopId());}catch(e){}
    _persistPortalCust();
};
window.renderPortalCustList=()=>{
    const el=document.getElementById('portalCustList'); if(!el)return;
    const keys=Object.keys(window._portalCust);
    el.innerHTML=keys.length?keys.map(ph=>{
        const e=window._portalCust[ph];
        const nm=e&&e.n?e.n:String(e||'');
        const pin=e&&e.pin?e.pin:'—';
        return `
        <div style="display:flex;align-items:center;gap:.4rem;background:var(--card2);border:1px solid var(--border);border-radius:8px;padding:.3rem .5rem;font-size:.72rem;font-weight:800;flex-wrap:wrap">
            <span style="flex:1;min-width:80px">👤 ${nm}</span>
            <span dir="ltr" style="color:var(--t2)">${ph}</span>
            <span dir="ltr" style="color:var(--g500)">🔑 ${pin}</span>
            <b onclick="sharePortalLink('${ph}')" style="cursor:pointer;color:#25D366;font-size:.95rem" title="إرسال الرابط عبر واتساب">📲</b>
            <b onclick="copyPortalLink('${ph}')" style="cursor:pointer;color:var(--g500);font-size:.9rem" title="نسخ الرابط">📋</b>
            <b onclick="delPortalCust('${ph}')" style="cursor:pointer;color:var(--rd)">✕</b>
        </div>`;}).join(''):'<small style="color:var(--t3)">لا يوجد زبائن مرتبطون بعد</small>';
};
/* رابط بوابة الزبون (portal.html بجانب التطبيق) + معطيات الدخول */
window._portalLink=(ph)=>{
    const e=window._portalCust[ph]; if(!e)return '';
    let base; try{ base=new URL('portal.html',location.href).href; }catch(_){ base='portal.html'; }
    return base+'?c='+encodeURIComponent(ph)+'&p='+encodeURIComponent(e.pin||'');
};
window.sharePortalLink=(ph)=>{
    const e=window._portalCust[ph]; if(!e)return toast('زبون غير موجود','error');
    const link=_portalLink(ph);
    const shop=window._snName||_currentUser||'المحل';
    const msg=`مرحباً ${e.n||''} 👋\nتابع حسابك في ${shop} من هنا:\n${link}\n\n📱 رقمك: ${ph}\n🔑 كلمة السر: ${e.pin||''}`;
    const intl=ph.replace(/^0/,'213');   /* الجزائر */
    window.open('https://wa.me/'+intl+'?text='+encodeURIComponent(msg),'_blank');
};
/* 📲 إرسال كود البورتال + الرابط للزبون عبر واتساب من بطاقته */
window._portalWaFor=(name)=>{
    const pc=window._portalCust||{};
    const ph=Object.keys(pc).find(k=>String((pc[k]&&pc[k].n)||'').trim().toLowerCase()===String(name).trim().toLowerCase());
    if(ph)return sharePortalLink(ph);
    /* غير مرتبط بعد: رقم الهاتف + كود يتولّد وحدو */
    const pin=String(Math.floor(1000+Math.random()*9000));
    let m=document.getElementById('portalWaModal');
    if(!m){m=document.createElement('div');m.id='portalWaModal';m.className='modal-overlay';document.body.appendChild(m);}
    m.innerHTML=`<div class="modal" style="max-width:360px;direction:rtl;text-align:right">
        <div class="modal-handle"></div>
        <div style="font-weight:900;font-size:1rem;margin-bottom:.5rem">📲 بورتال ${name}</div>
        <div style="font-size:.72rem;color:var(--t3);margin-bottom:.6rem">الزبون ما عندوش كود بعد. اكتب رقم هاتفو ويتبعثلو الرابط والكود في واتساب.</div>
        <input id="pwPhone" type="tel" inputmode="tel" dir="ltr" placeholder="📱 رقم الهاتف 05/06/07…" style="width:100%;margin-bottom:.45rem;text-align:center;font-weight:900">
        <input id="pwPin" type="text" inputmode="numeric" dir="ltr" value="${pin}" style="width:100%;margin-bottom:.6rem;text-align:center;font-weight:900;letter-spacing:.2em">
        <button onclick="_portalWaSave('${String(name).replace(/'/g,"\\'")}')" style="width:100%;padding:.7rem;border:none;border-radius:12px;background:#25D366;color:#fff;font:inherit;font-weight:900;cursor:pointer"><i class="fab fa-whatsapp"></i> حفظ وإرسال</button>
        <button onclick="document.getElementById('portalWaModal').classList.remove('active')" style="width:100%;margin-top:.4rem;padding:.5rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font:inherit;font-weight:800;cursor:pointer">إلغاء</button>
    </div>`;
    m.classList.add('active');
    setTimeout(()=>{const i=document.getElementById('pwPhone');if(i)i.focus();},80);
};
window._portalWaSave=(name)=>{
    const ph=window._normPhone(document.getElementById('pwPhone').value);
    const pin=(document.getElementById('pwPin').value||'').trim().replace(/[\/\.\#\$\[\]\s]/g,'');
    if(!ph||ph.length<8)return toast('أدخل رقم هاتف صحيح','error');
    if(!pin||pin.length<4)return toast('الكود لازم 4 خانات على الأقل','error');
    if(window._portalCust&&window._portalCust[ph]&&window._portalCust[ph].n!==name&&!confirm(`الرقم ${ph} مربوط بـ ${window._portalCust[ph].n}. نبدّلو لـ ${name}؟`))return;
    const nEl=document.getElementById('portalCustName'),phEl=document.getElementById('portalCustPhone'),pinEl=document.getElementById('portalCustPin');
    if(nEl&&phEl&&pinEl){ nEl.value=name; phEl.value=ph; pinEl.value=pin; addPortalCust(); }
    else{ window._portalCust=window._portalCust||{}; window._portalCust[ph]={n:name,pin}; _persistPortalCust(); renderPortalCustList(); if(window._publishPortalDebounced)window._publishPortalDebounced(); }
    document.getElementById('portalWaModal').classList.remove('active');
    sharePortalLink(ph);
};
window.copyPortalLink=(ph)=>{
    const link=_portalLink(ph); if(!link)return;
    if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(link).then(()=>toast('📋 نُسخ رابط البوابة','success')).catch(()=>toast(link,'info'));
    }else toast(link,'info');
};
/* ── الناشر: يدفع كشف كل زبون مرتبط إلى عقدة goldpro/portal/{هاتف} ── */
window._publishPortal=()=>{
    if(!window._savePortalDataFb)return;
    const phones=Object.keys(window._portalCust||{});
    if(!phones.length)return;
    phones.forEach(ph=>{
        const _e=window._portalCust[ph];
        const name=_e&&_e.n?_e.n:String(_e||'');
        const pin=_e&&_e.pin?_e.pin:null;
        if(!name||!pin)return; /* الصيغة القديمة بلا كلمة سر لا تُنشر */
        /* 🔤 مطابقة مرنة: تجاهل حالة الأحرف والمسافات الزائدة كي لا تُفقد معاملات */
        const _norm=s=>(s||'').toString().trim().toLowerCase().replace(/\s+/g,' ');
        const _key=_norm(name);
        const _all=(ops||[]).filter(o=>_norm(o.c)===_key);
        /* رتّب الأحدث أولاً ثم خذ 500 (بدل قصّ عشوائي قد يفقد الأحدث) */
        _all.sort((a,b)=>(b._ts||0)-(a._ts||0));
        const myOps=_all.slice(0,500).map(o=>({
            id:o.id||'',t:o.t||'',a:o.a||0,m:o.m||'',dt:o.dt||'',did:o.did||'',fee:o.fee||0,_ts:o._ts||0
        }));
        const inv={};
        (dollInvoices||[]).filter(v=>_norm(v.c)===_key).slice(0,300).forEach(v=>{inv[v.id]=v;});
        const payload={
            name, shop:(window._snName||_currentUser||''), upd:Date.now(),  /* اسم المحل الودّي من السريال */
            din:Math.round(getCustBal(name,'دينار')*100)/100,
            gold:Math.round(getCustBal(name,'دولار')*1000)/1000,
            ops:myOps, inv
        };
        try{window._savePortalDataFb(ph,pin,window._shopId(),payload);}catch(e){}
    });
};
window._publishPortalDebounced=(function(){let t=null;return function(){clearTimeout(t);t=setTimeout(()=>{try{window._publishPortal();}catch(e){}},2500);};})();

/* ── جهة الزبون ── */
/* 👤 بوابة الزبون من شاشة التفعيل — بلا رمز تفعيل */
window.openCustGate=()=>{
    const g=document.getElementById('custGate'); if(g)g.style.display='flex';
    const e=document.getElementById('cgErr'); if(e)e.style.display='none';
    setTimeout(()=>{const p=document.getElementById('cgPhone');if(p)p.focus();},250);
};
window.closeCustGate=()=>{ const g=document.getElementById('custGate'); if(g)g.style.display='none'; };
window.custGateGo=async()=>{
    const ph=(document.getElementById('cgPhone')?.value||'').trim();
    const pin=(document.getElementById('cgPin')?.value||'').trim();
    const err=document.getElementById('cgErr');
    const show=(m)=>{if(err){err.textContent=m;err.style.display='block';}};
    if(!ph)return show('أدخل رقم هاتفك');
    if(!pin)return show('أدخل كلمة السر');
    show('⏳ جارٍ البحث…');
    const ok=await window._tryCustomerPortal(ph,pin);
    if(ok){
        closeCustGate();
        const so=document.getElementById('serialOverlay'); if(so)so.style.display='none';
    }else{
        show('الرقم أو كلمة السر غير صحيحة — راجع المحل');
    }
};
window.closeCustPortal=()=>{
    const pk=document.getElementById('portalShopPicker'); if(pk)pk.remove();
    const sc=document.getElementById('custPortalScreen'); if(sc)sc.style.display='none';
    if(window._portalRef){try{window._portalRef.off();}catch(e){} window._portalRef=null;}
    window._portalMode=false;
    /* غير مفعَّل على هذا الجهاز → ارجع لشاشة التفعيل (الزبون ليس معه رمز) */
    if(!localStorage.getItem('gp12_sn')){
        const so=document.getElementById('serialOverlay');
        if(so){so.style.display='flex';return;}
    }
    const ov=document.getElementById('loginOverlay');
    if(ov){ov.style.display='';ov.classList.remove('fade-out');}
    const pu=document.getElementById('loginUser'),pp=document.getElementById('loginPw');
    if(pu)pu.value='';if(pp)pp.value='';
};
/* 👤 محاولة دخول الزبون من نافذة الدخول الموحّدة — تُرجع true عند النجاح */
window._tryCustomerPortal=async(phoneDigits,pin)=>{
    const ph=window._normPhone(phoneDigits);
    const cleanPin=(pin||'').trim().replace(/[\/\.\#\$\[\]\s]/g,'');
    if(!ph||ph.length<8||!cleanPin)return false;
    /* 📱 كاش محلي: اعرض آخر كشف محفوظ فوراً (بلا انتظار الشبكة) */
    const _ckey='gp12_portal_'+ph+'_'+cleanPin;
    let _cached=null;
    try{ _cached=JSON.parse(localStorage.getItem(_ckey)||'null'); }catch(e){}
    try{
        window._portalMode=true;
        /* 🔒 البوابة تقرأ عقدتها بلا حساب (القاعدة .read:true للهاتف+الرمز) — لا دخول مجهول */
        if(false){
            try{ await firebase.auth().signInAnonymously(); }
            catch(_authErr){
                /* لا إنترنت/مصادقة؟ اعرض الكاش المحلي إن وُجد */
                if(_cached&&_cached.name){
                    window._portalMode=true;
                    window._renderCustPortal(_cached);
                    const ov=document.getElementById('loginOverlay'); if(ov)ov.style.display='none';
                    document.getElementById('custPortalScreen').style.display='block';
                    return true;
                }
                window._portalMode=false;
                window._portalLastErr='auth';
                return false;
            }
        }
        const base=firebase.database().ref('goldpro/portal/'+ph+'/'+cleanPin);
        let snap;
        try{ snap=await base.once('value'); }
        catch(_readErr){
            /* فشل القراءة؟ اعرض الكاش المحلي */
            if(_cached&&_cached.name){
                window._renderCustPortal(_cached);
                const ov=document.getElementById('loginOverlay'); if(ov)ov.style.display='none';
                document.getElementById('custPortalScreen').style.display='block';
                return true;
            }
            window._portalMode=false;
            window._portalLastErr='rules';
            return false;
        }
        const d=snap.val();
        if(!d){ window._portalMode=false; window._portalLastErr='notfound'; return false; }

        /* 🏪 قد يكون الزبون مرتبطاً بأكثر من محل بنفس الرقم وكلمة السر */
        let shops=[];
        if(d.name){                       /* صيغة قديمة: كشف واحد مباشرةً */
            shops=[{key:null,data:d}];
        }else{
            shops=Object.keys(d).filter(k=>d[k]&&d[k].name).map(k=>({key:k,data:d[k]}));
        }
        if(!shops.length){ window._portalMode=false; return false; }

        const _open=(entry)=>{
            const ref=entry.key?base.child(entry.key):base;
            if(window._portalRef){try{window._portalRef.off();}catch(_){}}
            window._portalRef=ref;
            /* 💾 احفظ الكشف محلياً كي يظهر فوراً في المرة القادمة */
            const _saveKey=entry.key?(_ckey+'_'+entry.key):_ckey;
            ref.on('value',s2=>{
                const v=s2.val();
                if(v&&v.name){
                    window._renderCustPortal(v);
                    try{ localStorage.setItem(_saveKey,JSON.stringify(v)); localStorage.setItem(_ckey,JSON.stringify(v)); }catch(e){}
                }
            });
            /* اعرض الكاش المحلي فوراً إن كان أحدث، وإلا كشف الشبكة */
            let _localEntry=null;
            try{ _localEntry=JSON.parse(localStorage.getItem(_saveKey)||'null'); }catch(e){}
            window._renderCustPortal(_localEntry&&_localEntry.name?_localEntry:entry.data);
            const ov=document.getElementById('loginOverlay');
            if(ov)ov.style.display='none';
            document.getElementById('custPortalScreen').style.display='block';
        };

        if(shops.length===1){ _open(shops[0]); return true; }

        /* أكثر من محل → دع الزبون يختار */
        window._portalShops=shops;
        window._pickPortalShop=(i)=>{
            const pk=document.getElementById('portalShopPicker');
            if(pk)pk.remove();
            _open(window._portalShops[i]);
        };
        const ov=document.getElementById('loginOverlay');
        const pick=document.createElement('div');
        pick.id='portalShopPicker';
        pick.style.cssText='position:fixed;inset:0;z-index:10003;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#1c2438 0%,#0a0f1e 100%);font-family:Tajawal,sans-serif;direction:rtl;padding:1rem';
        pick.innerHTML=`<div style="max-width:360px;width:100%;background:linear-gradient(160deg,rgba(30,39,62,.95),rgba(15,21,38,.96));border-radius:22px;padding:1.2rem;box-shadow:0 0 0 1.5px rgba(212,175,55,.5),0 20px 50px rgba(0,0,0,.6)">
            <div style="text-align:center;font-size:1.6rem">🏪</div>
            <div style="text-align:center;font-weight:900;color:#d4af37;font-size:1.05rem;margin:.3rem 0">اختر المحل</div>
            <div style="text-align:center;font-size:.72rem;color:#9ca3af;margin-bottom:.8rem">رقمك مسجَّل لدى ${shops.length} محلات</div>
            ${shops.map((sh,i)=>`<button onclick="_pickPortalShop(${i})" style="width:100%;margin-bottom:.5rem;padding:.8rem;border-radius:12px;border:1.5px solid rgba(212,175,55,.45);background:rgba(255,255,255,.05);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.9rem;cursor:pointer;text-align:right">
                🏪 ${sh.data.shop||sh.key||'محل'}
                <div style="font-size:.62rem;color:#9ca3af;font-weight:700;margin-top:.15rem">${sh.data.name||''} · آخر تحديث ${sh.data.upd?new Date(sh.data.upd).toLocaleDateString('fr-FR'):'—'}</div>
            </button>`).join('')}
            <button onclick="document.getElementById('portalShopPicker').remove();window._portalMode=false" style="width:100%;padding:.55rem;border:none;border-radius:10px;background:rgba(255,255,255,.08);color:#ccc;font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">← رجوع</button>
        </div>`;
        document.body.appendChild(pick);
        if(ov)ov.style.display='none';
        return true;
    }catch(e){
        window._portalMode=false;
        return false;
    }
};
window._portalInvCache={};
window._renderCustPortal=(d)=>{
    window._portalInvCache=d.inv||{};
    document.getElementById('custPortalName').textContent='👋 '+d.name+(d.shop?' — 🏪 '+d.shop:'');
    document.getElementById('custPortalUpd').textContent='آخر تحديث: '+new Date(d.upd||Date.now()).toLocaleString('fr-FR');
    const dinEl=document.getElementById('custPortalDin');
    const gEl=document.getElementById('custPortalGold');
    /* ⚠️ الأرقام تُنشر باصطلاح المحل (موجب = الزبون مدين للمحل).
       من منظور الزبون تُعكس: ما يسالُه المحل يصير سالباً عليه، وما له عند المحل يصير موجباً. */
    const din=-(Number(d.din)||0)||0, gold=-(Number(d.gold)||0)||0; /* ||0 يمنع ظهور -0 */
    dinEl.textContent=fmt(din,0)+' دج'; dinEl.style.color=din>=0?'#4ade80':'#f87171';
    gEl.textContent=fmt(gold,2)+' غ'; gEl.style.color=gold>=0?'#4ade80':'#f87171';
    /* توضيح نصي تحت كل بطاقة */
    const dinNote=document.getElementById('custPortalDinNote');
    const goldNote=document.getElementById('custPortalGoldNote');
    if(dinNote)dinNote.textContent=Math.abs(din)<0.5?'مُصفّى':(din>0?'لك عند المحل':'عليك للمحل');
    if(goldNote)goldNote.textContent=Math.abs(gold)<0.005?'مُصفّى':(gold>0?'لك عند المحل':'عليك للمحل');
    const opsEl=document.getElementById('custPortalOps');
    let list=Array.isArray(d.ops)?d.ops.slice():Object.values(d.ops||{});
    /* الأحدث أولاً */
    list.sort((a,b)=>(b._ts||0)-(a._ts||0));
    /* 🔄 عكس تسميات العمليات: ما هو «شراء» عند المحل هو «بيع» عند الزبون */
    const _flipT=(t)=>({
        'شراء سلعة':'🛍️ بعت سلعة للمحل',
        'بيع سلعة':'🛍️ اشتريت سلعة من المحل',
        'شراء':'📋 بعت للمحل',
        'بيع':'📋 اشتريت من المحل',
        'أعطيت':'📥 استلمت من المحل',
        'استلمت':'📤 سلّمت للمحل',
        'تسليم':'📥 استلمت من المحل',
        'استلام':'📤 سلّمت للمحل',
        'قبض دينار':'📤 دفعت للمحل',
        'دفع دينار':'📥 قبضت من المحل',
        'سلف':'💰 سلفة',
        'رافيناج':'🔥 رافيناج',
        'تصفية':'✅ تصفية'
    }[t]||t||'');
    opsEl.innerHTML=list.length?list.map(o=>{
        const inv=o.did?window._portalInvCache[o.did]:null;
        const clickable=!!inv;
        const unit=o.m==='دينار'?'دج':'غ';
        let detail='';
        if(inv&&Array.isArray(inv.items))detail=inv.items.map(it=>`<div style="font-size:.62rem;color:#9ca3af">🛍️ ${it.n} · ${fmt(it.w,2)}غ · عيار ${fmt(it.k,0)}${it.p?' · '+fmt(it.p,0)+' دج/غ':''}</div>`).join('');
        if(inv&&inv.rot)detail+=`<div style="font-size:.62rem;color:#2dd4bf">♻️ روتور: ${fmt(inv.rot.w,2)}غ عيار ${fmt(inv.rot.k,0)}</div>`;
        /* الاتجاهات معكوسة من منظور الزبون */
        if(inv&&inv.cash)detail+=`<div style="font-size:.62rem;color:#60a5fa">💵 ${inv.isBuy?'دفعت':'أخذت'} دينار: ${fmt(inv.cash,0)} دج</div>`;
        if(inv&&inv.kass&&inv.kass.eq)detail+=`<div style="font-size:.62rem;color:#2dd4bf">⚱️ ${inv.isBuy?'أخذت لاكاص':'دفعت لاكاص'}: ${fmt(inv.kass.eq,2)} غ (705)</div>`;
        if(inv&&inv.cashiCash)detail+=`<div style="font-size:.62rem;color:#fbbf24">💵 ${inv.isBuy?'أخذت':'دفعت'} كاصي: ${fmt(inv.cashiCash.amt,0)} دج</div>`;
        if(inv&&inv.cashiFee&&inv.cashiFee.din)detail+=`<div style="font-size:.62rem;color:#c4b5fd">⚱️ ${inv.isBuy?'أخذت':'دفعت'} أجرة بالكاصي: ${fmt(inv.cashiFee.din,0)} دج</div>`;
        return `<div onclick="${clickable?`window._viewPortalInv('${o.did}')`:''}"
            style="background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:.6rem .75rem;margin-bottom:.45rem;${clickable?'cursor:pointer':''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem">
                <span style="font-weight:900;font-size:.78rem;color:#e5e7eb">${_flipT(o.t)}${clickable?' <span style="font-size:.58rem;color:#d4af37">👁 الفاتورة</span>':''}</span>
                <span style="font-weight:900;font-size:.78rem;color:#d4af37" dir="ltr">${fmt(o.a||0,2)} ${unit}</span>
            </div>
            <div style="font-size:.6rem;color:#6b7280">${o.dt||''}</div>
            ${detail}
        </div>`;
    }).join(''):'<div style="text-align:center;color:#6b7280;padding:1.5rem">لا توجد معاملات بعد</div>';
};
window._viewPortalInv=(did)=>{
    const inv=window._portalInvCache[did]; if(!inv)return;
    let html='';
    try{html=buildDollHtml(inv,true);}catch(e){}  /* true = منظور الزبون */
    if(!html)return;
    let m=document.getElementById('docViewModal');
    if(!m){m=document.createElement('div');m.id='docViewModal';
        m.style.cssText='position:fixed;inset:0;background:#fff;z-index:99999;overflow:auto;display:none';
        document.body.appendChild(m);}
    m.innerHTML=`<button onclick="document.getElementById('docViewModal').style.display='none'"
        style="position:fixed;top:10px;left:10px;z-index:100000;width:40px;height:40px;border-radius:50%;border:none;background:#111;color:#fff;font-size:1.1rem;cursor:pointer">✕</button>
        <div style="max-width:820px;margin:0 auto;padding:1rem">${html}</div>`;
    m.style.display='block';
};

/* ── أسماء السلع (قائمة اختيار مُدارة من الإعدادات، تُزامَن عبر Firebase) ── */
window._goodsNames=window._goodsNames||[];
(function(){ try{ const v=JSON.parse(localStorage.getItem('gp12_goodsNames')||'[]'); if(Array.isArray(v))window._goodsNames=v; }catch(e){} })();
function _persistGoodsNames(){
    try{localStorage.setItem('gp12_goodsNames',JSON.stringify(window._goodsNames));}catch(e){}
    if(window._saveGoodsNamesFb)try{window._saveGoodsNamesFb(window._goodsNames);}catch(e){}
    renderGoodsNamesList(); _refreshGoodsSelects();
}
window.addGoodsName=()=>{
    const inp=document.getElementById('newGoodsName'); if(!inp)return;
    const v=(inp.value||'').trim(); if(!v)return toast('اكتب اسم السلعة أولاً','error');
    if(window._goodsNames.includes(v))return toast('الاسم موجود مسبقاً','error');
    window._goodsNames.push(v); inp.value=''; _persistGoodsNames(); toast('✅ أُضيفت: '+v);
};
window.delGoodsName=(i)=>{
    const n=window._goodsNames[i];
    if(!confirm(`حذف "${n}" من قائمة السلع؟`))return;
    window._goodsNames.splice(i,1); _persistGoodsNames();
};
window.renderGoodsNamesList=()=>{
    const el=document.getElementById('goodsNamesList'); if(!el)return;
    el.innerHTML=window._goodsNames.length
        ?window._goodsNames.map((n,i)=>`<span style="background:var(--card2);border:1px solid var(--border);border-radius:2rem;padding:.2rem .6rem;font-size:.72rem;font-weight:800">${n} <b onclick="delGoodsName(${i})" style="cursor:pointer;color:var(--rd)">✕</b></span>`).join('')
        :'<small style="color:var(--t3)">لا توجد أسماء بعد — أضف أول سلعة</small>';
};
function _goodsOptions(sel){
    let opts=`<option value="">السلعة…</option>`+window._goodsNames.map(n=>`<option value="${n}"${n===sel?' selected':''}>${n}</option>`).join('');
    if(sel&&!window._goodsNames.includes(sel))opts+=`<option value="${sel}" selected>${sel}</option>`;
    opts+=`<option value="__new__">＋ اسم جديد…</option>`;
    return opts;
}
/* اختيار "＋ اسم جديد…" من أي قائمة: إدخال فوري يُضاف للقائمة ويُختار */
window._handleGoodsSelect=(el)=>{
    if(el.value!=='__new__')return true;
    const v=(prompt('اسم السلعة الجديد:')||'').trim();
    if(v){
        if(!window._goodsNames.includes(v))window._goodsNames.push(v);
        _persistGoodsNames();
        el.innerHTML=_goodsOptions(v);
        el.value=v;
        return true;
    }
    el.value='';
    return false;
};
window._refreshGoodsSelects=()=>{
    document.querySelectorAll('#goodsRows select.g-n').forEach(el=>{ const v=el.value; el.innerHTML=_goodsOptions(v); });
};

/* ═══════════ 🔖 أكواد السلع — مجموعة سلع تُملأ دفعة واحدة عند البيع/الشراء ═══════════ */
window._goodsCodes=window._goodsCodes||[];
(function(){ try{ const v=JSON.parse(localStorage.getItem('gp12_goodsCodes')||'[]'); if(Array.isArray(v))window._goodsCodes=v; }catch(e){} })();
function _persistGoodsCodes(){
    try{localStorage.setItem('gp12_goodsCodes',JSON.stringify(window._goodsCodes));}catch(e){}
    if(window._saveGoodsCodesFb)try{window._saveGoodsCodesFb(window._goodsCodes);}catch(e){}
    renderGoodsCodesList(); _refreshGoodsCodePicks();
}
window._applyGoodsCodes=(arr)=>{   /* من مزامنة فايرباز */
    if(!Array.isArray(arr))return;
    window._goodsCodes=arr;
    try{localStorage.setItem('gp12_goodsCodes',JSON.stringify(arr));}catch(e){}
    renderGoodsCodesList(); _refreshGoodsCodePicks();
};
window.renderGoodsCodesList=()=>{
    const el=document.getElementById('goodsCodesList'); if(!el)return;
    const L=window._goodsCodes||[];
    if(!L.length){ el.innerHTML='<small style="color:var(--t3)">لا أكواد بعد — أضف أول كود</small>'; return; }
    el.innerHTML=L.map((c,i)=>{
        const names=(c.items||[]).map(it=>it.n+(it.p?` (${fmt(it.p,0)})`:'')).join(' · ');
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:.4rem;background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:.45rem .6rem">
            <div style="flex:1;min-width:0;font-size:.78rem"><strong style="color:var(--g600)">🔖 ${String(c.code).replace(/</g,'&lt;')}</strong><small style="display:block;color:var(--t2);font-size:.64rem;white-space:normal">${names||'—'}</small></div>
            <div style="display:flex;gap:.3rem;flex-shrink:0">
                <button onclick="openCodeEditor(${i})" style="border:none;border-radius:8px;background:rgba(124,58,237,.12);color:#7c3aed;font-weight:800;font-size:.66rem;padding:.35rem .5rem;cursor:pointer;font-family:Tajawal,sans-serif">تعديل</button>
                <button onclick="delGoodsCode(${i})" style="border:none;border-radius:8px;background:rgba(220,38,38,.12);color:#dc2626;font-weight:800;font-size:.66rem;padding:.35rem .5rem;cursor:pointer;font-family:Tajawal,sans-serif">حذف</button>
            </div>
        </div>`;
    }).join('');
};
window.delGoodsCode=(i)=>{
    const c=window._goodsCodes[i]; if(!c)return;
    if(!confirm(`حذف الكود «${c.code}»؟`))return;
    window._goodsCodes.splice(i,1); _persistGoodsCodes();
};
window._addCodeRow=(vals)=>{
    const box=document.getElementById('codeRows'); if(!box||box.children.length>=40)return;
    const div=document.createElement('div'); div.className='cr-row';
    div.style.cssText='display:flex;gap:.35rem;align-items:center';
    div.innerHTML=`
        <select class="cr-n" style="flex:1.6;margin:0;min-width:0">${_goodsOptions(vals&&vals.n?String(vals.n):'')}</select>
        <input type="text" inputmode="decimal" class="cr-p" placeholder="💰 أجرة/غ (اختياري)" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:center">
        <button type="button" class="cr-del" style="width:26px;height:34px;flex-shrink:0;border:none;border-radius:8px;background:rgba(220,38,38,.1);color:#dc2626;font-size:.9rem;cursor:pointer;padding:0">✕</button>`;
    div.querySelector('.cr-n').addEventListener('change',function(){ _handleGoodsSelect(this); _codeRowsChanged(); });
    div.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{ liveNum(inp); _codeRowsChanged(); }));
    div.querySelector('.cr-del').addEventListener('click',()=>{ div.remove(); if(!box.children.length)_addCodeRow(); });
    if(vals&&vals.p!=null)div.querySelector('.cr-p').value=vals.p||'';
    box.appendChild(div);
};
function _codeRowsChanged(){
    const box=document.getElementById('codeRows'); if(!box)return;
    const last=box.lastElementChild;
    const val=(r,c)=>{const e=r&&r.querySelector(c);return e?e.value.trim():'';};
    if(last&&(val(last,'.cr-n')||val(last,'.cr-p')))_addCodeRow();
}
window.openCodeEditor=(idx)=>{
    window._codeEditIdx=(idx==null?-1:idx);
    const box=document.getElementById('codeRows'); if(box)box.innerHTML='';
    const inp=document.getElementById('codeNameInp'); if(inp)inp.value='';
    const ttl=document.getElementById('codeEditTitle');
    if(idx!=null&&window._goodsCodes[idx]){
        const c=window._goodsCodes[idx];
        if(inp)inp.value=c.code||'';
        (c.items||[]).forEach(it=>_addCodeRow(it));
        if(ttl)ttl.textContent='تعديل الكود';
    }else if(ttl)ttl.textContent='كود جديد';
    _addCodeRow();
    document.getElementById('codeEditModal').classList.add('active');
};
window.saveGoodsCode=()=>{
    const code=(document.getElementById('codeNameInp').value||'').trim();
    if(!code)return toast('أدخل اسم/رمز الكود','error');
    const items=[];
    document.querySelectorAll('#codeRows .cr-row').forEach(row=>{
        const ns=row.querySelector('.cr-n'), ps=row.querySelector('.cr-p');
        const n=(ns?ns.value:'').trim();
        const p=ps?(parseFloat((ps.value||'').replace(/\s/g,'').replace(',','.'))||0):0;
        if(n&&n!=='__new__')items.push({n,...(p>0?{p}:{})});
    });
    if(!items.length)return toast('أضف سلعة واحدة على الأقل للكود','error');
    const idx=(window._codeEditIdx!=null)?window._codeEditIdx:-1;
    const dup=window._goodsCodes.findIndex((c,j)=>c.code===code&&j!==idx);
    if(dup>=0)return toast('يوجد كود بنفس الاسم','error');
    const rec={code,items};
    if(idx>=0&&window._goodsCodes[idx])window._goodsCodes[idx]=rec; else window._goodsCodes.push(rec);
    _persistGoodsCodes();
    closeModal('codeEditModal');
    toast('✅ حُفظ الكود «'+code+'»');
};
/* 🔖 ملء أسطر السلعة من كود (الأسماء + الأجرة المقترحة) — الوزن والعيار يُدخلان يدوياً */
window.applyGoodsCode=(codeName)=>{
    const c=(window._goodsCodes||[]).find(x=>x.code===codeName);
    if(!c||!c.items||!c.items.length)return;
    const box=document.getElementById('goodsRows'); if(box)box.innerHTML='';
    const head=document.getElementById('goodsColHead'); if(head)head.remove();
    c.items.forEach(it=>_addGoodsRow({n:it.n,w:'',k:'',p:it.p!=null?it.p:''}));
    _addGoodsRow();
    if(typeof _gRowsChanged==='function')_gRowsChanged();
    toast('🔖 عُبّئت سلع الكود «'+c.code+'» — أدخل الوزن والعيار');
};
window._refreshGoodsCodePicks=()=>{
    const sel=document.getElementById('goodsCodePick'); if(!sel)return;
    sel.innerHTML='<option value="">🔖 اختر كوداً لملء الأسطر…</option>'+(window._goodsCodes||[]).map(c=>`<option value="${String(c.code).replace(/"/g,'&quot;')}">🔖 ${c.code}</option>`).join('');
    sel.style.display=(window._goodsCodes||[]).length?'':'none';
};

/* ═══════════ 📷 صورة السلعة — التقاط/تحميل مع ضغط قوي قبل الرفع (حفظ الحصة) ═══════════ */
window._stagedGoodsImg=null;
/* ضغط الصورة: تصغير لأقصى بُعد ~1000px ثم JPEG بجودة تنخفض تدريجياً حتى تحت ~90KB */
window._compressImage=(file,maxDim=1000,quality=0.55)=>new Promise((resolve,reject)=>{
    try{
        const img=new Image(); const url=URL.createObjectURL(file);
        img.onload=()=>{ try{
            URL.revokeObjectURL(url);
            let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
            if(w>=h && w>maxDim){ h=Math.round(h*maxDim/w); w=maxDim; }
            else if(h>w && h>maxDim){ w=Math.round(w*maxDim/h); h=maxDim; }
            else if(w>maxDim){ h=Math.round(h*maxDim/w); w=maxDim; }
            const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
            cv.getContext('2d').drawImage(img,0,0,w,h);
            let q=quality, out=cv.toDataURL('image/jpeg',q);
            while(out.length>120000 && q>0.3){ q=Math.round((q-0.1)*100)/100; out=cv.toDataURL('image/jpeg',q); }
            resolve(out);
        }catch(e){ reject(e); } };
        img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error('img')); };
        img.src=url;
    }catch(e){ reject(e); }
});
window._onGoodsPhoto=(input)=>{
    const f=input&&input.files&&input.files[0]; if(!f){return;}
    if(!/^image\//.test(f.type)){ toast('اختر صورة صحيحة','error'); input.value=''; return; }
    toast('⏳ جارٍ ضغط الصورة…','info');
    _compressImage(f).then(dataURL=>{
        window._stagedGoodsImg=dataURL;
        _renderGoodsPhotoPreview();
        const kb=Math.round(dataURL.length*0.75/1024);
        toast('✅ صورة جاهزة ('+kb+' ك.ب تقريباً)','success');
    }).catch(()=>toast('تعذّر تجهيز الصورة','error'));
    input.value='';
};
window._clearGoodsPhoto=()=>{ window._stagedGoodsImg=null; _renderGoodsPhotoPreview(); };
/* طيّ/فتح قسم «معلومات إضافية» */
window._toggleMoreInfo=()=>{
    const sec=document.getElementById('goodsPhotoSec'); const chev=document.getElementById('moreInfoChev');
    if(!sec)return; const open=sec.style.display==='none';
    sec.style.display=open?'':'none';
    if(chev)chev.style.transform=open?'rotate(180deg)':'';
};
function _renderGoodsPhotoPreview(){
    const box=document.getElementById('goodsPhotoPreview'); if(!box)return;
    if(window._stagedGoodsImg){
        box.innerHTML=`<img src="${window._stagedGoodsImg}" style="max-width:110px;max-height:110px;border-radius:10px;border:1.5px solid var(--g500);object-fit:cover">
            <button type="button" onclick="_clearGoodsPhoto()" style="border:none;border-radius:8px;background:rgba(220,38,38,.12);color:#dc2626;font-weight:800;font-size:.7rem;padding:.35rem .6rem;cursor:pointer;font-family:Tajawal,sans-serif">✕ إزالة الصورة</button>`;
        box.style.display='flex';
    }else{ box.innerHTML=''; box.style.display='none'; }
    if(typeof _updGoodsTotal==='function')try{_updGoodsTotal();}catch(e){}
}
/* 🔍 عرض صورة سلعة من المخزون (محليّاً أولاً ثم من فايرباز عند الاتصال) */
window._viewGoodsImg=(imgId)=>{
    if(!imgId)return;
    const show=(dataURL)=>{
        if(!dataURL){ toast('الصورة غير متاحة دون اتصال','error'); return; }
        let ov=document.getElementById('imgViewOverlay');
        if(!ov){ ov=document.createElement('div'); ov.id='imgViewOverlay';
            ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:18px';
            ov.onclick=()=>ov.remove(); document.body.appendChild(ov); }
        ov.innerHTML=`<img src="${dataURL}" style="max-width:96%;max-height:90%;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6)">`;
        ov.style.display='flex';
    };
    let local=null; try{ local=localStorage.getItem('gp12_img_'+imgId); }catch(e){}
    if(local){ show(local); return; }
    toast('⏳ جارٍ تحميل الصورة…','info');
    if(window._loadGoodsImgFb){ window._loadGoodsImgFb(imgId).then(d=>{ if(d){try{localStorage.setItem('gp12_img_'+imgId,d);}catch(e){}} show(d); }).catch(()=>show(null)); }
    else show(null);
};
let _dollPaid=true; /* دائماً خالص في نظام السلعة */
window.setDollPaid=(v)=>{ _dollPaid=true; }; /* مُحيَّدة — أزرار خالص/غير خالص أُزيلت */
function _updDollarEq(){} /* مُحيَّدة — لا سعر صرف في نظام السلعة */
window.showDollarBalance=()=>{}; /* مُحيَّدة */
/* ── تبويبات نافذة السلعة: إظهار/إخفاء الأقسام ── */
const _GSECS=['secGoods','secRotor','secCash','secKass','secCashi','secCashiFee','secLiveKassi','secNote','goodsPhotoSec'];
/* 🗂️ فلترات السلعة: السلعة ظاهرة عند الفتح، وكل زر (حتى السلعة) يُظهر/يُخفي جدوله */
function _gSecShow(id,on){
    const e=document.getElementById(id); if(!e)return;
    e.style.display=on?'':'none';
    const b=document.querySelector(`#goodsTabs .gtab[data-sec="${id}"]`); if(b)b.classList.toggle('on',!!on);
}
window._toggleGoodsSec=(secId)=>{
    const e=document.getElementById(secId); if(!e)return;
    const open=e.style.display==='none';
    _gSecShow(secId,open);
    if(open){ setTimeout(()=>{ e.scrollIntoView({behavior:'smooth',block:'nearest'});
        const f=e.querySelector('input:not([type=file]),select'); if(f&&secId!=='goodsPhotoSec')f.focus({preventScroll:true}); },60); }
};
window._resetGoodsSecs=()=>{ _GSECS.forEach(id=>_gSecShow(id,id==='secGoods')); };
/* 🪪 بطاقة الزبون الاحترافية عند الضغط على اسمه في الدفتر */
window.openGoodsFor=(name)=>{
    const kind=(window._custKind||{})[name]||'market';
    const isWorkshop=kind==='workshop';
    const di=getCustBal(name,'دينار');
    const dO=getCustBal(name,'دولار');          /* ذهب 705 */
    const g2=getCustBal(name,'ذهب 24');
    const nOps=ops.filter(o=>(o.c||'').toLowerCase()===name.toLowerCase()&&o.t!=='شحن').length;

    const _f=(v,d)=>_truncNum(Math.abs(v),d).toLocaleString('fr-FR',{minimumFractionDigits:Math.min(d,2),maximumFractionDigits:Math.min(d,2)});
    const _bal=(v,unit,d,isDin)=>{
        if(Math.abs(v)<0.001)return'';
        const owed=v>0;
        const shown=isDin?fmtDin(Math.abs(v)):_f(v,d);
        /* 🎨 نفس اصطلاح دفتر الديون: يسالك (موجب) = أخضر · تسالو (سالب) = أحمر */
        return`<div style="flex:1;min-width:88px;background:${owed?'rgba(22,163,74,.08)':'rgba(220,38,38,.08)'};
            border:1.5px solid ${owed?'rgba(22,163,74,.35)':'rgba(220,38,38,.35)'};border-radius:12px;padding:.55rem .4rem;text-align:center">
            <div style="font-size:1.05rem;font-weight:900;color:${owed?'#16a34a':'#dc2626'};direction:ltr">${shown}</div>
            <div style="font-size:.58rem;color:var(--t3);font-weight:700;margin-top:.1rem">${unit}</div>
            <div style="font-size:.56rem;font-weight:800;color:${owed?'#16a34a':'#dc2626'}">${owed?'نسالو':'يسالي'}</div>
        </div>`;
    };
    const balCards=[_bal(di,'دينار',0,true),_bal(dO,'ذهب 705 (غ)',2,false),_bal(g2,'ذهب 24 (غ)',2,false)].filter(Boolean).join('')
        ||`<div style="flex:1;text-align:center;padding:.7rem;color:#16a34a;font-weight:800;font-size:.85rem;background:rgba(22,163,74,.06);border-radius:12px">✅ الحساب صافٍ — لا ديون</div>`;

    const tagColor=isWorkshop?'#c2410c':'#0369a1';
    const tagBg=isWorkshop?'rgba(194,65,12,.12)':'rgba(3,105,161,.12)';
    const tagLabel=isWorkshop?'🔧 ورشة':'🏪 سوق';
    const actLabel='➕ إضافة معاملة';
    const actType=isWorkshop?'buy':'sell';

    let ov=document.getElementById('custCardOverlay');
    if(!ov){
        ov=document.createElement('div');
        ov.id='custCardOverlay';
        ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('pointerdown',e=>{if(e.target===ov)ov._os=true;});
        ov.addEventListener('pointerup',e=>{if(e.target===ov&&ov._os){ov.classList.remove('active');}ov._os=false;});
    }
    ov.innerHTML=`<div class="modal" style="max-width:420px">
        <div class="modal-handle"></div>
        <div style="text-align:center;margin-bottom:.6rem">
            <div style="width:56px;height:56px;margin:0 auto .4rem;border-radius:50%;background:linear-gradient(135deg,var(--g400),var(--g600));display:flex;align-items:center;justify-content:center;font-size:1.6rem;color:#fff;box-shadow:0 4px 14px rgba(245,158,11,.35)">👤</div>
            <div style="font-size:1.2rem;font-weight:900;color:var(--t)">${name}</div>
            <span style="display:inline-block;margin-top:.25rem;font-size:.66rem;font-weight:900;color:${tagColor};background:${tagBg};padding:.15rem .6rem;border-radius:1rem">${tagLabel}</span>
            <span style="display:inline-block;margin-top:.25rem;font-size:.62rem;color:var(--t3);margin-right:.3rem">${nOps} معاملة</span>
        </div>

        <div style="font-size:.66rem;font-weight:800;color:var(--t3);margin:.3rem 0 .35rem;text-align:right">💰 الأرصدة الحالية</div>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.7rem">${balCards}</div>

        <div style="display:flex;flex-direction:column;gap:.45rem">
            ${window._userRole!=='employee'?`<button onclick="document.getElementById('custCardOverlay').classList.remove('active');openDollar('${actType}','${name.replace(/'/g,"\\'")}')"
                style="width:100%;padding:.8rem;border:none;border-radius:12px;font-family:Tajawal,sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;color:#fff;background:linear-gradient(135deg,${isWorkshop?'#ea580c,#c2410c':'#0ea5e9,#0369a1'});box-shadow:0 4px 14px ${isWorkshop?'rgba(234,88,12,.3)':'rgba(3,105,161,.3)'}">${actLabel}</button>`:''}

            <div style="display:flex;gap:.45rem">
                <button onclick="document.getElementById('custCardOverlay').classList.remove('active');openSettle('${name.replace(/'/g,"\\'")}')"
                    style="flex:1;padding:.65rem;border:1.5px solid var(--g500);border-radius:12px;background:transparent;color:var(--g600);font-family:Tajawal,sans-serif;font-weight:900;font-size:.82rem;cursor:pointer">تصفية</button>
                <button onclick="document.getElementById('custCardOverlay').classList.remove('active');viewCustomerLogDirect('${name.replace(/'/g,"\\'")}')"
                    style="flex:1;padding:.65rem;border:1.5px solid #7c3aed;border-radius:12px;background:transparent;color:#7c3aed;font-family:Tajawal,sans-serif;font-weight:900;font-size:.82rem;cursor:pointer">عرض السجل</button>
            </div>
            ${window._userRole!=='employee'?`<button onclick="_portalWaFor('${name.replace(/'/g,"\\'")}')"
                style="width:100%;padding:.65rem;border:none;border-radius:12px;background:#25D366;color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.85rem;cursor:pointer"><i class="fab fa-whatsapp"></i> إرسال كود البورتال</button>`:''}
            <button onclick="_xferFromCard('${name.replace(/'/g,"\\'")}')"
                style="width:100%;padding:.65rem;border:1.5px solid #0d9488;border-radius:12px;background:transparent;color:#0d9488;font-family:Tajawal,sans-serif;font-weight:900;font-size:.82rem;cursor:pointer">تحويل لزبون</button>
            <button onclick="document.getElementById('custCardOverlay').classList.remove('active')"
                style="width:100%;padding:.55rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;font-size:.78rem;cursor:pointer">إغلاق</button>
        </div>
    </div>`;
    ov.classList.add('active');
};
window.openDollar=(t,prefillName)=>{
    const _title=document.getElementById('dollarTitle');
    /* رأس مصغّر — أخضر للشراء · أحمر للبيع · بنفس الأبعاد في الاثنين */
    const _grad=t==='buy'?'linear-gradient(135deg,#16a34a,#15803d)':'linear-gradient(135deg,#dc2626,#b91c1c)';
    const _sub=t==='buy'?'أدخل معلومات السلعة الجديدة':'بيع سلعة من المخزون';
    _title.innerHTML='<span class="dm-cart">'+(t==='buy'?'🛒':'🏷️')+'</span><div><div class="dm-ttl">'+(t==='buy'?'شراء سلعة':'بيع سلعة')+'</div><div class="dm-sub">'+_sub+'</div></div>';
    _title.style.cssText='margin:-1rem -1rem .55rem;padding:.4rem .9rem;padding-top:calc(.4rem + env(safe-area-inset-top,0px));background:'+_grad+';color:#fff;border-radius:22px 22px 0 0;box-shadow:0 2px 8px rgba(0,0,0,.12)';
    const _gc=document.getElementById('goodsCustomer');
    _gc.value=prefillName||'';
    _gc.placeholder=t==='buy'?'👤 اسم الزبون — اشتريت منه':'👤 اسم الزبون — بعت له (اختياري)';
    _gc.style.borderColor=t==='buy'?'#16a34a':'#dc2626';
    /* 🔥 كاصي حي: يظهر عند البيع فقط (الزبون يعطيني خاماً) */
    const _lkTab=document.getElementById('tabLiveKassi');
    if(_lkTab)_lkTab.classList.toggle('gt-hide',t!=='sell');
    document.getElementById('dollarModal').classList.toggle('sell',t==='sell');
    const _lkW=document.getElementById('liveKassiW'); if(_lkW)_lkW.value='';
    const _gn=document.getElementById('goodsNote'); if(_gn)_gn.value='';
    document.getElementById('goodsRows').innerHTML='';{const _h=document.getElementById('goodsColHead');if(_h)_h.remove();}
    _addGoodsRow();
    if(typeof _refreshGoodsCodePicks==='function')_refreshGoodsCodePicks();
    /* 📷 صورة السلعة: قسم «معلومات إضافية» مطويّ افتراضياً في الشراء والبيع */
    window._stagedGoodsImg=null; if(typeof _renderGoodsPhotoPreview==='function')_renderGoodsPhotoPreview();
    const _ps=document.getElementById('goodsPhotoSec'); if(_ps)_ps.style.display='none';
    const _chev=document.getElementById('moreInfoChev'); if(_chev)_chev.style.transform='';
    const _mib=document.getElementById('moreInfoBar'); if(_mib)_mib.style.display='';
    ['goodsCash'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
    window._resetRotRows();
    const _cl=document.getElementById('goodsCashLbl');
    if(_cl)_cl.textContent=(t==='buy'?'دفعت دينار':'أخذت دينار');
    const _kl=document.getElementById('kassLbl');
    if(_kl)_kl.textContent=(t==='buy'?'دفعت لاكاص (تدفعه للزبون)':'أخذت لاكاص (تأخذه من الزبون)');
    const _kb=document.getElementById('kassRows');
    if(_kb){_kb.innerHTML='';window._addKassRow();}
    ['cashiAmt','cashiRate'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
    const _ccl=document.getElementById('cashiLbl');
    if(_ccl)_ccl.textContent=(t==='buy'?'دفعت كاصي بالصوارد':'قبضت كاصي بالصوارد');
    const _cfl=document.getElementById('cashiFeeLbl');
    if(_cfl)_cfl.textContent=(t==='buy'?'دفعت أجرة بالكاصي (منه)':'أجرة بالكاصي (له)');
    const _cfb=document.getElementById('cashiFeeRows');
    if(_cfb){_cfb.innerHTML='';window._addCashiFeeRow();}
    const _ce=document.getElementById('cashiEq'); if(_ce)_ce.textContent='';
    if(window._resetGoodsSecs)window._resetGoodsSecs();
    _updGoodsTotal();
    _dollPaid=true;
    document.getElementById('dollarModal').classList.add('active');
    setTimeout(()=>document.getElementById('goodsCustomer').focus(),350);
};
/* ── أسطر السلعة الديناميكية ── */
function _addGoodsRow(vals){
    const box=document.getElementById('goodsRows');
    if(!box||box.children.length>=30)return;
    const div=document.createElement('div');
    div.className='g-row g-cols';
    div.innerHTML=`
        <select class="g-n" style="flex:1.4;margin:0;min-width:0">${_goodsOptions(vals&&vals.n?String(vals.n):'')}</select>
        <input type="text" inputmode="decimal" class="g-w" placeholder="الوزن" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:center">
        <input type="text" inputmode="decimal" class="g-k" placeholder="العيار" dir="ltr" style="flex:.85;margin:0;min-width:0;text-align:center">
        <input type="text" inputmode="decimal" class="g-p" placeholder="الأجرة" dir="ltr" style="flex:1.1;margin:0;min-width:0;text-align:center">
        <span class="g-eq"></span>
        <button type="button" class="g-del" style="width:26px;height:34px;flex-shrink:0;border:none;border-radius:8px;background:rgba(220,38,38,.1);color:#dc2626;font-size:.9rem;cursor:pointer;padding:0" title="حذف السطر">✕</button>`;
    div.querySelector('select.g-n').addEventListener('change',function(){_handleGoodsSelect(this);_gRowsChanged();});
    div.querySelectorAll('input').forEach(inp=>{
        inp.addEventListener('input',()=>{ liveNum(inp);_gRowsChanged(); });
    });
    div.querySelector('.g-del').addEventListener('click',()=>{
        div.remove();
        /* أبقِ سطراً واحداً على الأقل */
        if(!box.children.length)_addGoodsRow();
        _gRowsChanged();
    });
    if(vals){
        div.querySelector('.g-w').value=vals.w||'';
        div.querySelector('.g-k').value=vals.k||'';
        div.querySelector('.g-p').value=vals.p||'';
    }
    box.appendChild(div);
}
function _rowVal(row,cls){ const el=row.querySelector(cls); return el?el.value.trim():''; }
function _rowNum(row,cls){ const el=row.querySelector(cls); return el?(parseFloat(el.value.replace(/\s/g,'').replace(/,/g,'.'))||0):0; }
function _gRowsChanged(){
    const box=document.getElementById('goodsRows'); if(!box)return;
    const last=box.lastElementChild;
    /* إضافة تلقائية: بمجرد الكتابة في السطر الأخير يظهر سطر جديد */
    if(last&&(_rowVal(last,'.g-n')||_rowVal(last,'.g-w')||_rowVal(last,'.g-k')||_rowVal(last,'.g-p')))_addGoodsRow();
    box.querySelectorAll('.g-row').forEach(row=>{const w=_rowNum(row,'.g-w'),k=_rowNum(row,'.g-k'),e=row.querySelector('.g-eq');
        if(e)e.textContent=(w>0&&k>0)?fmt(w*k/705,2):'';});
    _updGoodsTotal();
}
function _readGoodsRows(loose){
    const items=[];
    let rowIdx=0;
    document.querySelectorAll('#goodsRows .g-row').forEach(row=>{
        rowIdx++;
        const n=_rowVal(row,'.g-n'), w=_rowNum(row,'.g-w'), k=_rowNum(row,'.g-k'), p=_rowNum(row,'.g-p');
        /* p = سعر الأجرة للغرام الواحد (دج/غ) · fv = الأجرة الكلية للسطر = الوزن × السعر */
        if(w>0&&k>0&&(n||loose))items.push({n:n||'',_row:rowIdx,w,k,p:p>0?p:0,fv:Math.round(w*(p>0?p:0)),eq:Math.round(w*k/705*1000)/1000});
    });
    return items;
}
/* 💵 دفع كاصي بالدينار: المبلغ ÷ السعر = وزن مكافئ (705) · المبلغ يدخل السيولة */
function _readCashiCash(){
    const amt=readNum('cashiAmt'),rate=readNum('cashiRate');
    if(!(amt>0&&rate>0))return null;
    return {amt,rate,eq:Math.round(amt/rate*1000)/1000};
}
/* ⚱️ دفع أجرة بالكاصي: (وزن×عيار÷705)×سعر = دينار · السبيكة تدخل مخزون 705 */
window._addCashiFeeRow=(vals)=>{
    const box=document.getElementById('cashiFeeRows');
    if(!box||box.children.length>=20)return;
    const div=document.createElement('div');
    div.className='cf-row cf-cols';
    div.innerHTML=`
        <input type="text" inputmode="decimal" class="cf-w" placeholder="⚖️ الوزن" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:right">
        <input type="text" inputmode="decimal" class="cf-k" placeholder="🏷️ العيار" dir="ltr" style="flex:.9;margin:0;min-width:0;text-align:right">
        <input type="text" inputmode="decimal" class="cf-p" placeholder="💰 السعر/غ" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:right">
        <span class="cf-eq"></span>`;
    div.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{liveNum(inp);_cashiFeeChanged();}));
    if(vals){div.querySelector('.cf-w').value=vals.w||'';div.querySelector('.cf-k').value=vals.k||'';div.querySelector('.cf-p').value=vals.p||'';}
    box.appendChild(div);
};
function _cashiFeeChanged(){
    const box=document.getElementById('cashiFeeRows'); if(!box)return;
    box.querySelectorAll('.cf-row').forEach(row=>{
        const w=_rowNum(row,'.cf-w'),k=_rowNum(row,'.cf-k'),p=_rowNum(row,'.cf-p');
        row.querySelector('.cf-eq').innerHTML=(w>0&&k>0&&p>0)?('<bdi dir="ltr">'+fmt(Math.round(w*k/705*p),0)+'</bdi> دج'):'';
    });
    const last=box.lastElementChild;
    if(last&&(_rowVal(last,'.cf-w')||_rowVal(last,'.cf-k')||_rowVal(last,'.cf-p')))window._addCashiFeeRow();
    _updGoodsTotal();
}
function _readCashiFee(){
    const items=[];
    document.querySelectorAll('#cashiFeeRows .cf-row').forEach(row=>{
        const w=_rowNum(row,'.cf-w'),k=_rowNum(row,'.cf-k'),p=_rowNum(row,'.cf-p');
        if(w>0&&k>0&&p>0)items.push({w,k,p,eq:Math.round(w*k/705*1000)/1000,din:Math.round(w*k/705*p)});
    });
    return {items,din:items.reduce((s,it)=>s+it.din,0),eq:Math.round(items.reduce((s,it)=>s+it.eq,0)*1000)/1000};
}
/* ⚱️ لاكاص: أسطر وزن + عيار بإضافة تلقائية — مكافئ 705 يدخل الديون */
window._addKassRow=(vals)=>{
    const box=document.getElementById('kassRows');
    if(!box||box.children.length>=20)return;
    const div=document.createElement('div');
    div.className='ks-row ks-cols';
    div.innerHTML=`
        <input type="text" inputmode="decimal" class="ks-w" placeholder="⚖️ الوزن" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:right">
        <input type="text" inputmode="decimal" class="ks-k" placeholder="🏷️ العيار" dir="ltr" style="flex:1;margin:0;min-width:0;text-align:right">
        <span class="ks-eq"></span>`;
    div.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{liveNum(inp);_kassChanged();}));
    if(vals){div.querySelector('.ks-w').value=vals.w||'';div.querySelector('.ks-k').value=vals.k||'';}
    box.appendChild(div);
};
function _kassChanged(){
    const box=document.getElementById('kassRows'); if(!box)return;
    /* مكافئ كل سطر يظهر بجانبه فوراً */
    box.querySelectorAll('.ks-row').forEach(row=>{
        const w=_rowNum(row,'.ks-w'),k=_rowNum(row,'.ks-k');
        row.querySelector('.ks-eq').innerHTML=(w>0&&k>0)?('<bdi dir="ltr">'+fmt(Math.round(w*k/705*1000)/1000,2)+'</bdi> غ'):'';
    });
    const last=box.lastElementChild;
    if(last&&(_rowVal(last,'.ks-w')||_rowVal(last,'.ks-k')))window._addKassRow();
    _updGoodsTotal();
}
function _readKass(){
    const items=[];
    document.querySelectorAll('#kassRows .ks-row').forEach(row=>{
        const w=_rowNum(row,'.ks-w'),k=_rowNum(row,'.ks-k');
        if(w>0&&k>0)items.push({w,k,eq:Math.round(w*k/705*1000)/1000});
    });
    return {items,eq:Math.round(items.reduce((s,it)=>s+it.eq,0)*1000)/1000};
}
/* ♻️ روتور الشراء: يُختار من المخزون ويطابقه تماماً (الاسم + العيار + الأجرة) */
function _rotGroups(){
    const m={};
    (typeof goodsStock!=='undefined'&&Array.isArray(goodsStock)?goodsStock:[]).forEach(g=>{
        const w=Number(g.w)||0; if(w<=0.0005)return;
        const k=Number(g.k)||0, p=Number(g.p)||0, key=g.n+'|'+k+'|'+p;
        (m[key]||(m[key]={key,n:g.n,k,p,w:0})).w+=w;
    });
    return Object.values(m).map(x=>({...x,w:Math.round(x.w*1000)/1000})).sort((a,b)=>String(a.n).localeCompare(String(b.n),'ar')||a.k-b.k||a.p-b.p);
}
function _rotIsBuy(){ const m=document.getElementById('dollarModal'); return !!(m&&!m.classList.contains('sell')); }
function _rotGroupOf(key){ return key?_rotGroups().find(x=>x.key===key)||null:null; }
function _rotOptsBuy(selKey){
    const gs=_rotGroups();
    return '<option value="">'+(gs.length?'من المخزون…':'المخزون فارغ')+'</option>'+gs.map(g=>`<option value="${String(g.key).replace(/"/g,'&quot;')}"${g.key===selKey?' selected':''}>${g.n} · ${g.k}</option>`).join('');
}
/* سطر روتور: كلما اخترت واحداً يظهر سطر جديد تحته */
window._addRotRow=(vals)=>{
    const box=document.getElementById('rotRows');
    if(!box||box.children.length>=20)return;
    const isBuy=_rotIsBuy();
    const wrap=document.createElement('div');
    wrap.className='rt-wrap';
    wrap.innerHTML=`<div class="gtr rt-row rot-cols">
        <select class="rt-n" style="margin:0;min-width:0"></select>
        <input type="text" inputmode="decimal" class="rt-w" placeholder="الوزن" dir="ltr" style="margin:0;min-width:0;text-align:center">
        <input type="text" inputmode="decimal" class="rt-k" placeholder="العيار" dir="ltr" style="margin:0;min-width:0;text-align:center">
        <input type="text" inputmode="decimal" class="rt-p" placeholder="الأجرة" dir="ltr" style="margin:0;min-width:0;text-align:center">
        <button type="button" class="rt-del" title="حذف السطر">✕</button>
    </div><div class="rt-info"></div>`;
    const sel=wrap.querySelector('.rt-n');
    sel.innerHTML=isBuy?_rotOptsBuy(vals&&vals.key):_goodsOptions((vals&&vals.n)||'').replace('السلعة…','اسم الروتور…');
    ['.rt-k','.rt-p'].forEach(c=>{const e=wrap.querySelector(c); e.readOnly=isBuy; e.classList.toggle('rot-lock',isBuy);});
    sel.addEventListener('change',()=>{
        if(isBuy){
            const g=_rotGroupOf(sel.value);
            wrap.querySelector('.rt-k').value=g?g.k:''; wrap.querySelector('.rt-p').value=g?g.p:'';
            if(!g)wrap.querySelector('.rt-w').value='';
        }else _handleGoodsSelect(sel);
        _rotChanged();
    });
    wrap.querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>{liveNum(i);_rotChanged();}));
    wrap.querySelector('.rt-del').addEventListener('click',()=>{ wrap.remove(); if(!box.children.length)window._addRotRow(); _rotChanged(); });
    if(vals){
        wrap.querySelector('.rt-w').value=vals.w||'';
        wrap.querySelector('.rt-k').value=vals.k||'';
        wrap.querySelector('.rt-p').value=vals.p||'';
    }
    box.appendChild(wrap);
};
window._resetRotRows=()=>{
    const box=document.getElementById('rotRows'); if(!box)return;
    box.innerHTML=''; window._addRotRow();
    const fw=document.getElementById('rfW'),ff=document.getElementById('rfFee'); if(fw)fw.textContent='—'; if(ff)ff.textContent='—';
};
function _rotChanged(){
    const box=document.getElementById('rotRows'); if(!box)return;
    const last=box.lastElementChild;
    if(last&&(last.querySelector('.rt-n').value||_rowVal(last,'.rt-w')))window._addRotRow();
    const isBuy=_rotIsBuy(), used={};
    box.querySelectorAll('.rt-wrap').forEach(wrap=>{
        const info=wrap.querySelector('.rt-info'), sv=wrap.querySelector('.rt-n').value, w=_rowNum(wrap,'.rt-w');
        if(!isBuy){ info.innerHTML=(w>0&&(!sv||sv==='__new__'))?'<span class="rt-bad">⛔ اختر اسم السلعة اللي يدخل بيها للمخزون</span>':''; return; }
        const g=_rotGroupOf(sv);
        if(!g){ info.innerHTML=w>0?'<span class="rt-bad">⛔ اختر السلعة من المخزون</span>':''; return; }
        const left=Math.round((g.w-(used[g.key]||0))*1000)/1000;
        used[g.key]=(used[g.key]||0)+(w>0?w:0);
        let h=`<span>💡 متوفر <bdi dir="ltr">${fmt(Math.max(0,left),2)}</bdi> غ · عيار ${g.k} · <bdi dir="ltr">${fmt(g.p,0)}</bdi> دج/غ <button type="button" class="rt-fill">تعبئة</button></span>`;
        if(w>0)h+=w>left+0.0005?'<span class="rt-bad">⛔ أكبر من المتوفر</span>':`<span class="rt-ok">✅ يبقى <bdi dir="ltr">${fmt(left-w,2)}</bdi> غ</span>`;
        info.innerHTML=h;
        info.querySelector('.rt-fill').onclick=()=>{ wrap.querySelector('.rt-w').value=String(Math.max(0,left)).replace('.',','); _rotChanged(); };
    });
    const rot=_readRotor();
    const fw=document.getElementById('rfW'),ff=document.getElementById('rfFee');
    if(fw)fw.innerHTML=rot?('<bdi dir="ltr">'+fmt(rot.w,2)+'</bdi> غ'):'—';
    if(ff)ff.innerHTML=rot&&rot.fv?('<bdi dir="ltr">'+fmt(rot.fv,0)+'</bdi> دج'):'—';
    _updGoodsTotal();
}
/* سطور الروتور المكتملة (وزن > 0) */
function _readRotRows(){
    const out=[], isBuy=_rotIsBuy();
    document.querySelectorAll('#rotRows .rt-wrap').forEach(wrap=>{
        const w=_rowNum(wrap,'.rt-w'),k=_rowNum(wrap,'.rt-k'),p=_rowNum(wrap,'.rt-p'),sv=wrap.querySelector('.rt-n').value;
        if(!(w>0))return;
        let n='',key='';
        if(isBuy){ const g=_rotGroupOf(sv); if(g){n=g.n;key=g.key;} }
        else n=(sv&&sv!=='__new__')?sv:'';
        out.push({n,key,w,k,p:p>0?p:0,fv:Math.round(w*(p>0?p:0)),eq:Math.round(w*k/705*1000)/1000});
    });
    return out;
}
/* ♻️ الروتور (مرتجع): في الشراء يخرج من المخزون، وفي البيع يدخل إليه.
   يُحفظ كمجموع (w,k,p,fv,eq) للعرض، والسطور في items */
function _readRotor(){
    const rs=_readRotRows().filter(r=>r.k>0);
    if(!rs.length)return null;
    const w=Math.round(rs.reduce((s,r)=>s+r.w,0)*1000)/1000;
    const eq=Math.round(rs.reduce((s,r)=>s+r.eq,0)*1000)/1000;
    const fv=rs.reduce((s,r)=>s+r.fv,0);
    const ks=[...new Set(rs.map(r=>r.k))], ps=[...new Set(rs.map(r=>r.p))];
    const agg={w,k:ks.length===1?ks[0]:Math.round(eq*705/w),p:ps.length===1?ps[0]:Math.round(fv/w),fv,eq};
    if(rs.length===1&&rs[0].n)agg.n=rs[0].n;
    agg.items=rs.map(r=>({...(r.n?{n:r.n}:{}),w:r.w,k:r.k,p:r.p,fv:r.fv,eq:r.eq}));
    return agg;
}
/* الوزن المتاح في المخزون لاسم سلعة معيّن */
function _stockAvail(name){ return goodsStock.filter(g=>g.n===name).reduce((s,g)=>s+(g.w||0),0); }
/* المتاح من سلعة بعيار محدّد (حارس العيار) */
function _stockAvailK(name,karat){ return goodsStock.filter(g=>g.n===name&&Number(g.k)===Number(karat)).reduce((s,g)=>s+(g.w||0),0); }
function _updGoodsTotal(){
    const _tt=document.getElementById('dollarTitle');
    const isBuyNow=!!(_tt&&_tt.textContent.includes('شراء'));
    const items=_readGoodsRows(true); /* المجاميع تحسب كل سطر رقمي حتى قبل اختيار الاسم */
    const rot=_readRotor();
    const w=items.reduce((s,it)=>s+it.w,0);
    const eq=items.reduce((s,it)=>s+it.eq,0);
    const fee=items.reduce((s,it)=>s+it.fv,0);
    const el=document.getElementById('goodsTotal');
    if(!el)return;
    const cash=readNum('goodsCash');
    const kass=_readKass();
    const cashiCash=_readCashiCash();
    const cashiFee=_readCashiFee();
    const _ce=document.getElementById('cashiEq');
    if(_ce)_ce.innerHTML=cashiCash?('<bdi dir="ltr">'+fmt(cashiCash.eq,2)+'</bdi> غ'):'';
    const lkW=(!isBuyNow&&document.getElementById('liveKassiW'))?readNum('liveKassiW'):0;
    /* خانة المكافئ في كل سطر سلعة */
    document.querySelectorAll('#goodsRows .g-row').forEach(row=>{const rw=_rowNum(row,'.g-w'),rk=_rowNum(row,'.g-k'),e=row.querySelector('.g-eq');
        if(e)e.textContent=(rw>0&&rk>0)?fmt(rw*rk/705,2):'';});
    /* تذييلات الجداول */
    const _st=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
    const _sh=(id,v,u)=>{const e=document.getElementById(id);if(e)e.innerHTML=v>0?'<bdi dir="ltr">'+fmt(v,u==='دج'?0:2)+'</bdi> '+u:'—';};
    _sh('gfW',w,'غ'); _sh('gfEq',eq,'غ'); _sh('kfEq',kass.eq,'غ'); _sh('cfEq',cashiFee.eq,'غ'); _sh('cfDin',cashiFee.din,'دج');
    /* علامات الفلترات: عدد/✓ لكل قسم فيه بيانات */
    const _note=(document.getElementById('goodsNote')||{}).value||'';
    const _bd={secGoods:items.length||'',secRotor:rot?(rot.items?rot.items.length:'✓'):'',secCash:cash>0?'✓':'',secKass:kass.items.length||'',
        secCashi:cashiCash?'✓':'',secCashiFee:cashiFee.items.length||'',secLiveKassi:lkW>0?'✓':'',secNote:_note.trim()?'✓':'',goodsPhotoSec:window._stagedGoodsImg?'📷':''};
    Object.keys(_bd).forEach(k=>{const b=document.getElementById('gtb-'+k);if(b){b.textContent=_bd[k];b.classList.toggle('has',!!_bd[k]);}});
    /* رصيد الزبون الحالي */
    const cust=((document.getElementById('goodsCustomer')||{}).value||'').trim();
    const _bi=(t)=>`<bdi dir="ltr">${t}</bdi>`;
    const _bal=(v,isDin)=>Math.abs(v)<0.001?'':`<b style="color:${v>0?'#16a34a':'#dc2626'}">${v>0?'نسالو':'يسالي'} ${isDin?_bi(fmt(Math.abs(v),0))+' دج':_bi(fmt(Math.abs(v),2))+' غ'}</b>`;
    let bG=0,bD=0;
    if(cust&&typeof getCustBal==='function'){bG=getCustBal(cust,'دولار')||0;bD=getCustBal(cust,'دينار')||0;}
    const cb=document.getElementById('goodsCustBal');
    if(cb){ if(!cust)cb.innerHTML='';
        else{const parts=[_bal(bG,false),_bal(bD,true)].filter(Boolean);
            cb.innerHTML='رصيدو ضرك: '+(parts.length?parts.join(' · '):'<b style="color:#16a34a">صافي ✓</b>');} }
    /* 🧾 الملخص — نفس حساب الحفظ: الشراء يُنقص دين الزبون (يسالي) والبيع يزيده (نسالو) */
    const rows=[];
    const g=(v)=>_bi(fmt(v,2))+' غ', dz=(v)=>_bi(fmt(v,0))+' دج';
    if(eq>0.001||fee>0)rows.push(['🛍️ السلعة',eq>0.001?g(eq):'',fee>0?dz(fee):'']);
    if(rot)rows.push(['🔄 روتور',g(-rot.eq),rot.fv>0?dz(-rot.fv):'']);
    if(kass.eq>0)rows.push([`⚱️ لاكاص (${isBuyNow?'دفعت':'أخذت'})`,g(-kass.eq),'']);
    if(cash>0)rows.push([`💵 أجرة (${isBuyNow?'دفعت':'أخذت'} دينار)`,'',dz(-cash)]);
    if(cashiCash&&cashiCash.amt>0)rows.push(['💴 كاصي بالصوارد',g(-cashiCash.eq),'']);
    if(cashiFee&&cashiFee.din>0)rows.push(['🤲 اجرة بالكاصي','',dz(-cashiFee.din)]);
    if(lkW>0)rows.push(['🔥 كاصي حي',g(-lkW)+' (مؤقت)','']);
    if(!rows.length){ el.innerHTML='<div class="gs-empty">لم تُدخل شيئاً بعد</div>'; return; }
    const remG=eq-(rot?rot.eq:0)-kass.eq-(cashiCash?cashiCash.eq:0)-lkW;
    const remD=fee-(rot?rot.fv:0)-cash-(cashiFee?cashiFee.din:0);
    const sg=isBuyNow?-1:1;
    const aG=bG+sg*remG, aD=bD+sg*remD;
    const _rem=(v,isDin)=>Math.abs(v)<0.001?'0':(isDin?dz(v):g(v));
    const _aft=(v,isDin)=>Math.abs(v)<0.001?'<span style="color:#16a34a">صافي</span>':_bal(v,isDin);
    el.innerHTML=`<div class="gs-t">🧾 الملخص</div><table>
        ${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}
        <tr class="gs-r"><td>الباقي</td><td>${_rem(remG,false)}</td><td>${_rem(remD,true)}</td></tr>
        ${cust?`<tr class="gs-a"><td>${cust} بعد الحفظ</td><td>${_aft(aG,false)}</td><td>${_aft(aD,true)}</td></tr>`:''}
    </table>`;
}
window.saveDollar=()=>{
    const cust=document.getElementById('goodsCustomer').value.trim();
    const isBuy=document.getElementById('dollarTitle').textContent.includes('شراء');
    /* 🔥 اقرأ الكاصي الحي أولاً (بيع فقط) */
    const _lkW=!isBuy?readNum('liveKassiW'):0;
    const loose=_readGoodsRows(true);
    /* لا تمنع لو الصف فارغ والكاصي الحي وحده موجود */
    const hasRealRow=loose.some(it=>(it.w||0)>0);
    const noName=loose.find(it=>!it.n&&(it.w||0)>0);
    if(noName)return toast(`⚠️ اختر اسم السلعة في السطر ${noName._row} — أضف الأسماء من ⚙ الإعدادات أو اختر «＋ اسم جديد…» من القائمة`,'error');
    const items=loose.filter(it=>it.n&&(it.w||0)>0);
    if(!cust)return toast('أدخل اسم الزبون','error');
    const rot=_readRotor();
    /* ♻️ الروتور: الشراء → كل سطر يطابق سلعة في المخزون (الاسم + العيار + الأجرة) ولا يتجاوز وزنها
                    البيع  → كل سطر يحتاج اسم السلعة اللي يدخل بيها للمخزون */
    {
        const _rr=_readRotRows();
        if(isBuy){
            const _used={};
            for(const r of _rr){
                const g=_rotGroupOf(r.key);
                if(!g)return toast('⚠️ الروتور: اختر السلعة من المخزون في كل سطر','error');
                _used[g.key]=(_used[g.key]||0)+r.w;
                if(_used[g.key]>g.w+0.0005)return toast(`⚠️ الروتور «${g.n}» أكبر من المتوفر في المخزون (${fmt(g.w,2)} غ)`,'error');
            }
        }else if(_rr.some(r=>!r.n))return toast('⚠️ الروتور: اختر اسم السلعة اللي يدخل بيها للمخزون','error');
    }
    const cash=readNum('goodsCash')>0?readNum('goodsCash'):0;
    const kass=_readKass();
    const cashiCash=_readCashiCash();
    const cashiFee=_readCashiFee();
    if(!items.length&&!rot&&!cash&&!kass.eq&&!cashiCash&&!cashiFee.eq&&!(_lkW>0))return toast('أدخل سطراً مكتملاً واحداً على الأقل','error');
    /* المتاح بمكافئ 705 من كل مخزن (عيار 1000 يستعمل مخزون 24)
       🔒 يُحسب مخزون المستخدم الحالي فقط — الأدمين لا يَعُدّ سبائك الموظفين والعكس */
    const _me=window._currentUser, _isEmp=window._userRole==='employee';
    const _mineBar=(b)=> _isEmp ? (b.empOwner===_me) : (!b.empOwner);
    const _av705=()=>(g730||[]).filter(_mineBar).reduce((s,b)=>s+(b.w||0)*((b.k||730)/705),0);
    const _av24 =()=>(g24 ||[]).filter(_mineBar).reduce((s,b)=>s+(b.w||0)*((b.k||1000)/705),0);
    /* يفصل بنود الدفع حسب المخزن المستهدف */
    const _needByPool=(its)=>{
        let n705=0,n24=0;
        (its||[]).forEach(it=>{
            const k=Number(it.k)||705, e=(Number(it.w)||0)*k/705;
            if(k>=999)n24+=e; else n705+=e;
        });
        return {n705:Math.round(n705*1000)/1000,n24:Math.round(n24*1000)/1000};
    };
    /* الشراء: أخذ الدينار يخرج من السيولة — تحقق من الكفاية */
    if(isBuy&&cash>0&&B.دينار<cash-0.001)return toast('⚠️ السيولة (الدينار) غير كافية لهذا الأخذ','error');
    /* 🔒 دفع أجرة بالكاصي عند الشراء: كل سبيكة تُعطى يجب أن توجد في مخزونك بنفس
       الوزن والعيار بالضبط — لا قصّ ولا خصم من سبيكة أخرى (كحارس الرافيناج) */
    if(isBuy&&cashiFee.items&&cashiFee.items.length){
        const _used=new Set();
        const _wEq=(a,b)=>Math.abs((a||0)-(b||0))<0.005;
        const _kEq=(a,b)=>Math.round(a||0)===Math.round(b||0);
        for(const it of cashiFee.items){
            const w=Number(it.w)||0, k=Number(it.k)||0;
            const pool=(k>=999)?(g24||[]):(g730||[]);
            const bar=pool.find(b=>!_used.has(b.id)&&_mineBar(b)&&_wEq(b.w,w)&&_kEq(b.k,k));
            if(!bar)
                return toast(`⚠️ أجرة الكاصي: لا توجد سبيكة بوزن ${fmt(w,2)} غ وعيار ${Math.round(k)} في مخزونك — لا يُقصّ من سبيكة أخرى`,'error');
            _used.add(bar.id);
        }
    }
    /* الشراء مع روتور: يُتحقق منه أعلاه مقابل سلعة المخزون المختارة (الاسم + العيار + الأجرة) */
    /* الشراء مع لاكاص: السبيكة تخرج من المخزون
       🔒 705 → مطابقة تامة بالوزن والعيار (لا قصّ) · 24 → كفاية بالمكافئ */
    if(isBuy&&kass.eq>0){
        const _usedK=new Set();
        const _wEqK=(a,b)=>Math.abs((a||0)-(b||0))<0.005;
        const _kEqK=(a,b)=>Math.round(a||0)===Math.round(b||0);
        for(const it of (kass.items||[])){
            const w=Number(it.w)||0, k=Number(it.k)||0;
            if(k>=999)continue;   /* 24 يُفحص بالمكافئ أدناه */
            const bar=(g730||[]).find(b=>!_usedK.has(b.id)&&_mineBar(b)&&_wEqK(b.w,w)&&_kEqK(b.k,k));
            if(!bar)
                return toast(`⚠️ لاكاص: لا توجد سبيكة بوزن ${fmt(w,2)} غ وعيار ${Math.round(k)} في مخزون 705 — لا يُقصّ من سبيكة أخرى`,'error');
            _usedK.add(bar.id);
        }
        const nd24=_needByPool((kass.items||[]).filter(it=>(Number(it.k)||0)>=999));
        if(nd24.n24>_av24()+0.001)
            return toast(`⚠️ مخزون 24 غير كافٍ للاكاص — متاح ${fmt(_av24(),2)} غ (بمكافئ 705) والمطلوب ${fmt(nd24.n24,2)}`,'error');
    }
    const equiv=Math.round(items.reduce((s,it)=>s+it.eq,0)*1000)/1000;
    const fee=items.reduce((s,it)=>s+it.fv,0);
    /* 🚫 حارس الاسم والعيار: البيع يُخصم من نفس الاسم ونفس العيار فقط */
    if(!isBuy){
        const need={};
        items.forEach(it=>{ const key=it.n+'|'+it.k; need[key]=(need[key]||0)+it.w; });
        for(const key in need){
            const [nm,kk]=key.split('|');
            const avail=_stockAvailK(nm,Number(kk));
            if(need[key]>avail+0.0005){
                const availAny=_stockAvail(nm);
                if(availAny>0.0005){
                    /* يوجد نفس الاسم لكن بعيار مختلف */
                    const karats=[...new Set(goodsStock.filter(g=>g.n===nm&&g.w>0.0005).map(g=>g.k))].join('، ');
                    return toast(`⚠️ «${nm}» عيار ${kk} غير متوفّر — المتاح بعيارات: ${karats}. المطلوب ${fmt(need[key],2)}غ عيار ${kk}`,'error');
                }
                return toast(`⚠️ مخزون «${nm}» غير كافٍ — متاح ${fmt(avail,2)}غ عيار ${kk} والمطلوب ${fmt(need[key],2)}غ`,'error');
            }
        }
    }
    const did='DOLL-'+uid();
    const dt=new Date().toLocaleDateString('fr-FR');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    /* 🔥 كاصي حي (عند البيع فقط): وزن خام يُسجّل مؤقتاً 705 ويدخل مخزون الكاصي الحي */
    const liveKassi=_lkW>0?{id:'LK-'+uid(),w:_lkW,c:cust,did,dt:nowStr,melted:false}:null;
    /* gv:2 — دائماً غير خالص: الشراء يُسجّل ديناً بالأحمر (سلعة مكافئ 705 + الأجرة بالدينار)، والبيع بالعكس */
    const _di={id:did,c:cust,isBuy,a:equiv,fee,dt,items,gv:2,rot:rot||undefined,cash:cash||undefined,kass:kass.eq>0?kass:undefined,cashiCash:cashiCash||undefined,cashiFee:cashiFee.eq>0?cashiFee:undefined,liveKassi:liveKassi||undefined,empOwner:(window._userRole==='employee'?_currentUser:undefined),by:(window._currentUser||'')};
    /* 🏷️ اسم العملية ومبلغها يعكسان ما أُدخل فعلاً — لا «بيع سلعة 0» على عملية بلا سلع */
    const _ccEq=(cashiCash&&cashiCash.eq>0?cashiCash.eq:0);   /* كاصي بالصوارد له مكافئ ذهبي */
    const _hasGoods=items.some(it=>(it.w||0)>0.001)||(kass.eq>0)||(cashiFee&&cashiFee.eq>0)||(liveKassi&&liveKassi.w>0)||(_ccEq>0.001);
    const _pureCash=(cash||0);   /* دينار صرف فقط — كاصي بالصوارد ليس ديناراً صرفاً */
    const _hasCash=_pureCash>0.001;
    const _mainGoodsEq=Math.round((equiv-(rot?rot.eq:0))*1000)/1000;   /* صافي السلع (705) */
    const _compEq=Math.round(((kass&&kass.eq>0?kass.eq:0)+(cashiFee&&cashiFee.eq>0?cashiFee.eq:0)+(liveKassi&&liveKassi.w>0?liveKassi.w:0)+_ccEq)*1000)/1000;
    let _opName=isBuy?'شراء سلعة':'بيع سلعة';
    let _opM='دولار', _opA=_mainGoodsEq;
    if(!_hasGoods && _hasCash){
        /* دينار صرف فقط (بلا أي ذهب: لا سلع/لاكاص/أجرة بالكاصي/كاصي حي/كاصي بالصوارد) → قبض/دفع دينار */
        _opName=isBuy?'دفع دينار':'قبض دينار';
        _opM='دينار';
        _opA=_pureCash;
    }else if(_mainGoodsEq<=0.001 && _compEq>0.001){
        /* بلا سلع فعلية لكن فيه مكوّن ذهبي (لاكاص/أجرة بالكاصي/كاصي حي ± دينار):
           تبقى «بيع/شراء سلعة» ويُظهر المكافئ الذهبي · الاسم والتفاصيل تُحسم عند العرض (كل المكوّنات) */
        _opM='دولار';
        _opA=_compEq;
    }
    const _gnote=(document.getElementById('goodsNote')?.value||'').trim();
    const _gEmp=(window._userRole==='employee'?_currentUser:null);
    /* 📷 صورة السلعة (شراء وبيع): تُرفع مضغوطة في عقدة منفصلة · تُوسم بها بنود المخزون (شراء) والفاتورة (للعرض في الأرشيف) */
    const _imgId=(window._stagedGoodsImg)?('IMG-'+uid()):null;
    if(_imgId)_di.img=_imgId;
    emitEvent('DOLLAR',
        {gv:2,c:cust,isBuy,items,equiv,fee,a:equiv,r:0,rot:rot||null,cash:cash||0,kass:kass.eq>0?kass:null,cashiCash:cashiCash||null,cashiFee:cashiFee.eq>0?cashiFee:null,liveKassi:liveKassi||null,note:_gnote||null,empOwner:_gEmp,imgId:_imgId||undefined},
        {dollInvoice:_di,op:{c:cust,t:_opName,m:_opM,a:_opA,fee,_ts:Date.now(),dt:nowStr,did,gItems:items.length,rotW:rot?rot.w:0,note:_gnote||undefined,empOwner:(window._userRole==='employee'?_currentUser:undefined)}}
    );
    if(_imgId){
        const _d=window._stagedGoodsImg;
        try{localStorage.setItem('gp12_img_'+_imgId,_d);}catch(e){}
        if(window._saveGoodsImgFb)try{window._saveGoodsImgFb(_imgId,_d).catch(()=>{});}catch(e){}
    }
    window._stagedGoodsImg=null;
    window._editRestore=null;
    closeModal('dollarModal');
    const _netEq=Math.round((equiv-(rot?rot.eq:0))*1000)/1000,_netFee=fee-(rot?rot.fv:0);
    toast(isBuy
        ?`✅ شراء ${items.length} سلعة${rot?' − روتور':''} — صافي الدين: ${fmt(_netEq,2)} غ (705) + ${fmt(_netFee,0)} دج بالأحمر · حُفظت الفاتورة`
        :`✅ بيع ${items.length} سلعة${rot?' − روتور':''} — الصافي: ${fmt(_netEq,2)} غ (705) + ${fmt(_netFee,0)} دج بالأخضر · حُفظت الفاتورة`);
};
/* ── مخزون السلعة ── */

/* 🔥 مخزون الكاصي الحي — عرض القطع الخام + زر تذويب */
window.openLiveKassi=()=>{
    let ov=document.getElementById('liveKassiOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='liveKassiOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    _renderLiveKassi();
    ov.classList.add('active');
};
function _renderLiveKassi(){
    const ov=document.getElementById('liveKassiOverlay'); if(!ov)return;
    const lk=(window._liveKassi||[]).filter(x=>!x.melted);
    const totW=lk.reduce((s,x)=>s+(Number(x.w)||0),0);
    ov.innerHTML=`<div class="modal" style="max-width:460px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🔥 مخزون الكاصي الحي</h3>
        <div style="text-align:center;font-size:.7rem;color:var(--t3);margin-bottom:.5rem">الإجمالي الخام: <b style="color:#ea580c">${fmt(totW,2)} غ</b></div>
        <div style="max-height:56vh;overflow-y:auto;display:flex;flex-direction:column;gap:.4rem">
            ${lk.length?lk.map(x=>`
                <div style="display:flex;align-items:center;justify-content:space-between;padding:.6rem .7rem;border:1.5px solid rgba(234,88,12,.3);border-radius:12px;background:rgba(234,88,12,.05);gap:.5rem">
                    <div style="flex:1;min-width:0">
                        <div style="font-weight:900;font-size:1rem;color:#ea580c">${fmt(x.w,2)} غ</div>
                        <div style="font-size:.62rem;color:var(--t3)">👤 ${x.c||'—'} · ${x.dt||''}</div>
                    </div>
                    <button onclick="openMeltKassi('${x.id}')" style="padding:.5rem 1rem;border:none;border-radius:10px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.8rem;cursor:pointer;white-space:nowrap">🔥 تذويب</button>
                </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:2rem">لا يوجد كاصي حي بانتظار التذويب</div>'}
        </div>
        <button onclick="document.getElementById('liveKassiOverlay').classList.remove('active')"
            style="width:100%;margin-top:.6rem;padding:.6rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إغلاق</button>
    </div>`;
}
window.openMeltKassi=(id)=>{
    const lk=(window._liveKassi||[]).find(x=>x.id===id&&!x.melted); if(!lk)return;
    let ov=document.getElementById('meltKassiOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='meltKassiOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🔥 تذويب كاصي حي</h3>
        <div style="text-align:center;font-size:.72rem;color:var(--t3);margin-bottom:.6rem">القطعة: <b>${fmt(lk.w,2)} غ</b> · 👤 ${lk.c||'—'}<br>سُجّلت مؤقتاً في دينه كوزن 705</div>
        <input type="text" inputmode="decimal" id="meltW" placeholder="⚖️ الوزن الجديد بعد التذويب (غ)" dir="ltr"
            style="width:100%;padding:.6rem .7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.9rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this);_meltPreview('${id}')">
        <input type="text" inputmode="decimal" id="meltK" placeholder="🏷️ العيار (مثلاً 680)" dir="ltr"
            style="width:100%;padding:.6rem .7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.9rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this);_meltPreview('${id}')">
        <div id="meltPreview" style="padding:.6rem;border-radius:10px;background:var(--card2);font-size:.75rem;text-align:center;margin-bottom:.5rem;min-height:2.5rem;display:flex;align-items:center;justify-content:center;color:var(--t3)">أدخل الوزن والعيار</div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('meltKassiOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveMelt('${id}')"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 حفظ التذويب</button>
        </div>
    </div>`;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('meltW');if(e)e.focus();},300);
};
window._meltPreview=(id)=>{
    const lk=(window._liveKassi||[]).find(x=>x.id===id); if(!lk)return;
    const w=readNum('meltW'), k=readNum('meltK');
    const el=document.getElementById('meltPreview'); if(!el)return;
    if(w>0&&k>0){
        const real705=Math.round(w*k/705*100)/100;
        const diff=Math.round((real705-(lk.prov||lk.w||0))*100)/100;
        el.innerHTML=`الوزن الحقيقي (705): <b style="color:#16a34a">${fmt(real705,2)} غ</b><br><span style="color:${diff<0?'#dc2626':'#16a34a'}">فرق العيار: ${diff>0?'+':''}${fmt(diff,2)} غ</span>`;
    }else el.textContent='أدخل الوزن والعيار';
};
window.saveMelt=(id)=>{
    const lk=(window._liveKassi||[]).find(x=>x.id===id&&!x.melted); if(!lk)return toast('القطعة غير موجودة','error');
    const w=readNum('meltW'), k=readNum('meltK');
    if(!w||w<=0)return toast('أدخل الوزن الجديد','error');
    if(!k||k<=0||k>1000)return toast('أدخل عياراً صحيحاً (1–1000)','error');
    const real705=Math.round(w*k/705*100)/100;
    const diff=Math.round((real705-(lk.prov||lk.w||0))*100)/100;
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const note=`دفع ${fmt(lk.w,2)}غ كاصي حي · بعد التذويب ${fmt(w,2)}غ عيار ${fmt(k,0)} = ${fmt(real705,2)}غ (705) · فرق العيار ${diff>0?'+':''}${fmt(diff,2)}غ`;
    emitEvent('MELT_KASSI',
        {id,meltW:w,meltK:k,dt:nowStr},
        {op:{c:lk.c,t:'تذويب كاصي حي',m:'دولار',a:diff,_ts:Date.now(),dt:nowStr,note}}
    );
    document.getElementById('meltKassiOverlay').classList.remove('active');
    setTimeout(()=>{ _renderLiveKassi(); toast('🔥 تم التذويب','success'); },300);
};

window.openGoodsStock=()=>{
    renderGoodsStock();
    document.getElementById('goodsStockModal').classList.add('active');
};
window.renderGoodsStock=()=>{
    const cntEl=document.getElementById('goodsStockCount');
    const listEl=document.getElementById('goodsStockList');
    if(!cntEl||!listEl)return;
    cntEl.textContent=goodsStock.length;
    listEl.innerHTML=goodsStock.length?goodsStock.map(g=>`
        <div class="saved-card">
            <div style="flex:1;min-width:0">
                <strong>🛍️ ${g.n}</strong>
                <span style="color:var(--g600);font-weight:900;margin-right:.3rem">⚖️ ${fmt(g.w,2)} غ</span>
                ${g.k?`<span style="color:var(--pu);font-weight:800;margin-right:.3rem">🏷️ عيار ${fmt(g.k,0)}</span>`:''}
                <small style="color:var(--t2);display:block;font-size:.62rem">المصدر: ${g.src||'—'} · الأجرة: ${fmt(g.p||0,0)} دج/غ${g.dt?' · '+g.dt:''}</small>
            </div>
            ${g.img?`<button onclick="_viewGoodsImg('${g.img}')" title="عرض صورة السلعة"
                style="flex-shrink:0;background:rgba(59,130,246,.12);color:#2563eb;border:none;border-radius:9px;padding:.45rem .6rem;font-family:Tajawal,sans-serif;font-weight:900;font-size:.9rem;cursor:pointer">📷</button>`:''}
            <button onclick="openMeltGoods('${g.id}')" title="تذويب السلعة → سبيكة 705"
                style="flex-shrink:0;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;border:none;border-radius:9px;padding:.45rem .7rem;font-family:Tajawal,sans-serif;font-weight:900;font-size:.72rem;cursor:pointer">🔥 تذويب</button>
        </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:1.2rem">لا توجد سلع في المخزون</div>';
};

/* 🔥 تذويب سلعة من المخزون → سبيكة تدخل مخزون 705 */
window.openMeltGoods=(id)=>{
    const g=goodsStock.find(x=>x.id===id); if(!g)return toast('السلعة غير موجودة','error');
    let ov=document.getElementById('meltGoodsOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='meltGoodsOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🔥 تذويب سلعة</h3>
        <div style="font-size:.72rem;color:var(--t3);text-align:center;margin-bottom:.6rem">
            ${g.n} — الأصل: ${fmt(g.w,2)} غ عيار ${fmt(g.k,0)} = ${fmt(g.w*g.k/705,2)} غ (705)
        </div>
        <input type="text" inputmode="decimal" id="mgW" placeholder="⚖️ الوزن بعد التذويب (غ)" value="${fmt(g.w,2)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mgPreview('${id}')">
        <input type="text" inputmode="decimal" id="mgK" placeholder="🏷️ العيار بعد التذويب" value="${fmt(g.k,0)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mgPreview('${id}')">
        <div id="mgPreview" style="font-size:.72rem;text-align:center;color:var(--g600);font-weight:800;margin-bottom:.6rem"></div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('meltGoodsOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveMeltGoods('${id}')"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">🔥 تذويب</button>
        </div>
    </div>`;
    ov.classList.add('active');
    _mgPreview(id);
    setTimeout(()=>{const e=document.getElementById('mgW');if(e)e.focus();},300);
};
window._mgPreview=(id)=>{
    const g=goodsStock.find(x=>x.id===id); if(!g)return;
    const w=readNum('mgW'),k=readNum('mgK');
    const el=document.getElementById('mgPreview'); if(!el)return;
    if(w>0&&k>0){
        const eq=w*k/705, orig=g.w*g.k/705, diff=eq-orig;
        el.innerHTML=`السبيكة الناتجة: ${fmt(eq,2)} غ (705)`+(Math.abs(diff)>0.01?` · فرق ${diff>0?'+':''}${fmt(diff,2)} غ`:'');
    }else el.textContent='';
};
window.saveMeltGoods=(id)=>{
    const g=goodsStock.find(x=>x.id===id); if(!g)return toast('السلعة غير موجودة','error');
    const w=readNum('mgW'),k=readNum('mgK');
    if(!w||w<=0)return toast('أدخل الوزن بعد التذويب','error');
    if(!k||k<=0)return toast('أدخل العيار','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const _emp=window._userRole==='employee'?_currentUser:null;
    emitEvent('MELT_GOODS',
        {id,name:g.n,origW:g.w,origK:g.k,meltW:w,meltK:k,empOwner:_emp},
        {op:{c:'المخزون',t:'تذويب سلعة',m:'دولار',a:Math.round(w*k/705*1000)/1000,_ts:Date.now(),dt:nowStr,
            note:`تذويب ${g.n} (${fmt(g.w,2)}غ/${fmt(g.k,0)}) → سبيكة ${fmt(w,2)}غ عيار ${fmt(k,0)} = ${fmt(w*k/705,2)}غ (705)`,empOwner:_emp||undefined}}
    );
    document.getElementById('meltGoodsOverlay').classList.remove('active');
    setTimeout(()=>{ renderGoodsStock(); toast('🔥 تم التذويب — دخلت السبيكة مخزون 705','success'); },250);
};

/* 🔥 تذويب سبيكة من مخزون 705 (g730) → سبيكة جديدة بوزنها وعيارها الفعلي بعد التذويب */
window.openMeltBar=(type,id)=>{
    const arr=type==='24'?g24:g730;
    const b=arr.find(x=>x.id===id); if(!b)return toast('السبيكة غير موجودة','error');
    if(type==='730'&&window._rafSentIds&&_rafSentIds.has(id))return toast('هذه السبيكة في الرافيناج — لا يمكن تذويبها','error');
    let ov=document.getElementById('meltBarOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='meltBarOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🔥 تذويب سبيكة 705</h3>
        <div style="font-size:.72rem;color:var(--t3);text-align:center;margin-bottom:.6rem">
            الأصل: ${fmt(b.w,2)} غ عيار ${fmt(b.k,0)} = ${fmt(b.w*b.k/705,2)} غ (705)
        </div>
        <input type="text" inputmode="decimal" id="mbW" placeholder="⚖️ الوزن بعد التذويب (غ)" value="${fmt(b.w,2)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mbPreview('${type}','${id}')">
        <input type="text" inputmode="decimal" id="mbK" placeholder="🏷️ العيار بعد التذويب" value="${fmt(b.k,0)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mbPreview('${type}','${id}')">
        <div id="mbPreview" style="font-size:.72rem;text-align:center;color:var(--g600);font-weight:800;margin-bottom:.6rem"></div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('meltBarOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveMeltBar('${type}','${id}')"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">🔥 تذويب</button>
        </div>
    </div>`;
    ov.classList.add('active');
    _mbPreview(type,id);
    setTimeout(()=>{const e=document.getElementById('mbW');if(e)e.focus();},300);
};
window._mbPreview=(type,id)=>{
    const arr=type==='24'?g24:g730;
    const b=arr.find(x=>x.id===id); if(!b)return;
    const w=readNum('mbW'),k=readNum('mbK');
    const el=document.getElementById('mbPreview'); if(!el)return;
    if(w>0&&k>0){
        const eq=w*k/705, orig=b.w*b.k/705, diff=eq-orig;
        el.innerHTML=`السبيكة الناتجة: ${fmt(eq,2)} غ (705)`+(Math.abs(diff)>0.01?` · فرق ${diff>0?'+':''}${fmt(diff,2)} غ`:'')+(k>=999?' · ➡️ تدخل سبائك 24':'');
    }else el.textContent='';
};
window.saveMeltBar=(type,id)=>{
    const arr=type==='24'?g24:g730;
    const b=arr.find(x=>x.id===id); if(!b)return toast('السبيكة غير موجودة','error');
    if(type==='730'&&window._rafSentIds&&_rafSentIds.has(id))return toast('هذه السبيكة في الرافيناج','error');
    const w=readNum('mbW'),k=readNum('mbK');
    if(!w||w<=0)return toast('أدخل الوزن بعد التذويب','error');
    if(!k||k<=0)return toast('أدخل العيار','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('MELT_BAR',
        {id,type,origW:b.w,origK:b.k,meltW:w,meltK:k,empOwner:b.empOwner||null,dt:nowStr},
        {op:{c:'المخزون',t:'تذويب سبيكة',m:'دولار',a:Math.round(w*k/705*1000)/1000,_ts:Date.now(),dt:nowStr,
            note:`تذويب سبيكة ${fmt(b.w,2)}غ/${fmt(b.k,0)} → ${fmt(w,2)}غ عيار ${fmt(k,0)} = ${fmt(w*k/705,2)}غ (705)`+(k>=999?' · دخلت سبائك 24':''),empOwner:b.empOwner||undefined}}
    );
    document.getElementById('meltBarOverlay').classList.remove('active');
    setTimeout(()=>{ if(typeof renderInvModal==='function')renderInvModal(); toast('🔥 تم تذويب السبيكة','success'); },250);
};

/* 🔥 تذويب مجموعة سبائك من مخزون 705 → سبيكة واحدة (تُستعمل لـ«الكل» و«المحدد») */
window._openMeltBars=(type,bars)=>{
    type=type||'730';
    if(!bars||!bars.length)return toast('لا توجد سبائك محددة','error');
    const totW=bars.reduce((s,b)=>s+(b.w||0),0);
    const totEq=bars.reduce((s,b)=>s+(b.w||0)*((b.k||730)/705),0);
    window._meltAllIds=bars.map(b=>b.id);
    window._meltAllType=type;
    window._meltAllOrigEq=Math.round(totEq*1000)/1000;
    window._meltAllCount=bars.length;
    let ov=document.getElementById('meltAllOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='meltAllOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🔥 تذويب السبائك</h3>
        <div style="font-size:.74rem;color:var(--t3);text-align:center;margin-bottom:.6rem;line-height:1.7">
            ستُدمج <strong style="color:var(--t)">${bars.length}</strong> سبيكة<br>
            الوزن الكلي: <strong style="color:var(--t)">${fmt(totW,2)} غ</strong> · المكافئ: <strong style="color:var(--t)">${fmt(totEq,2)} غ (705)</strong>
        </div>
        <input type="text" inputmode="decimal" id="mbaW" placeholder="⚖️ الوزن الكلي بعد التذويب (غ)" value="${fmt(totW,2)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mbaPreview()">
        <input type="text" inputmode="decimal" id="mbaK" placeholder="🏷️ العيار بعد التذويب" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box" oninput="liveNum(this);_mbaPreview()">
        <div id="mbaPreview" style="font-size:.72rem;text-align:center;color:var(--g600);font-weight:800;margin-bottom:.6rem"></div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('meltAllOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveMeltAllBars()"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">🔥 تذويب الكل</button>
        </div>
    </div>`;
    ov.classList.add('active');
    _mbaPreview();
    setTimeout(()=>{const e=document.getElementById('mbaK');if(e)e.focus();},300);
};
/* تذويب كل السبائك القابلة للتذويب للمستخدم الحالي */
window.openMeltAllBars=(type)=>{
    type=type||'730';
    const arr=type==='24'?g24:g730;
    const _me=window._currentUser,_isEmp=window._userRole==='employee';
    const bars=arr.filter(b=>(_isEmp?(b.empOwner===_me):(!b.empOwner)) && !(window._rafSentIds&&_rafSentIds.has(b.id)));
    _openMeltBars(type,bars);
};
/* تذويب السبائك المحدّدة (مربّعات الاختيار في قائمة المخزون) */
window.openMeltSelected=(type)=>{
    type=type||'730';
    const arr=type==='24'?g24:g730;
    const ids=[...document.querySelectorAll('.melt-chk:checked')].map(c=>c.value);
    if(!ids.length)return toast('اختر سبيكة واحدة على الأقل','error');
    const bars=ids.map(id=>arr.find(b=>b.id===id)).filter(Boolean).filter(b=>!(window._rafSentIds&&_rafSentIds.has(b.id)));
    _openMeltBars(type,bars);
};
/* تحديث زرّ «تذويب المحدد» حسب عدد المربّعات المؤشَّرة */
window._updMeltSel=()=>{
    const n=document.querySelectorAll('.melt-chk:checked').length;
    const btn=document.getElementById('meltSelBtn'), cnt=document.getElementById('meltSelCount');
    if(cnt)cnt.textContent=n;
    if(btn){ btn.disabled=n<1;
        btn.style.background=n<1?'#9ca3af':'linear-gradient(135deg,#ea580c,#c2410c)';
        btn.style.cursor=n<1?'not-allowed':'pointer'; btn.style.opacity=n<1?'.7':'1'; }
};
window._mbaPreview=()=>{
    const w=readNum('mbaW'),k=readNum('mbaK');
    const el=document.getElementById('mbaPreview'); if(!el)return;
    if(w>0&&k>0){
        const eq=w*k/705, diff=eq-(window._meltAllOrigEq||0);
        el.innerHTML=`السبيكة الناتجة: ${fmt(eq,2)} غ (705)`+(Math.abs(diff)>0.01?` · فرق ${diff>0?'+':''}${fmt(diff,2)} غ`:'')+(k>=999?' · ➡️ تدخل سبائك 24':'');
    }else el.textContent='';
};
window.saveMeltAllBars=()=>{
    const ids=window._meltAllIds||[], type=window._meltAllType||'730';
    if(!ids.length)return toast('لا توجد سبائك','error');
    const w=readNum('mbaW'),k=readNum('mbaK');
    if(!w||w<=0)return toast('أدخل الوزن الكلي بعد التذويب','error');
    if(!k||k<=0)return toast('أدخل العيار','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const _emp=window._userRole==='employee'?_currentUser:null;
    emitEvent('MELT_BAR_ALL',
        {ids,type,meltW:w,meltK:k,empOwner:_emp,dt:nowStr},
        {op:{c:'المخزون',t:'تذويب سبائك',m:'دولار',a:Math.round(w*k/705*1000)/1000,_ts:Date.now(),dt:nowStr,
            note:`تذويب ${ids.length} سبيكة (مكافئ ${fmt(window._meltAllOrigEq||0,2)}غ 705) → سبيكة واحدة ${fmt(w,2)}غ عيار ${fmt(k,0)} = ${fmt(w*k/705,2)}غ (705)`+(k>=999?' · دخلت سبائك 24':''),empOwner:_emp||undefined}}
    );
    document.getElementById('meltAllOverlay').classList.remove('active');
    setTimeout(()=>{ if(typeof renderInvModal==='function')renderInvModal(); toast('🔥 تم تذويب كل السبائك في سبيكة واحدة','success'); },250);
};

/* ═══════════ 🧮 تدقيق السيولة — سجلّ حركة صوارد الكوفر (الدينار) مع الرصيد التراكمي ═══════════
   يعيد تشغيل الأحداث على حالة منفصلة ويلتقط رصيد الدينار قبل/بعد كل عملية → الفرق (Δ) والرصيد بعده. */
/* ═══════════ ⚖️ تسوية ذهب البيع إلى حانوت ═══════════
   تحوّل القيمة الحالية لذهب البيع إلى دين ذهب 705 عند زبون (حانوت افتراضياً)
   بدون أي تأثير على المخزون (الحدث GT مع m='ذهب 730' يستثني st.B من التعديل).
   النتيجة: ذهب البيع ← 0 · حانوت يسالي ينقص بنفس الكمية · عملية «استلمت» في السجل. */
window.openGoldSaleSettle=()=>{
    /* حساب القيمة ذاتياً (لا نعتمد على متغيّر قد لا يكون محدّثاً) */
    let cur=Number(window._gsCurrentTotal);
    if(!isFinite(cur)){
        try{
            const bk=_netBuckets(); let tb=0;
            (window._tarbahList||[]).forEach(x=>{ const w=parseFloat(String(x.weight||'').replace(/\s/g,'').replace(',','.'))||0;
                if(w>0){ if(x.type==='buy')tb+=w; else if(x.type==='sell')tb-=w; } });
            cur=Math.round(((bk.gold705Total||0)+tb+(_liveKassiTotal()||0))*1000)/1000;
        }catch(e){ cur=0; }
    }
    let ov=document.getElementById('gsSettleOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='gsSettleOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    const _isPos=cur>0;
    const _isZero=Math.abs(cur)<0.001;
    const _desc=_isZero
        ?'ℹ️ ذهب البيع = 0 حالياً — لا يوجد فارق لتسويته.<br>يمكنك إدخال قيمة يدوياً إن أردت.'
        :(_isPos
        ?'✅ <strong>الزيادة</strong> في ذهب البيع تُضاف لدين الزبون<br>(يسالي <strong>أكثر</strong> بنفس القيمة — رأس المال يتراكم)'
        :'⚠️ <strong>النقص</strong> في ذهب البيع يُخصم من دين الزبون<br>(يسالي <strong>أقل</strong> بنفس القيمة)');
    ov.innerHTML=`<div class="modal" style="max-width:400px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#d97706;margin-bottom:.3rem">⚖️ تسوية ذهب البيع</h3>
        <div style="font-size:.7rem;color:var(--t3);text-align:center;margin-bottom:.6rem;line-height:1.65">${_desc}</div>
        <div style="background:rgba(217,119,6,.08);border:1.5px solid #d97706;border-radius:12px;padding:.6rem;margin-bottom:.7rem;text-align:center">
            <div style="font-size:.7rem;color:var(--t2);font-weight:800">القيمة الحالية</div>
            <div style="font-size:1.4rem;font-weight:900;color:${_isPos?'#16a34a':'#dc2626'}" dir="ltr">${_isPos?'+':''}${fmt(cur,2)} غ (705)</div>
        </div>
        <label style="display:block;font-size:.72rem;color:var(--t2);font-weight:800;margin-bottom:.25rem;text-align:right">👤 الزبون (تسوية معه)</label>
        <input type="text" id="gsSetCust" placeholder="اسم الزبون" autocomplete="off" value="حانوت"
            oninput="window._acShow&&_acShow(this)" onfocus="setTimeout(()=>window._acShow&&_acShow(this),30)" onblur="setTimeout(()=>window._acHide&&_acHide(),220)"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #d97706;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.95rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box">
        <label style="display:block;font-size:.72rem;color:var(--t2);font-weight:800;margin-bottom:.25rem;text-align:right">⚖️ الكمية (غ · 705)</label>
        <input type="text" inputmode="decimal" id="gsSetAmt" dir="ltr" value="${fmt(Math.abs(cur),2)}"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this)">
        <input type="text" id="gsSetNote" placeholder="📝 ملاحظة (اختياري)" value="تسوية فارق وزن — ذهب البيع"
            style="width:100%;padding:.6rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.8rem;text-align:right;margin-bottom:.7rem;box-sizing:border-box">
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('gsSettleOverlay').classList.remove('active')"
                style="flex:1;padding:.7rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveGoldSaleSettle(${_isPos?1:0})"
                style="flex:2;padding:.7rem;border:none;border-radius:12px;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 تسجيل التسوية</button>
        </div>
    </div>`;
    ov.classList.add('active');
};
window.saveGoldSaleSettle=(isPos)=>{
    const c=(document.getElementById('gsSetCust').value||'').trim();
    const a=readNum('gsSetAmt');
    const noteIn=(document.getElementById('gsSetNote').value||'').trim();
    if(!c)return toast('أدخل اسم الزبون','error');
    if(!a||a<=0)return toast('أدخل كمية صحيحة','error');
    /* 🧭 المنطق (بوحدة دولار/705 مباشرةً — بلا تحويل لـ730، بلا لمس المخزون):
       • الزيادة (ذهب البيع موجب) → دين الزبون بـ«دولار» يصير أسلب → يسالي أكثر (رأس المال يتراكم)
         ⇒ delta = -a  ⇒ gold705Total ينقص a ⇒ ذهب البيع يتصفّى ✓
       • النقص → delta = +a → يسالي أقل ✓ */
    const delta=isPos?-a:a;
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const note=(noteIn||'تسوية فارق وزن — ذهب البيع')+` · ${isPos?'+':'−'}${fmt(a,2)}غ (705)`;
    emitEvent('GS_SETTLE',
        {c,amount:delta,note},
        {op:{c,t:'تسوية ذهب البيع',m:'دولار',a,_ts:Date.now(),dt:nowStr,note}}
    );
    document.getElementById('gsSettleOverlay').classList.remove('active');
    setTimeout(()=>{ toast('⚖️ تم تسجيل التسوية — ذهب البيع تصفّى','success'); },200);
};

window.openCashAudit=()=>{
    if(typeof _applyEvt!=='function'||typeof _allEvents==='undefined')return toast('تعذّر التدقيق','error');
    const voided=window._voidedTargetIds||new Set();
    const live=(_allEvents||[])
        .filter(e=>e.type!=='VOID'&&!voided.has(e.id))
        .sort((a,b)=>((a.ts||0)-(b.ts||0))||String(a.id).localeCompare(String(b.id)));
    /* حالة جديدة مطابقة تماماً لبنية _reproject (كي يُعطي المخفّض نفس النتائج) */
    const st={
        B:{دينار:0,دولار:0,'ذهب 730':0,'ذهب 24':0,vg730:0,vg24:0},
        g730:[],g24:[],debts:[],loans:[],goodsStock:[],
        custKind:{},capGold705:0,capDin:0,capTs:0,capPrice:0,
        cashiBuyW:0,cashiBuyDin:0,cashiSoldW:0,cashiSoldDin:0,
        liveKassi:[],empCoffer:{},
        ops:[],invoices:[],dollInvoices:[],rafInvoices:[],dubaiInvoices:[]
    };
    const rows=[]; const SYS=['النظام','المخزون','شحن',''];
    live.forEach(evt=>{
        const before=Number(st.B.دينار)||0;
        try{ _applyEvt(st,evt); }catch(e){}
        const after=Number(st.B.دينار)||0;
        const delta=after-before;
        if(Math.abs(delta)>0.001){
            const op=(evt.display&&evt.display.op)||null;
            let name=op?(typeof _realOpName==='function'?_realOpName(op):(op.t||evt.type)):evt.type;
            const cust=(op&&op.c&&!SYS.includes(op.c))?op.c:'';
            if(cust)name=name+' – '+cust;
            rows.push({dt:(op&&op.dt)||'',name,delta,bal:after});
        }
    });
    const closing=Number(st.B.دينار)||0;
    rows.reverse(); /* الأحدث أولاً (كما في حانوت يسين) */
    const _n=v=>Math.round(v).toLocaleString('fr-FR');
    const _d=v=>(v>0?'+':'')+_n(v);
    let m=document.getElementById('cashAuditModal');
    if(!m){ m=document.createElement('div'); m.id='cashAuditModal'; m.className='modal-overlay'; document.body.appendChild(m);
        m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('active');}); }
    const body=rows.length?rows.map(r=>`
        <tr style="border-bottom:1px solid var(--border)">
            <td style="padding:.5rem .4rem;font-size:.64rem;color:var(--t3);white-space:nowrap">${r.dt||'—'}</td>
            <td style="padding:.5rem .4rem;font-size:.75rem;font-weight:800;color:var(--t)">${r.name}</td>
            <td style="padding:.5rem .4rem;font-size:.78rem;font-weight:900;white-space:nowrap;color:${r.delta>0?'#16a34a':'#dc2626'}">${_d(r.delta)}</td>
            <td style="padding:.5rem .4rem;font-size:.72rem;font-weight:700;color:var(--t2);white-space:nowrap">${_n(r.bal)}</td>
        </tr>`).join(''):`<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--t3)">لا توجد حركات سيولة</td></tr>`;
    m.innerHTML=`<div class="modal modal-wide" style="max-width:560px">
        <div class="modal-handle"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem">
            <h3 style="margin:0;font-size:.95rem;color:#0ea5e9">🧮 تدقيق السيولة — ${rows.length} عملية</h3>
            <button class="close-btn" onclick="document.getElementById('cashAuditModal').classList.remove('active')" style="background:rgba(239,68,68,.12);color:#dc2626;border:none;border-radius:8px;width:30px;height:30px;font-size:1rem;cursor:pointer">✕</button>
        </div>
        <div style="max-height:62vh;overflow-y:auto;border:1px solid var(--border);border-radius:10px">
            <table style="width:100%;border-collapse:collapse;direction:rtl">
                <thead><tr style="position:sticky;top:0;background:var(--card2);z-index:1">
                    <th style="padding:.55rem .4rem;text-align:right;font-size:.68rem;color:var(--t2)">التاريخ</th>
                    <th style="padding:.55rem .4rem;text-align:right;font-size:.68rem;color:var(--t2)">العملية</th>
                    <th style="padding:.55rem .4rem;text-align:right;font-size:.68rem;color:var(--t2)">Δ السيولة</th>
                    <th style="padding:.55rem .4rem;text-align:right;font-size:.68rem;color:var(--t2)">الرصيد بعده</th>
                </tr></thead>
                <tbody>${body}</tbody>
            </table>
        </div>
        <div style="text-align:center;margin-top:.7rem;padding:.6rem;border-radius:10px;background:rgba(14,165,233,.08);border:1.5px solid #0ea5e9;font-weight:900;color:var(--t)">
            الرصيد الختامي: <span style="color:#0ea5e9">${_n(closing)} دج</span>
        </div>
    </div>`;
    m.classList.add('active');
};

/* ═══════════ تعديل الفواتير (دولار/دبي/رافيناج) — إبطال ثم فتح معبّأ، مع استرجاع عند الإلغاء ═══════════ */
window._editRestore=null;
window._flushPendingEdit=()=>{
    const er=window._editRestore; if(!er)return;
    window._editRestore=null;
    if(typeof _reemitSnapshot==='function')_reemitSnapshot(er.snap);
    if(typeof _hideRafEditBanner==='function')_hideRafEditBanner();
};
window.editDoll=(id)=>{
    _flushPendingEdit();
    const d=dollInvoices.find(x=>x.id===id); if(!d)return;
    if(!confirm('تعديل عملية السلعة؟ ستُحذف القديمة وتُفتح للتعديل، ثم احفظ.'))return;
    const snap=_invSnapshot('dollInvoice',id); if(!snap){toast('تعذّر التعديل','error');return;}
    _voidByInvId('dollInvoice',id);
    openDollar(d.isBuy?'buy':'sell');
    document.getElementById('goodsCustomer').value=(d.c&&d.c!=='—')?d.c:'';
    document.getElementById('goodsRows').innerHTML='';{const _h=document.getElementById('goodsColHead');if(_h)_h.remove();}
    const _all=Array.isArray(d.items)&&d.items.length?d.items:[{n:d.c||'',w:d.gw||'',k:d.gk||'',p:d.a||''}];
    const _rot=d.rot||_all.find(it=>it.n==='روتور'||it.rot);
    if(_rot){
        const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v!=null&&v!==0?v:'';};
        const _rb=document.getElementById('rotRows'); if(_rb)_rb.innerHTML='';
        const _rits=Array.isArray(_rot.items)&&_rot.items.length?_rot.items:[_rot];
        _rits.forEach(it=>window._addRotRow({key:(d.isBuy&&it.n)?(it.n+'|'+(Number(it.k)||0)+'|'+(Number(it.p)||0)):'',n:it.n||'',w:it.w,k:it.k,p:it.p}));
        _rotChanged();
    }
    const _its=_all.filter(it=>!(it.n==='روتور'||it.rot));
    _its.forEach(it=>_addGoodsRow({n:it.n,w:it.w||'',k:it.k||'',p:it.p!=null?it.p:(it.a||'')}));
    if(d.cash){const el=document.getElementById('goodsCash');if(el)el.value=d.cash;}
    if(d.kass&&Array.isArray(d.kass.items)){
        const kb=document.getElementById('kassRows');
        if(kb){kb.innerHTML='';d.kass.items.forEach(it=>window._addKassRow({w:it.w,k:it.k}));window._addKassRow();_kassChanged();}
    }
    if(d.cashiCash){const a=document.getElementById('cashiAmt'),r=document.getElementById('cashiRate');if(a)a.value=d.cashiCash.amt;if(r)r.value=d.cashiCash.rate;}
    if(d.cashiFee&&Array.isArray(d.cashiFee.items)){
        const cb=document.getElementById('cashiFeeRows');
        if(cb){cb.innerHTML='';d.cashiFee.items.forEach(it=>window._addCashiFeeRow({w:it.w,k:it.k,p:it.p}));window._addCashiFeeRow();_cashiFeeChanged();}
    }
    /* افتح الأقسام التي تحتوي بيانات */
    /* تعديل: افتح جدول كل قسم فيه بيانات تحت جدول السلعة */
    window._resetGoodsSecs();
    [[_rot,'secRotor'],[d.cash,'secCash'],[d.kass&&d.kass.items&&d.kass.items.length,'secKass'],[d.cashiCash,'secCashi'],
     [d.cashiFee&&d.cashiFee.items&&d.cashiFee.items.length,'secCashiFee'],[d.note,'secNote']].forEach(([c,id])=>{if(c)_gSecShow(id,true);});
    _updGoodsTotal();
    _addGoodsRow(); /* سطر فارغ للإضافة */
    _updGoodsTotal();
    window._editRestore={modalId:'dollarModal',snap};
    toast('✏️ عدّل ثم احفظ','info');
};
window.editDubInv=(id)=>{
    _flushPendingEdit();
    const d=dubaiInvoices.find(x=>x.id===id); if(!d)return;
    if(!confirm('تعديل عملية دبي؟ ستُحذف القديمة وتُفتح للتعديل، ثم احفظ.'))return;
    const snap=_invSnapshot('dubaiInvoice',id); if(!snap){toast('تعذّر التعديل','error');return;}
    _voidByInvId('dubaiInvoice',id);
    openDubai();
    document.getElementById('dubaiOffice').value=d.c||'';
    document.getElementById('dubaiWeight').value=d.w!=null?d.w:'';
    document.getElementById('dubaiPrice').value=d.sp!=null?d.sp:'';
    document.getElementById('dubaiDisc').value=d.disc!=null?d.disc:'0';
    try{document.getElementById('dubaiWeight').dispatchEvent(new Event('input'));}catch(e){}
    window._editRestore={modalId:'dubaiModal',snap};
    toast('✏️ عدّل ثم احفظ','info');
};
window.editRafInv=(id)=>{
    _flushPendingEdit();
    const r=rafInvoices.find(x=>x.id===id); if(!r)return;
    if(typeof _invBarsConsumedF==='function' && _invBarsConsumedF('rafInvoice',id)){
        toast('🚫 لا يمكن تعديل رافيناج خرج اللانقو المستلَم منه من الكوفر حتى لا تتلخبط الحسابات','error');
        return;
    }
    if(!confirm('تعديل عملية الرافيناج؟ ستُحذف القديمة وتُفتح للتعديل، ثم احفظ.'))return;
    const snap=_invSnapshot('rafInvoice',id); if(!snap){toast('تعذّر التعديل','error');return;}
    _voidByInvId('rafInvoice',id);
    switchPage('raffinage');
    document.getElementById('rafCustomer').value=r.c||'';
    const rows=r.rows||[];
    if(typeof rafRows!=='undefined'){ rafRows=Math.max(rafRows||5,rows.length); }
    if(typeof initRafTable==='function')initRafTable();
    rows.forEach((row,idx)=>{
        const i=idx+1;
        const we=document.getElementById('rafW_'+i), ke=document.getElementById('rafK_'+i);
        if(we)we.value=row.w!=null?row.w:'';
        if(ke)ke.value=row.k!=null?row.k:'';
    });
    const setV=(id,v)=>{const el=document.getElementById(id);if(el)el.value=(v!=null?v:'0');};
    setV('rafFee',r.feeRate); setV('rafSawared',r.sawared); setV('rafLanqo',r.lanqo);
    if(typeof calcRaf==='function')calcRaf();
    window._editRestore={page:'raffinage',snap};
    _showRafEditBanner();
    toast('✏️ عدّل ثم احفظ','info');
};
function _showRafEditBanner(){
    let b=document.getElementById('rafEditBanner');
    if(!b){
        b=document.createElement('div');
        b.id='rafEditBanner';
        b.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;background:#c2410c;color:#fff;border-radius:10px;padding:.45rem .8rem;display:flex;align-items:center;gap:.7rem;box-shadow:0 4px 16px rgba(194,65,12,.4);font-family:Tajawal,sans-serif;font-size:.82rem';
        document.body.appendChild(b);
    }
    b.innerHTML=`✏️ وضع تعديل الرافيناج <button onclick="cancelRafEdit()" style="background:rgba(255,255,255,.25);border:none;color:#fff;border-radius:6px;padding:.2rem .65rem;font-weight:800;cursor:pointer;font-family:inherit">إلغاء</button>`;
    b.style.display='flex';
}
window._hideRafEditBanner=()=>{ const b=document.getElementById('rafEditBanner'); if(b)b.style.display='none'; };
window.cancelRafEdit=()=>{ _flushPendingEdit(); if(typeof resetRafForm==='function')resetRafForm(); toast('↩️ أُلغي التعديل واستُعيدت الفاتورة','info'); };

/* ═══════════ SHIPPING ═══════════ */
window.openShipping=()=>{
    document.getElementById('shipWeight').value='';document.getElementById('shipPrice').value='';document.getElementById('shipOffice').value='';
    document.getElementById('shipModal').classList.add('active');
    setTimeout(()=>document.getElementById('shipWeight').focus(),350);
};
window.saveShip=()=>{
    const w=parseFloat(document.getElementById('shipWeight').value);
    const p=parseFloat(document.getElementById('shipPrice').value)||0;
    const o=document.getElementById('shipOffice').value.trim();
    if(isNaN(w)||w<=0||!o)return toast('تأكد من البيانات','error');
    if(B['ذهب 24']<w-0.001)return toast('⚠️ مخزون سبائك 24 غير كافٍ','error');
    const rc=Math.round(w*999/1000*100)/100;
    const {barsRemove,barUpdates}=_pickBarsToRemove('24',w);
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SHIP',
        {o,w,rc,p,barsRemove,barUpdates},
        {op:{c:o,t:'شحن',m:'ذهب 24',a:w,_ts:Date.now(),dt:nowStr,sp:p,rc}}
    );
    closeModal('shipModal');
    toast('🚢 تم إرسال الشحنة');
    printShipPDF({office:o,weight:w,received:rc,price:p});
};

function printShipPDF({office,weight,received,price}){
    const now=new Date();
    const dateStr=now.toLocaleDateString('ar-DZ',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
    const timeStr=now.toLocaleTimeString('ar-DZ',{hour:'2-digit',minute:'2-digit'});
    const user=document.getElementById('currentUserDisplay').textContent||'—';
    const totalUSD=price>0?_truncFix(received*price,2):null;
    const invoiceNum='SH-'+Date.now().toString().slice(-6);

    const html=`<!doctype html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8">
<title>فاتورة شحن ${invoiceNum}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#111;padding:2cm;font-size:14px}
.logo{text-align:center;margin-bottom:1.5rem}
.logo h1{font-size:2rem;color:#b8860b;letter-spacing:1px}
.logo p{color:#666;font-size:.9rem}
.title{text-align:center;font-size:1.4rem;font-weight:700;color:#b8860b;margin:1rem 0;
       border-top:2px solid #b8860b;border-bottom:2px solid #b8860b;padding:.5rem}
.meta{display:flex;justify-content:space-between;margin-bottom:1.5rem;color:#555;font-size:.85rem}
table{width:100%;border-collapse:collapse;margin:1rem 0}
th{background:#b8860b;color:#fff;padding:.6rem 1rem;text-align:right;font-size:.95rem}
td{padding:.6rem 1rem;border-bottom:1px solid #e5e0d0;font-size:.95rem}
tr:last-child td{border-bottom:none}
.total-row td{font-weight:700;font-size:1.1rem;color:#b8860b;border-top:2px solid #b8860b}
.footer{margin-top:2rem;text-align:center;color:#999;font-size:.8rem;border-top:1px solid #ddd;padding-top:1rem}
.sign{margin-top:3rem;display:flex;justify-content:space-between}
.sign div{text-align:center;width:40%}
.sign div p:first-child{border-top:1px solid #aaa;padding-top:.3rem;color:#555;font-size:.85rem}
@media print{body{padding:1cm}.no-print{display:none}}
</style>
</head>
<body>
<div class="logo">
    <h1>🥇 GoldPro</h1>
    <p>نظام إدارة الذهب</p>
</div>
<div class="title">🚢 فاتورة شحن</div>
<div class="meta">
    <span>رقم الفاتورة: <strong>${invoiceNum}</strong></span>
    <span>${dateStr} — ${timeStr}</span>
    <span>المستخدم: <strong>${user}</strong></span>
</div>
<table>
    <thead><tr><th>البيان</th><th>القيمة</th></tr></thead>
    <tbody>
        <tr><td>المكتب / الجهة المستلِمة</td><td><strong>${office}</strong></td></tr>
        <tr><td>الوزن المُرسَل</td><td><strong>${fmt(weight,2)} غ</strong> (ذهب 24)</td></tr>
        <tr><td>الوزن المستلَم (بعد خصم 0.1٪)</td><td><strong>${fmt(received,2)} غ</strong></td></tr>
        ${price>0?`<tr><td>سعر الغرام</td><td>${price} $/غ</td></tr>`:''}
        ${totalUSD?`<tr class="total-row"><td>القيمة الإجمالية</td><td>${totalUSD} $</td></tr>`:''}
    </tbody>
</table>
<div class="sign">
    <div><p>توقيع المُرسِل</p><br><br></div>
    <div><p>توقيع المُستلِم</p><br><br></div>
</div>
<div class="footer">GoldPro — وثيقة رسمية للشحن | ${dateStr}</div>
<script>window.onload=()=>{window.print();}<\/script>
</body></html>`;

    const w2=window.open('','_blank','width=800,height=700');
    if(w2){w2.document.write(html);w2.document.close();}
    else toast('فعّل النوافذ المنبثقة لطباعة الفاتورة','error');
}

/* ═══════════ EXPENSE ═══════════ */
window.toggleExpCur=()=>{};
/* 👤 بطاقة دفع الموظف: مبلغ يدخل صوارد كوفره ويظهر عند الأدمين في سيولته */
/* 👤 مخزون 705 الخاص بالموظف — سبائكه فقط */
/* ═══════════ 👤 لاقوبال — نظرة الأدمين على الموظفين ═══════════ */
window.openLaGobal=()=>{
    /* اجمع أسماء الموظفين من الكوفر + الديون + المصاريف + السجلّ */
    const emps=new Set();
    Object.keys(window._empCoffer||{}).forEach(e=>emps.add(e));
    (debts||[]).forEach(d=>{ if(d.empOwner)emps.add(d.empOwner); });
    (ops||[]).forEach(o=>{ if(o.empOwner)emps.add(o.empOwner); });
    try{ const _uc=(typeof _usersCache!=='undefined'?_usersCache:{}); Object.keys(_uc).forEach(u=>{ if((_uc[u]||{}).role==='employee')emps.add(u); }); }catch(e){}
    const list=[...emps].filter(Boolean);
    let ov=document.getElementById('laGobalOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='laGobalOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:460px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#7c3aed">👤 لاقوبال — الموظفون</h3>
        ${list.length?list.map(emp=>`
            <div style="margin-bottom:.6rem;padding:.5rem;border:1.5px solid rgba(124,58,237,.25);border-radius:12px;background:rgba(124,58,237,.04)">
                <div style="font-weight:900;font-size:.9rem;color:#7c3aed;margin-bottom:.5rem;text-align:center">${emp}</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem">
                    <button onclick="_laGobalDebts('${emp.replace(/'/g,"\\'")}')" style="padding:.6rem;border:1px solid var(--border);border-radius:10px;background:var(--card2);color:inherit;font-family:Tajawal,sans-serif;font-weight:800;font-size:.72rem;cursor:pointer"><i class="fas fa-book" style="color:#0369a1"></i><br>دفتر الديون</button>
                    <button onclick="_laGobalExp('${emp.replace(/'/g,"\\'")}')" style="padding:.6rem;border:1px solid var(--border);border-radius:10px;background:var(--card2);color:inherit;font-family:Tajawal,sans-serif;font-weight:800;font-size:.72rem;cursor:pointer"><i class="fas fa-receipt" style="color:#dc2626"></i><br>المصاريف</button>
                    <button onclick="_laGobalStock('${emp.replace(/'/g,"\\'")}')" style="padding:.6rem;border:1px solid var(--border);border-radius:10px;background:var(--card2);color:inherit;font-family:Tajawal,sans-serif;font-weight:800;font-size:.72rem;cursor:pointer"><i class="fas fa-crown" style="color:var(--g500)"></i><br>مخزون 705</button>
                    <button onclick="_laGobalDinar('${emp.replace(/'/g,"\\'")}')" style="padding:.6rem;border:1px solid var(--border);border-radius:10px;background:var(--card2);color:inherit;font-family:Tajawal,sans-serif;font-weight:800;font-size:.72rem;cursor:pointer"><i class="fas fa-wallet" style="color:#0d9488"></i><br>مخزون الدينار</button>
                </div>
                <button onclick="_laGobalTake('${emp.replace(/'/g,"\\'")}')" style="width:100%;margin-top:.4rem;padding:.6rem;border:none;border-radius:10px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.8rem;cursor:pointer"><i class="fas fa-hand-holding"></i> أخذ (يعطيه من رصيدك)</button>
                <button onclick="_laGobalLog('${emp.replace(/'/g,"\\'")}')" style="width:100%;margin-top:.35rem;padding:.55rem;border:1.5px solid #6366f1;border-radius:10px;background:transparent;color:#6366f1;font-family:Tajawal,sans-serif;font-weight:800;font-size:.76rem;cursor:pointer"><i class="fas fa-history"></i> سجل عملياته</button>
            </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:2rem">لا يوجد موظفون بعد</div>'}
        <button onclick="document.getElementById('laGobalOverlay').classList.remove('active')" style="width:100%;margin-top:.5rem;padding:.6rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إغلاق</button>
    </div>`;
    ov.classList.add('active');
};
function _laGobalCard(title,color,bodyHtml){
    let ov=document.getElementById('laGobalSubOverlay');
    if(!ov){ ov=document.createElement('div');ov.id='laGobalSubOverlay';ov.className='modal-overlay';document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    ov.innerHTML=`<div class="modal" style="max-width:440px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:${color}">${title}</h3>
        <div style="max-height:56vh;overflow-y:auto">${bodyHtml}</div>
        <button onclick="document.getElementById('laGobalSubOverlay').classList.remove('active')" style="width:100%;margin-top:.5rem;padding:.6rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إغلاق</button>
    </div>`;
    ov.classList.add('active');
}
window._laGobalDebts=(emp)=>{
    const myDebts={};
    debts.forEach(d=>{ if(d.empOwner===emp){ myDebts[d.c]=myDebts[d.c]||{di:0,do:0}; if(d.type==='دينار')myDebts[d.c].di+=d.a; else if(d.type==='دولار')myDebts[d.c].do+=d.a; } });
    const entries=Object.entries(myDebts).filter(([,v])=>Math.abs(v.di)>0.001||Math.abs(v.do)>0.001);
    const html=entries.length?entries.map(([n,v])=>`
        <div style="display:flex;justify-content:space-between;align-items:center;padding:.55rem .6rem;border-bottom:1px solid var(--border)">
            <span style="font-weight:800;font-size:.82rem">${n}</span>
            <span style="text-align:left;font-size:.75rem">
                ${Math.abs(v.di)>0.001?`<span style="color:${v.di>0?'#dc2626':'#16a34a'};font-weight:800">${fmtDin(Math.abs(v.di))} دج</span>`:''}
                ${Math.abs(v.do)>0.001?`<br><span style="color:${v.do>0?'#dc2626':'#16a34a'};font-weight:800">${fmt(Math.abs(v.do),2)} غ</span>`:''}
            </span>
        </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:1.5rem">لا زبائن</div>';
    _laGobalCard('📖 دفتر ديون '+emp,'#0369a1',html);
};
window._laGobalExp=(emp)=>{
    const exps=ops.filter(o=>o.t==='مصاريف'&&o.empOwner===emp).sort((a,b)=>(b._ts||0)-(a._ts||0));
    const tot=exps.reduce((s,o)=>s+(o.a||0),0);
    const html=(exps.length?exps.map(o=>`
        <div style="display:flex;justify-content:space-between;padding:.5rem .6rem;border-bottom:1px solid var(--border)">
            <div><div style="font-weight:800;font-size:.8rem;color:#dc2626">−${fmtDin(o.a||0)} دج</div>
            <div style="font-size:.6rem;color:var(--t3)">${o.dt||''}${o.note?' · '+o.note:''}</div></div>
        </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:1.5rem">لا مصاريف</div>')
        +`<div style="margin-top:.5rem;padding:.5rem;background:var(--card2);border-radius:10px;text-align:center;font-weight:900">الإجمالي: <span style="color:#dc2626">${fmtDin(tot)} دج</span></div>`;
    _laGobalCard('💸 مصاريف '+emp,'#dc2626',html);
};
window._laGobalStock=(emp)=>{
    const myBars=(g730||[]).filter(b=>b.empOwner===emp);
    const totEq=myBars.reduce((s,b)=>s+(Number(b.w)||0)*((Number(b.k)||730)/730),0);
    const html=(myBars.length?myBars.map(b=>`
        <div style="display:flex;justify-content:space-between;align-items:center;padding:.5rem .6rem;border-bottom:1px solid var(--border)">
            <div><div style="font-weight:800;font-size:.85rem">${fmt(b.w,2)} غ · عيار ${fmt(b.k,0)}</div>
            <div style="font-size:.6rem;color:var(--t3)">${b.dt||''}</div></div>
            <div style="display:flex;align-items:center;gap:.5rem">
                <span style="font-weight:900;color:var(--g600);font-size:.78rem">${fmt(b.w*b.k/730,2)} غ 730</span>
                <button onclick="_adminBuyEmpBar('${b.id}','${emp.replace(/'/g,"\\'")}')" style="padding:.35rem .7rem;border:none;border-radius:8px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-family:Tajawal,sans-serif;font-weight:800;font-size:.68rem;cursor:pointer">شراء</button>
            </div>
        </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:1.5rem">لا سبائك</div>')
        +`<div style="margin-top:.5rem;padding:.5rem;background:var(--card2);border-radius:10px;text-align:center;font-weight:900">الإجمالي: <span style="color:var(--g600)">${fmt(totEq,2)} غ (730)</span></div>`;
    _laGobalCard('👑 مخزون 730 — '+emp,'#b45309',html);
};
window._laGobalDinar=(emp)=>{
    const coffer=(window._empCoffer&&window._empCoffer[emp])||0;
    const html=`<div style="text-align:center;padding:2rem">
        <div style="font-size:.75rem;color:var(--t3);margin-bottom:.5rem">صوارد كوفر ${emp}</div>
        <div style="font-size:1.6rem;font-weight:900;color:#0d9488">${fmtDin(coffer)} دج</div>
    </div>`;
    _laGobalCard('💰 مخزون الدينار — '+emp,'#0d9488',html);
};
/* 📜 سجل عمليات الموظف (للأدمين) */
window._laGobalLog=(emp)=>{
    const myOps=ops.filter(o=>o.empOwner===emp).slice(0,100);
    const outTypes=new Set(['أعطيت','بيع','بيع دولار','شحن','مصاريف','سلف','دفع دينار','دفع ذهب 24','بيع سلعة']);
    const html=myOps.length?myOps.map(o=>{
        const out=outTypes.has(o.t);
        const unit=o.m==='دينار'?'DZD':'g';
        const dlines=(typeof opDetailLines==='function')?opDetailLines(o):[];
        const det=dlines.length?dlines.map(l=>`<br><span style="color:var(--t3);font-size:.58rem">${l}</span>`).join(''):'';
        return`<div style="padding:.5rem .6rem;border-bottom:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem">
                <div style="flex:1;min-width:0"><strong style="font-size:.76rem">${o.c||''}</strong>
                <br><small style="color:var(--t2);font-size:.62rem">${o.dt||''} · ${(window._realOpName?_realOpName(o):o.t)}</small>${det}</div>
                <span style="color:${out?'var(--rd)':'var(--gr)'};font-weight:900;font-size:.7rem;white-space:nowrap">${out?'−':'+'}${fmt(o.a||0,2)} ${unit}</span>
            </div>
        </div>`;}).join(''):'<div style="text-align:center;color:var(--t3);padding:1.5rem">لا عمليات</div>';
    _laGobalCard('📜 سجل عمليات '+emp,'#6366f1',html);
};
/* 🖐️ أخذ: الموظف يأخذ مبلغاً من رصيد الأدمين → ينقص سيولتك · يزيد كوفره · دين عندكما */
window._laGobalTake=(emp)=>{
    let ov=document.getElementById('takeEmpOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='takeEmpOverlay';ov.className='modal-overlay';document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#ea580c">🖐️ أخذ — ${emp}</h3>
        <div style="font-size:.68rem;color:var(--t3);text-align:center;margin-bottom:.6rem">المبلغ يُخصم من سيولتك ويدخل كوفر الموظف، ويُسجّل ديناً عندكما</div>
        <input type="text" inputmode="decimal" id="takeEmpAmount" placeholder="💰 المبلغ (دج)" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #ea580c;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this)">
        <input type="text" id="takeEmpNote" placeholder="📝 ملاحظة (اختياري)"
            style="width:100%;padding:.6rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.85rem;text-align:right;margin-bottom:.6rem;box-sizing:border-box">
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('takeEmpOverlay').classList.remove('active')" style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="_saveLaGobalTake('${emp.replace(/'/g,"\\'")}')" style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 تأكيد الأخذ</button>
        </div>
    </div>`;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('takeEmpAmount');if(e)e.focus();},300);
};
window._saveLaGobalTake=(emp)=>{
    const a=readNum('takeEmpAmount');
    const note=(document.getElementById('takeEmpNote').value||'').trim();
    if(!a||a<=0)return toast('أدخل المبلغ','error');
    if(B.دينار<a-0.001)return toast('⚠️ سيولتك غير كافية','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('EMP_TAKE',
        {emp,a,note},
        {op:{c:emp,t:'أخذ (موظف)',m:'دينار',a,_ts:Date.now(),dt:nowStr,note,empOwner:emp}}
    );
    document.getElementById('takeEmpOverlay').classList.remove('active');
    setTimeout(()=>{ toast(`🖐️ أخذ ${emp} ${fmtDin(a)} دج من رصيدك`,'success'); },200);
};
/* الأدمين يشتري سبيكة الموظف: تُسجّل كأن الموظف باعها للحانوت */
window._adminBuyEmpBar=(barId,emp)=>{
    const bar=(g730||[]).find(b=>b.id===barId&&b.empOwner===emp);
    if(!bar)return toast('السبيكة غير موجودة','error');
    const eq705=Math.round(bar.w*bar.k/705*1000)/1000;
    let ov=document.getElementById('buyEmpBarOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='buyEmpBarOverlay';ov.className='modal-overlay';document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:390px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#16a34a">🛒 شراء سبيكة من ${emp}</h3>
        <div style="text-align:center;font-size:.74rem;color:var(--t3);margin-bottom:.6rem">${fmt(bar.w,2)}غ · عيار ${fmt(bar.k,0)} = <b style="color:var(--g600)">${fmt(eq705,2)}غ (705)</b></div>
        <input type="text" inputmode="decimal" id="buyBarPrice" placeholder="💰 سعر الغرام (705) دج" dir="ltr"
            style="width:100%;padding:.65rem;border-radius:10px;border:1.5px solid #16a34a;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.95rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this);_buyBarPreview(${eq705})">
        <div id="buyBarTotal" style="text-align:center;font-size:.8rem;color:var(--t2);margin-bottom:.5rem;min-height:1.2rem"></div>
        <div style="display:flex;gap:.5rem;margin-bottom:.6rem">
            <button type="button" id="buyBarPaid" onclick="window._buyBarPaidState=true;_buyBarSetPaid()" style="flex:1;padding:.6rem;border-radius:10px;border:1.5px solid #16a34a;background:#16a34a;color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.8rem;cursor:pointer">خالص (نقداً)</button>
            <button type="button" id="buyBarUnpaid" onclick="window._buyBarPaidState=false;_buyBarSetPaid()" style="flex:1;padding:.6rem;border-radius:10px;border:1.5px solid #dc2626;background:transparent;color:#dc2626;font-family:Tajawal,sans-serif;font-weight:900;font-size:.8rem;cursor:pointer">غير خالص (دين)</button>
        </div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('buyEmpBarOverlay').classList.remove('active')" style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="_saveBuyEmpBar('${barId}','${emp.replace(/'/g,"\\'")}',${eq705})" style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 شراء</button>
        </div>
    </div>`;
    window._buyBarPaidState=true;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('buyBarPrice');if(e)e.focus();},300);
};
window._buyBarSetPaid=()=>{
    const paid=window._buyBarPaidState;
    const p=document.getElementById('buyBarPaid'),u=document.getElementById('buyBarUnpaid');
    if(p){p.style.background=paid?'#16a34a':'transparent';p.style.color=paid?'#fff':'#16a34a';}
    if(u){u.style.background=!paid?'#dc2626':'transparent';u.style.color=!paid?'#fff':'#dc2626';}
};
window._buyBarPreview=(eq705)=>{
    const p=readNum('buyBarPrice');
    const el=document.getElementById('buyBarTotal');
    if(el)el.innerHTML=p>0?`المجموع: <b style="color:#16a34a">${fmtDin(p*eq705)} دج</b>`:'';
};
window._saveBuyEmpBar=(barId,emp,eq705)=>{
    const bar=(g730||[]).find(b=>b.id===barId&&b.empOwner===emp);
    if(!bar)return toast('السبيكة غير موجودة','error');
    const price=readNum('buyBarPrice');
    if(!price||price<=0)return toast('أدخل سعر الغرام','error');
    const paid=window._buyBarPaidState!==false;
    const total=Math.round(price*eq705);
    /* 🔒 حارس السيولة: الشراء الخالص يخصم من سيولتك — تحقّق أنها تكفي */
    if(paid && B.دينار < total-0.001){
        return toast(`⚠️ السيولة غير كافية — المتاح ${fmtDin(B.دينار)} دج · المطلوب ${fmtDin(total)} دج`,'error');
    }
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const note=`شراء سبيكة ${fmt(bar.w,2)}غ عيار ${fmt(bar.k,0)} من ${emp} بسعر ${fmtDin(price)}/غ = ${fmtDin(total)} دج · ${paid?'خالص':'غير خالص'}`;
    const _iid='BEB-'+uid();
    /* فاتورة شراء في أرشيفك أنت (اشتريت السبيكة من الموظف) */
    const _inv={id:_iid,c:emp,t:'buy',ps:paid?'full':'debt',dt:nowStr,
        items:[{id:uid(),w:bar.w,k:bar.k,is1000:bar.k>=999,eq730:bar.w*bar.k/730,ppg:price,total}],
        tp:total,akhd:paid?total:0,prevBal:0,empOwner:undefined,by:(window._currentUser||''),src:'شراء من موظف'};
    emitEvent('ADMIN_BUY_EMP_BAR',
        {barId,emp,w:bar.w,k:bar.k,price,total,paid,iid:_iid},
        {
            invoice:_inv,
            /* عمليتك أنت: شراء (تظهر في سجلك وأرشيفك) */
            op:{c:emp,t:'شراء',m:'دينار',a:total,_ts:Date.now(),dt:nowStr,note,iid:_iid,by:(window._currentUser||'')},
            /* عملية الموظف: بيع للحانوت (تظهر في سجله) */
            op2:{c:'الحانوت',t:'بيع',m:'دينار',a:total,_ts:Date.now(),dt:nowStr,note:`بيع سبيكة ${fmt(bar.w,2)}غ عيار ${fmt(bar.k,0)} للحانوت = ${fmtDin(total)} دج · ${paid?'خالص':'دين'}`,empOwner:emp}
        }
    );
    document.getElementById('buyEmpBarOverlay').classList.remove('active');
    setTimeout(()=>{ try{document.getElementById('laGobalSubOverlay').classList.remove('active');}catch(e){} _laGobalStock(emp); toast(`✅ اشتريت السبيكة — ${paid?'خالص':'دين'}`,'success'); },200);
};

window.openEmpStock=()=>{
    const me=_currentUser;
    const myBars=(g730||[]).filter(b=>b.empOwner===me);
    let ov=document.getElementById('empStockOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='empStockOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    const totEq=myBars.reduce((s,b)=>s+(Number(b.w)||0)*((Number(b.k)||730)/730),0);
    ov.innerHTML=`<div class="modal" style="max-width:440px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:var(--g600)">👑 مخزون 730 — سبائكك</h3>
        <div style="text-align:center;font-size:.72rem;color:var(--t3);margin-bottom:.5rem">الإجمالي: <b style="color:var(--g600)">${fmt(totEq,2)} غ (730)</b></div>
        <div style="max-height:54vh;overflow-y:auto;display:flex;flex-direction:column;gap:.35rem">
            ${myBars.length?myBars.map(b=>`
                <div style="display:flex;justify-content:space-between;align-items:center;padding:.5rem .6rem;border:1px solid var(--border);border-radius:10px;background:var(--card2)">
                    <div><div style="font-weight:800;font-size:.85rem">${fmt(b.w,2)} غ · عيار ${fmt(b.k,0)}</div>
                    <div style="font-size:.6rem;color:var(--t3)">${b.dt||''}${b.desc?' · '+b.desc:''}</div></div>
                    <span style="font-weight:900;color:var(--g600);font-size:.8rem">${fmt(b.w*b.k/730,2)} غ 730</span>
                </div>`).join(''):'<div style="text-align:center;color:var(--t3);padding:2rem">لا سبائك بعد</div>'}
        </div>
        <button onclick="document.getElementById('empStockOverlay').classList.remove('active')"
            style="width:100%;margin-top:.6rem;padding:.6rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إغلاق</button>
    </div>`;
    ov.classList.add('active');
};

window.openEmpPay=()=>{
    let ov=document.getElementById('empPayOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='empPayOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#16a34a">💵 دفع</h3>
        <div style="font-size:.68rem;color:var(--t3);text-align:center;margin-bottom:.6rem">المبلغ يدخل صوارد كوفرك ويظهر عند الإدارة</div>
        <input type="text" inputmode="decimal" id="empPayAmount" placeholder="💰 المبلغ (دج)" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #16a34a;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this)">
        <input type="text" id="empPayNote" placeholder="📝 ملاحظة (اختياري)"
            style="width:100%;padding:.6rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.85rem;text-align:right;margin-bottom:.6rem;box-sizing:border-box">
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('empPayOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveEmpPay()"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 حفظ</button>
        </div>
    </div>`;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('empPayAmount');if(e)e.focus();},300);
};
window.saveEmpPay=()=>{
    const a=readNum('empPayAmount');
    const note=(document.getElementById('empPayNote').value||'').trim();
    if(!a||a<=0)return toast('أدخل المبلغ','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('EMP_PAY',
        {emp:_currentUser,a,note},
        {op:{c:_currentUser,t:'دفع (موظف)',m:'دينار',a,_ts:Date.now(),dt:nowStr,note,empOwner:_currentUser}}
    );
    document.getElementById('empPayOverlay').classList.remove('active');
    setTimeout(()=>{ _renderEmpHome(); toast('💵 دُفع '+fmtDin(a)+' دج — ظهر في كوفرك','success'); },200);
};

/* ═══════════ 💵 أخذ / دفع دينار على الزبون (من/إلى صوارد الكوفر) ═══════════ */
window.openPayTake=(dir)=>{
    const isPay=dir==='pay';
    let ov=document.getElementById('payTakeOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='payTakeOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    const col=isPay?'#dc2626':'#16a34a';
    const grad=isPay?'linear-gradient(135deg,#dc2626,#b91c1c)':'linear-gradient(135deg,#16a34a,#15803d)';
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:${col}">${isPay?'📤 دفع دينار للزبون':'📥 أخذ دينار من الزبون'}</h3>
        <div style="font-size:.68rem;color:var(--t3);text-align:center;margin-bottom:.5rem">
            ${isPay?'يخرج من الرصيد ويُسجّل على الزبون (له علينا ← لنا عليه)':'يدخل الرصيد ويُنقص دين الزبون'}
        </div>
        <div style="display:flex;gap:.4rem;margin-bottom:.55rem">
            <label style="flex:1;display:flex;align-items:center;justify-content:center;gap:.3rem;padding:.5rem;border:1.5px solid ${col};border-radius:10px;cursor:pointer;font-weight:800;font-size:.85rem;background:var(--card2)">
                <input type="radio" name="ptCur" value="دينار" checked onchange="_ptCurChg()"> 💵 دينار
            </label>
            <label style="flex:1;display:flex;align-items:center;justify-content:center;gap:.3rem;padding:.5rem;border:1.5px solid var(--pu,#7c3aed);border-radius:10px;cursor:pointer;font-weight:800;font-size:.85rem;background:var(--card2)">
                <input type="radio" name="ptCur" value="ذهب 24" onchange="_ptCurChg()"> 💎 ذهب 24
            </label>
        </div>
        <input type="text" id="ptCust" placeholder="👤 اسم الزبون" autocomplete="off"
            oninput="window._acShow&&_acShow(this)" onfocus="setTimeout(()=>window._acShow&&_acShow(this),30)" onblur="setTimeout(()=>window._acHide&&_acHide(),220)"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid ${col};background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.95rem;font-weight:700;text-align:right;margin-bottom:.5rem;box-sizing:border-box">
        <input type="text" inputmode="decimal" id="ptAmount" placeholder="💰 المبلغ (دج)" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this)">
        <input type="text" id="ptNote" placeholder="📝 ملاحظة (اختياري)"
            style="width:100%;padding:.6rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:.85rem;text-align:right;margin-bottom:.6rem;box-sizing:border-box">
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('payTakeOverlay').classList.remove('active')"
                style="flex:1;padding:.65rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="savePayTake('${dir}')"
                style="flex:2;padding:.65rem;border:none;border-radius:12px;background:${grad};color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">💾 حفظ</button>
        </div>
    </div>`;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('ptCust');if(e)e.focus();},300);
};
/* تبديل العملة بين الدينار وذهب 24 — يُحدّث نصّ حقل المبلغ */
window._ptCurChg=()=>{
    const g=(document.querySelector('input[name="ptCur"]:checked')?.value)==='ذهب 24';
    const el=document.getElementById('ptAmount');
    if(el)el.placeholder=g?'💰 الوزن (غ ذهب 24)':'💰 المبلغ (دج)';
};
window.savePayTake=(dir)=>{
    const isPay=dir==='pay';
    const c=(document.getElementById('ptCust').value||'').trim();
    const a=readNum('ptAmount');
    const note=(document.getElementById('ptNote').value||'').trim();
    const cur=(document.querySelector('input[name="ptCur"]:checked')?.value)||'دينار';
    if(!c)return toast('أدخل اسم الزبون','error');
    if(!a||a<=0)return toast(cur==='ذهب 24'?'أدخل الوزن':'أدخل المبلغ','error');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const _emp=window._userRole==='employee'?_currentUser:null;
    const _close=()=>{ document.getElementById('payTakeOverlay').classList.remove('active');
        setTimeout(()=>{ updAll(); const u=cur==='ذهب 24'?(fmt(a,2)+' غ (24)'):(fmtDin(a)+' دج');
            toast((isPay?'📤 دُفع ':'📥 أُخذ ')+u,'success'); },150); };

    if(cur==='ذهب 24'){
        /* ═══ ذهب 24: دفع يُخرج من مخزون 24 · أخذ يُدخله — مع حارس على المخزون ═══ */
        const mine24=(g24||[]).filter(b=> _emp ? b.empOwner===_emp : !b.empOwner);
        let extra={};
        if(isPay){
            const av=mine24.reduce((s,b)=>s+(b.w||0),0);
            if(av < a-0.005)return toast(`⚠️ مخزون ذهب 24 غير كافٍ (متاح: ${fmt(av,2)} غ)`,'error');
            /* اختر السبائك للإخراج (الأحدث أولاً) */
            const barsRemove=[],barUpdates=[]; let rem=a;
            for(let i=mine24.length-1;i>=0 && rem>0.005;i--){ const bar=mine24[i];
                if(bar.w<=rem+0.005){barsRemove.push(bar.id);rem=parseFloat((rem-bar.w).toFixed(4));}
                else{barUpdates.push({id:bar.id,pool:'24',newW:parseFloat((bar.w-rem).toFixed(4))});rem=0;} }
            extra={barsRemove,barUpdates};
            emitEvent('DINAR_MOVE',
                {dir,c,a,cur:'ذهب 24',empOwner:_emp,...extra},
                {op:{c,t:'دفع ذهب 24',m:'ذهب 24',a,_ts:Date.now(),dt:nowStr,note:note||undefined,empOwner:_emp||undefined}}
            );
        }else{
            const bid='b'+Date.now()+Math.random().toString(36).slice(2,6);
            const nb={id:bid,pool:'24',w:a,k:1000}; if(_emp)nb.empOwner=_emp;
            emitEvent('DINAR_MOVE',
                {dir,c,a,cur:'ذهب 24',empOwner:_emp,barsAdd:[nb]},
                {op:{c,t:'أخذ ذهب 24',m:'ذهب 24',a,_ts:Date.now(),dt:nowStr,note:note||undefined,empOwner:_emp||undefined},
                 bars:{[bid]:{desc:'أخذ ذهب 24 من '+c,dt:nowStr,src:'أخذ'}}}
            );
        }
        return _close();
    }

    /* ═══ دينار (كما كان) ═══ */
    emitEvent('DINAR_MOVE',
        {dir,c,a,cur:'دينار',empOwner:_emp},
        {op:{c,t:isPay?'دفع دينار':'أخذ دينار',m:'دينار',a,_ts:Date.now(),dt:nowStr,note:note||undefined,empOwner:_emp||undefined}}
    );
    _close();
};

window.openExpense=()=>{
    document.getElementById('expAmount').value='';
    document.getElementById('expNote').value='';
    document.getElementById('expCustomer').value='';
    document.getElementById('expKind').value='';
    const _isEmp=window._userRole==='employee';
    /* 👤 النوع يُضبط تلقائياً وتُخفى الأزرار للجميع:
       الموظف → قوبال · الأدمين → حانوت (لا داعي لاختيار «قوبال» عنده) */
    const _kindRow=document.getElementById('expKindShop')?.parentElement;
    if(_kindRow)_kindRow.style.display='none';
    _setExpKind(_isEmp?'قوبال':'حانوت');
    /* المصاريف بالدينار فقط (خيار الدولار محذوف) */
    const _ec=document.querySelector('input[name="expCur"][value="دينار"]'); if(_ec)_ec.checked=true;
    const _ecw=document.getElementById('expCustomerWrap'); if(_ecw)_ecw.style.display='none';
    document.getElementById('expAmount').placeholder='💰 القيمة (دج)';
    document.getElementById('expModal').classList.add('active');
    setTimeout(()=>document.getElementById('expAmount').focus(),350);
};
/* اختيار نوع المصروف (حانوت/قوبال) — إلزامي */
window._setExpKind=(kind)=>{
    document.getElementById('expKind').value=kind||'';
    const shop=document.getElementById('expKindShop'), gob=document.getElementById('expKindGobal');
    if(shop){shop.style.background=kind==='حانوت'?'var(--g500)':'transparent';shop.style.color=kind==='حانوت'?'#fff':'var(--g600)';}
    if(gob){gob.style.background=kind==='قوبال'?'#7c3aed':'transparent';gob.style.color=kind==='قوبال'?'#fff':'#7c3aed';}
};
/* 🗂️ أرشيف المصاريف مع فلترة (حانوت / قوبال / الكل) */
window._expFilter='all';
window.openExpArchive=()=>{
    _expFilter='all';
    let ov=document.getElementById('expArchiveOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='expArchiveOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    _renderExpArchive();
    ov.classList.add('active');
};
window._setExpFilter=(f)=>{ _expFilter=f; _renderExpArchive(); };
function _renderExpArchive(){
    const ov=document.getElementById('expArchiveOverlay'); if(!ov)return;
    /* 👤 أرشيف الأدمين = مصاريفه فقط · الموظف = مصاريفه (مصاريف الموظفين في لاقوبال) */
    const _me=window._currentUser, _isEmp=window._userRole==='employee';
    const all=ops.filter(o=>o.t==='مصاريف'&&(_isEmp?o.empOwner===_me:!o.empOwner)).sort((a,b)=>(b._ts||0)-(a._ts||0));
    const filtered=_expFilter==='all'?all:all.filter(o=>(o.expKind||'')===_expFilter);
    const tot=filtered.reduce((s,o)=>s+(o.a||0),0);
    const totShop=all.filter(o=>o.expKind==='حانوت').reduce((s,o)=>s+(o.a||0),0);
    const totGobal=all.filter(o=>o.expKind==='قوبال').reduce((s,o)=>s+(o.a||0),0);
    const _btn=(f,lbl,col)=>`<button onclick="_setExpFilter('${f}')" style="flex:1;padding:.5rem;border-radius:10px;border:1.5px solid ${col};background:${_expFilter===f?col:'transparent'};color:${_expFilter===f?'#fff':col};font-family:Tajawal,sans-serif;font-weight:900;font-size:.78rem;cursor:pointer">${lbl}</button>`;
    ov.innerHTML=`<div class="modal" style="max-width:460px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center">🗂️ أرشيف المصاريف</h3>
        ${totGobal>0?`<div style="display:flex;gap:.4rem;margin:.5rem 0">
            ${_btn('all','الكل','#0369a1')}
            ${_btn('حانوت','حانوت','#16a34a')}
            ${_btn('قوبال','قوبال','#7c3aed')}
        </div>`:''}
        ${totGobal>0?`<div style="display:flex;gap:.4rem;margin-bottom:.6rem;font-size:.62rem;text-align:center">
            <div style="flex:1;background:rgba(22,163,74,.1);border-radius:8px;padding:.35rem"><b style="color:#16a34a">${fmtDin(totShop)}</b><br>حانوت</div>
            <div style="flex:1;background:rgba(124,58,237,.1);border-radius:8px;padding:.35rem"><b style="color:#7c3aed">${fmtDin(totGobal)}</b><br>قوبال</div>
        </div>`:''}
        <div style="max-height:50vh;overflow-y:auto">
            ${filtered.length?filtered.map(o=>{
                const kc=o.expKind==='حانوت'?'#16a34a':o.expKind==='قوبال'?'#7c3aed':'#6b7280';
                return`<div style="display:flex;justify-content:space-between;align-items:center;padding:.55rem .6rem;border-bottom:1px solid var(--border);gap:.5rem">
                    <div style="flex:1;min-width:0">
                        <div style="font-weight:800;font-size:.8rem;color:#dc2626">−${fmtDin(o.a||0)} دج</div>
                        <div style="font-size:.62rem;color:var(--t3)">${o.dt||''}${o.note?' · '+o.note:''}</div>
                    </div>
                    <span style="font-size:.6rem;font-weight:900;color:${kc};background:${kc}22;padding:.15rem .5rem;border-radius:1rem;white-space:nowrap">${o.expKind||'—'}</span>
                </div>`;}).join(''):'<div style="text-align:center;color:var(--t3);padding:2rem">لا توجد مصاريف في هذا القسم</div>'}
        </div>
        <div style="margin-top:.5rem;padding:.5rem;background:var(--card2);border-radius:10px;text-align:center;font-weight:900;font-size:.85rem">
            الإجمالي (${_expFilter==='all'?'الكل':_expFilter}): <span style="color:#dc2626">${fmtDin(tot)} دج</span>
        </div>
        <button onclick="document.getElementById('expArchiveOverlay').classList.remove('active');openExpense()"
            style="width:100%;margin-top:.5rem;padding:.7rem;border:none;border-radius:12px;background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;font-size:.9rem;cursor:pointer">＋ مصروف جديد</button>
        <button onclick="document.getElementById('expArchiveOverlay').classList.remove('active')"
            style="width:100%;margin-top:.5rem;padding:.6rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إغلاق</button>
    </div>`;
}
window.saveExp=()=>{
    const a=readNum('expAmount');
    const n=document.getElementById('expNote').value.trim();
    const _isEmp=window._userRole==='employee';
    const kind=_isEmp?'قوبال':'حانوت';  /* تلقائي: الموظف قوبال · الأدمين حانوت */
    const cur=document.querySelector('input[name="expCur"]:checked').value;
    if(!a||a<=0)return toast('حدد قيمة المصروف','error');
    if(!kind)return toast('⚠️ اختر نوع المصروف: حانوت أو قوبال','error');
    const _emp=_isEmp?_currentUser:null;
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    if(cur==='دولار'){
        const cust=document.getElementById('expCustomer').value.trim();
        if(!cust)return toast('أدخل اسم الزبون للمصاريف بالسلعة','error');
        emitEvent('EXPENSE',{cur,a,n,cust,kind,empOwner:_emp},{op:{c:cust,t:'مصاريف',m:'دولار',a,_ts:Date.now(),dt:nowStr,note:n,expKind:kind,empOwner:_emp}});
        closeModal('expModal');
        toast(`💸 مصاريف ${a.toLocaleString('fr-FR')}$ — ${kind} — لصالح ${cust}`);
    }else{
        if(B.دينار<a-0.001)return toast('⚠️ السيولة غير كافية','error');
        emitEvent('EXPENSE',{cur,a,n,kind,empOwner:_emp},{op:{c:n||('مصاريف — '+kind),t:'مصاريف',m:'دينار',a,_ts:Date.now(),dt:nowStr,note:n,expKind:kind,empOwner:_emp}});
        closeModal('expModal');
        if(_isEmp&&window._renderEmpHome)setTimeout(_renderEmpHome,200);
        toast(`💸 تم خصم مصروف ${kind}`);
    }
};

/* ═══════════ DUBAI ═══════════ */
window.openDubai=()=>{
    document.getElementById('dubaiOffice').value='';document.getElementById('dubaiWeight').value='';
    /* تعبئة سعر الشاشة اللحظي تلقائياً */
    document.getElementById('dubaiPrice').value=liveSpotPrice>0?liveSpotPrice:'';
    document.getElementById('dubaiDisc').value='0';
    document.getElementById('dubaiTotal').textContent='💰 0 USD';
    document.getElementById('dubaiModal').classList.add('active');
    setTimeout(()=>document.getElementById('dubaiOffice').focus(),350);
};
const _modalFields={
    dubaiFields:['dubaiOffice','dubaiWeight','dubaiPrice','dubaiDisc'],
    shipFields:['shipWeight','shipPrice','shipOffice'],
};
const _modalSave={
    dubaiFields:()=>saveDubai(),
    shipFields:()=>saveShip(),
};
window.modalNav=(e,group,idx)=>{
    const fields=_modalFields[group];
    if(e.key==='ArrowDown'||e.key==='Enter'){
        e.preventDefault();
        if(idx<fields.length-1)document.getElementById(fields[idx+1]).focus();
        else _modalSave[group]();
    }else if(e.key==='ArrowUp'){
        e.preventDefault();
        if(idx>0)document.getElementById(fields[idx-1]).focus();
    }
};
/* alias للتوافق مع dubaiNav القديم */
window.dubaiNav=(e,idx)=>modalNav(e,'dubaiFields',idx);
/* ══ حاسبة سعر البيع في دبي ══ */
/* مفتاح خاص بحاسبة دبي — خارج نطاق gp12_ حتى لا يُمسح عند إعادة الضبط */
const _dcKey=()=>'dc_calc_vals_'+(typeof _SITE!=='undefined'&&_SITE?_SITE+'_':'')+(_currentUser||'_');
window._dubaiCalcVals=null;
window._loadDubaiCalc=()=>{ try{ window._dubaiCalcVals=JSON.parse(localStorage.getItem(_dcKey())||'null'); }catch(e){ window._dubaiCalcVals=null; } if(window._dubaiCalcVals&&typeof _applyDubaiCalcSettings==='function')_applyDubaiCalcSettings(window._dubaiCalcVals); };
function _saveDubaiCalcInputs(){
    const vals={
        disc    :document.getElementById('dcDisc').value,
        ship    :document.getElementById('dcShip').value,
        dollar  :document.getElementById('dcDollar').value,
        expenses:document.getElementById('dcExpenses').value
    };
    try{localStorage.setItem(_dcKey(),JSON.stringify(vals));}catch(e){}
    window._dubaiCalcVals=vals;
    /* مزامنة عبر الأجهزة: تُحفظ ضمن إعدادات Firebase */
    if(typeof _scheduleSave==='function')_scheduleSave();
}
/* تطبيق إعدادات دبي الواردة من جهاز آخر */
window._applyDubaiCalcSettings=(vals)=>{
    if(!vals||typeof vals!=='object')return;
    try{localStorage.setItem(_dcKey(),JSON.stringify(vals));}catch(e){}
    window._dubaiCalcVals=vals;
    const set=(id,v)=>{const e=document.getElementById(id); if(e&&v!==undefined&&document.activeElement!==e)e.value=v;};
    set('dcDisc',vals.disc); set('dcShip',vals.ship); set('dcDollar',vals.dollar); set('dcExpenses',vals.expenses);
    if(typeof _refreshDubaiSell==='function')_refreshDubaiSell();
    const m=document.getElementById('dubaiCalcModal');
    if(m&&m.classList.contains('active')&&typeof calcDubaiSell==='function')calcDubaiSell();
};

/* ═══════════ تصوير السبائك → Google Vision OCR → تعبئة الفاتورة ═══════════ */
const _VISION_KEY='gp_vision_key';
function _getVisionKey(){
    const s=(typeof window!=='undefined'&&window._sharedVisionKey)||'';
    if(s)return s;
    try{return localStorage.getItem(_VISION_KEY)||'';}catch(e){return '';}
}
window.saveVisionKey=()=>{
    const v=(document.getElementById('visionKeyInput').value||'').trim();
    try{localStorage.setItem(_VISION_KEY,v);}catch(e){}
    if(typeof _saveSharedVisionKey==='function'){
        _saveSharedVisionKey(v)
            .then(()=>toast(v?'✅ حُفظ المفتاح لكل المستخدمين':'تم مسح المفتاح','success'))
            .catch(()=>toast('✅ حُفظ المفتاح بجهازك فقط','info'));
    }else{
        toast(v?'✅ حُفظ المفتاح':'تم مسح المفتاح','info');
    }
};
window.onBarPhoto=(e)=>{
    const file=e.target.files&&e.target.files[0]; if(!file)return; e.target.value='';
    const key=_getVisionKey();
    if(!key){ toast('⚠️ أدخل مفتاح Google Vision في الإعدادات أولاً','error'); return; }
    toast('📷 جاري قراءة الصورة...','info');
    const fr=new FileReader();
    fr.onload=async ev=>{
        const b64=String(ev.target.result).split(',')[1];
        let res,raw;
        try{
            res=await fetch('https://vision.googleapis.com/v1/images:annotate?key='+encodeURIComponent(key),{
                method:'POST',headers:{'Content-Type':'application/json'},
                body:JSON.stringify({requests:[{image:{content:b64},features:[{type:'DOCUMENT_TEXT_DETECTION'}]}]})
            });
        }catch(err){ alert('🚫 تعذّر الاتصال بـ Vision (شبكة أو منع):\n'+((err&&err.message)||err)); return; }
        try{ raw=await res.text(); }catch(_){ raw=''; }
        let data={}; try{ data=JSON.parse(raw); }catch(_){}
        const errMsg=(data.error&&data.error.message)||(data.responses&&data.responses[0]&&data.responses[0].error&&data.responses[0].error.message);
        if(!res.ok||errMsg){ alert('🚫 خطأ Vision (HTTP '+res.status+'):\n'+(errMsg||raw||'بلا تفاصيل')); return; }
        const text=(data.responses&&data.responses[0]&&data.responses[0].fullTextAnnotation&&data.responses[0].fullTextAnnotation.text)||'';
        if(!text){ alert('Vision لم يُرجِع أي نص — جرّب صورة أوضح وأقرب.'); return; }
        const bars=_parseBars(text);
        if(!bars.length){ alert('قرأ Vision النصّ التالي لكن لم أجد أزواج عيار/وزن:\n\n'+text); return; }
        _showBarsReview(bars);
    };
    fr.readAsDataURL(file);
};
/* العيار = عدد صحيح 500–999، الوزن = رقم عشري؛ يُقرنان بأي ترتيب */
function _parseBars(text){
    const raw=String(text);
    /* ورقة تحليل XRF: فيها Au + وزن بجانبه g → سبيكة واحدة بقيم دقيقة */
    if(/\bAu\b/i.test(raw) && /(Poids|\d+(?:[.,]\d+)?\s*g\b)/i.test(raw)){
        const xb=_parseXrf(raw);
        if(xb.length) return xb;
    }
    /* ملصقات برتقالية: العيار صحيح 500–999، الوزن عشري، يُقرنان بأي ترتيب */
    const toks=(raw.replace(/,/g,'.').match(/\d+(?:\.\d+)?/g)||[]);
    const bars=[]; let cur={k:0,w:0};
    const push=()=>{ if(cur.k||cur.w){bars.push(cur);cur={k:0,w:0};} };
    for(const t of toks){
        const n=parseFloat(t);
        const isKarat=(t.indexOf('.')<0 && n>=500 && n<=999);
        if(isKarat){ if(cur.k) push(); cur.k=n; }
        else { if(cur.w) push(); cur.w=n; }
        if(cur.k&&cur.w) push();
    }
    push();
    return bars.filter(b=>b.w>0);
}
/* ورقة/أوراق تحليل: لكل Au عياره، ويُقرن بأقرب وزن (Poids/g) — يدعم عدّة أوراق */
function _parseXrf(raw){
    const s=String(raw).replace(/,/g,'.');
    /* مواضع كل العيارات: "Au <رقم>" */
    const karats=[]; let m;
    const reAu=/\bAu\b[^0-9]{0,6}(\d{3}(?:\.\d+)?)/gi;
    while((m=reAu.exec(s))!==null){ karats.push({pos:m.index, k:Math.round(parseFloat(m[1]))}); }
    /* مواضع كل الأوزان: "Poids : <رقم>" أو "<رقم> g" */
    const weights=[];
    const reP=/Poids[^0-9]{0,6}(\d+(?:\.\d+)?)/gi;
    while((m=reP.exec(s))!==null){ weights.push({pos:m.index, w:parseFloat(m[1])}); }
    if(!weights.length){
        const reG=/(\d+(?:\.\d+)?)\s*g\b/gi;
        while((m=reG.exec(s))!==null){ weights.push({pos:m.index, w:parseFloat(m[1])}); }
    }
    /* لكل عيار: اقرن بأقرب وزن يأتي بعده (وإلا أقرب وزن مطلقاً) */
    const usedW=new Set(); const bars=[];
    for(const ka of karats){
        let best=-1,bestD=Infinity;
        for(let i=0;i<weights.length;i++){
            if(usedW.has(i))continue;
            const after=weights[i].pos>=ka.pos;
            const d=(after?0:1e9)+Math.abs(weights[i].pos-ka.pos);
            if(d<bestD){bestD=d;best=i;}
        }
        const w=best>=0?weights[best].w:0; if(best>=0)usedW.add(best);
        if(ka.k>0||w>0)bars.push({k:ka.k||0,w:w||0});
    }
    /* لو لم نجد أي Au لكن وُجدت أوزان فقط */
    if(!bars.length){ for(const wt of weights){ if(wt.w>0)bars.push({k:0,w:wt.w}); } }
    return bars;
}
function _showBarsReview(bars){
    let m=document.getElementById('barsReviewModal');
    if(!m){ m=document.createElement('div'); m.id='barsReviewModal'; m.className='modal-overlay'; document.body.appendChild(m); }
    const rows=bars.map((b,i)=>`
        <div class="brRow" style="display:flex;gap:.4rem;align-items:center;margin-bottom:.4rem">
            <span style="color:var(--t2);font-size:.8rem;width:1.3rem">${i+1}</span>
            <input id="brK_${i}" value="${b.k||''}" inputmode="numeric" placeholder="العيار" style="flex:1;padding:.5rem;border:1.5px solid var(--border);border-radius:8px;text-align:center;background:var(--card);color:var(--t);font-family:inherit">
            <input id="brW_${i}" value="${b.w||''}" inputmode="decimal" placeholder="الوزن" style="flex:1;padding:.5rem;border:1.5px solid var(--border);border-radius:8px;text-align:center;background:var(--card);color:var(--t);font-family:inherit">
            <button onclick="this.closest('.brRow').remove()" style="background:transparent;border:none;color:#dc2626;font-size:1.1rem;cursor:pointer">🗑</button>
        </div>`).join('');
    m.innerHTML=`<div class="modal-box" style="max-width:430px">
        <div class="modal-header"><h3 style="font-size:.95rem">📷 مراجعة السبائك (${bars.length})</h3><button class="close-btn" onclick="closeModal('barsReviewModal')">✕</button></div>
        <div style="padding:.9rem">
            <div style="font-size:.72rem;color:var(--t2);text-align:center;margin-bottom:.6rem">راجع الأرقام وعدّلها ثم أدرجها في الفاتورة</div>
            <div style="display:flex;gap:.4rem;margin-bottom:.3rem;font-size:.7rem;color:var(--t3)"><span style="width:1.3rem"></span><span style="flex:1;text-align:center">العيار</span><span style="flex:1;text-align:center">الوزن (غ)</span><span style="width:1.3rem"></span></div>
            <div id="barsReviewList" style="max-height:48vh;overflow-y:auto">${rows}</div>
            <button onclick="confirmBarsReview(${bars.length})" style="width:100%;margin-top:.6rem;padding:.65rem;border:none;border-radius:10px;background:#16a34a;color:#fff;font-weight:800;font-size:.9rem;font-family:inherit;cursor:pointer">✅ إدراج في الفاتورة</button>
        </div></div>`;
    m.classList.add('active');
}
window.confirmBarsReview=(n)=>{
    const out=[];
    for(let i=0;i<n;i++){
        const ke=document.getElementById('brK_'+i), we=document.getElementById('brW_'+i);
        if(!ke||!we)continue;
        const k=parseFloat(String(ke.value||'').replace(',','.'))||0;
        const w=parseFloat(String(we.value||'').replace(',','.'))||0;
        if(w>0) out.push({k,w});
    }
    if(!out.length){ toast('لا سبائك للإدراج','error'); return; }
    _fillInvFromBars(out);
    closeModal('barsReviewModal');
    toast('✅ أُدرجت '+out.length+' سبيكة','success');
};
function _fillInvFromBars(bars){
    for(const b of bars){
        let target=null;
        for(let i=1;i<=invRows;i++){
            const we=document.getElementById('inv_w_'+i);
            if(we && !(parseInvNum(we.value)>0)){ target=i; break; }
        }
        if(target==null){ addInvRow(true); target=invRows; }
        const we=document.getElementById('inv_w_'+target), ke=document.getElementById('inv_k_'+target);
        if(we) we.value=String(b.w);
        if(ke && b.k>0) ke.value=String(b.k);
        if(typeof calcInvRow==='function') calcInvRow(target);
    }
    if(typeof saveDraft==='function') saveDraft();
}

/* ═══════════ ترباح — ملاحظات حرّة (لا تدخل أي حساب أو رصيد) ═══════════ */
const _tarbahKey=()=>'tarbah_notes_'+(typeof _SITE!=='undefined'&&_SITE?_SITE+'_':'')+(_currentUser||'_');
window._tarbahList=[];
window._loadTarbah=()=>{
    try{ window._tarbahList=JSON.parse(localStorage.getItem(_tarbahKey())||'[]')||[]; }catch(e){ window._tarbahList=[]; }
    if(typeof _renderTarbahList==='function')_renderTarbahList();
};
function _tarbahPersist(){
    try{localStorage.setItem(_tarbahKey(),JSON.stringify(window._tarbahList));}catch(e){}
    if(typeof _scheduleSave==='function')_scheduleSave();   /* مزامنة عبر الأجهزة عبر إعدادات Firebase */
    if(typeof updAll==='function')try{updAll();}catch(e){}  /* 📒 تحديث ذهب البيع فوراً */
}
window._applyTarbah=(jsonStr)=>{
    try{ const arr=JSON.parse(jsonStr); if(Array.isArray(arr)){ window._tarbahList=arr; try{localStorage.setItem(_tarbahKey(),jsonStr);}catch(e){} _renderTarbahList(); } }catch(e){}
};

/* ═══════════ 📝 ملاحظات نصّية حرّة (كومنت) — تُحفظ وتُحذف · لا تدخل أي حساب ═══════════ */
const _tbNotesKey=()=>'free_notes_'+(typeof _SITE!=='undefined'&&_SITE?_SITE+'_':'')+(_currentUser||'_');
window._tbNotesList=[];
window._loadTbNotes=()=>{
    try{ window._tbNotesList=JSON.parse(localStorage.getItem(_tbNotesKey())||'[]')||[]; }catch(e){ window._tbNotesList=[]; }
    if(typeof _renderTbNotes==='function')_renderTbNotes();
};
function _tbNotesPersist(){ try{localStorage.setItem(_tbNotesKey(),JSON.stringify(window._tbNotesList));}catch(e){} }
window.addTbNote=()=>{
    const el=document.getElementById('tbNoteText'); if(!el)return;
    const txt=(el.value||'').trim();
    if(!txt)return toast('اكتب الملاحظة أولاً','error');
    const dt=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    window._tbNotesList.unshift({id:'nt'+Date.now()+Math.random().toString(36).slice(2,6),txt,dt});
    _tbNotesPersist(); _renderTbNotes();
    el.value=''; el.focus();
    toast('💾 حُفظت الملاحظة','success');
};
window.delTbNote=(id)=>{
    if(!confirm('حذف هذه الملاحظة؟'))return;
    window._tbNotesList=(window._tbNotesList||[]).filter(x=>x.id!==id);
    _tbNotesPersist(); _renderTbNotes();
};
function _renderTbNotes(){
    const box=document.getElementById('tbNotesList'); if(!box)return;
    const L=window._tbNotesList||[];
    if(!L.length){ box.innerHTML='<div style="text-align:center;color:var(--t2);font-size:.78rem;padding:.5rem">لا ملاحظات محفوظة</div>'; return; }
    box.innerHTML=L.map(x=>`
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:.5rem;background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:.55rem .7rem">
            <div style="flex:1;min-width:0;font-size:.85rem;line-height:1.6;color:var(--t);white-space:pre-wrap;word-break:break-word">${String(x.txt).replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:.15rem;flex-shrink:0">
                <button onclick="delTbNote('${x.id}')" style="background:transparent;border:none;color:#dc2626;font-size:1.05rem;cursor:pointer;padding:.1rem">🗑</button>
                <span style="font-size:.58rem;color:var(--t3);white-space:nowrap">${x.dt||''}</span>
            </div>
        </div>`).join('');
}
window._renderTbNotes=_renderTbNotes;
let _tbType='buy';
window._setTbType=(t)=>{
    _tbType=t;
    const b=document.getElementById('tbBuyBtn'), s=document.getElementById('tbSellBtn');
    if(!b||!s)return;
    const base='flex:1;padding:.5rem;border-radius:8px;font-weight:800;font-size:.85rem;cursor:pointer;font-family:inherit;border:1.5px solid;';
    b.style.cssText=base+(t==='buy'?'background:#16a34a;color:#fff;border-color:#16a34a':'background:transparent;color:#16a34a;border-color:#16a34a');
    s.style.cssText=base+(t==='sell'?'background:#dc2626;color:#fff;border-color:#dc2626':'background:transparent;color:#dc2626;border-color:#dc2626');
};
function _ensureTarbahModal(){
    if(document.getElementById('tarbahModal'))return;
    const div=document.createElement('div');
    div.id='tarbahModal'; div.className='modal-overlay';
    div.onclick=(e)=>{ if(e.target===div) closeModal('tarbahModal'); };  /* ضغط الخلفية يُغلق */
    div.innerHTML=`
    <div class="modal-box" style="max-width:420px">
        <div class="modal-header">
            <h3 style="font-size:.95rem">📝 ملاحظة</h3>
            <button class="close-btn" onclick="closeModal('tarbahModal')">✕</button>
        </div>
        <div style="padding:.9rem;display:flex;flex-direction:column;gap:.6rem">
            <!-- 📝 ملاحظات نصّية حرّة — تُحفظ وتُحذف، لا تدخل أي حساب -->
            <textarea id="tbNoteText" placeholder="📝 اكتب ملاحظتك هنا..." rows="3" style="width:100%;padding:.6rem;border:1.5px solid var(--border);border-radius:8px;font-family:inherit;font-size:.9rem;box-sizing:border-box;background:var(--card);color:var(--t);resize:vertical"></textarea>
            <button onclick="addTbNote()" style="width:100%;padding:.55rem;border:none;border-radius:10px;background:#16a34a;color:#fff;font-weight:800;font-size:.88rem;font-family:inherit;cursor:pointer">💾 حفظ الملاحظة</button>
            <div id="tbNotesList" style="display:flex;flex-direction:column;gap:.4rem;max-height:30vh;overflow-y:auto"></div>

            <div style="border-top:1px dashed var(--border);margin:.2rem 0"></div>
            <div style="font-size:.7rem;color:var(--t2);text-align:center;font-weight:700">📊 ميزان ترباح <span style="color:var(--t3);font-weight:600">(يدخل في ذهب البيع)</span></div>
            <div style="display:flex;gap:.4rem">
                <button id="tbBuyBtn" onclick="_setTbType('buy')">🟢 شراء</button>
                <button id="tbSellBtn" onclick="_setTbType('sell')">🔴 بيع</button>
            </div>
            <input id="tbName" type="text" placeholder="الاسم" autocomplete="off" style="padding:.6rem;border:1.5px solid var(--border);border-radius:8px;font-family:inherit;font-size:.9rem;box-sizing:border-box;background:var(--card);color:var(--t)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem">
                <input id="tbWeight" type="text" inputmode="decimal" placeholder="الميزان (غ)" style="padding:.6rem;border:1.5px solid var(--border);border-radius:8px;font-family:inherit;font-size:.9rem;box-sizing:border-box;text-align:center;background:var(--card);color:var(--t)">
                <input id="tbPrice" type="text" inputmode="decimal" placeholder="السعر" style="padding:.6rem;border:1.5px solid var(--border);border-radius:8px;font-family:inherit;font-size:.9rem;box-sizing:border-box;text-align:center;background:var(--card);color:var(--t)">
            </div>
            <button onclick="addTarbah()" style="width:100%;padding:.6rem;border:none;border-radius:10px;background:#7c3aed;color:#fff;font-weight:800;font-size:.9rem;font-family:inherit;cursor:pointer">➕ إضافة للميزان</button>
            <div id="tarbahList" style="display:flex;flex-direction:column;gap:.4rem;max-height:32vh;overflow-y:auto"></div>
        </div>
    </div>`;
    document.body.appendChild(div);
}
window.openTarbah=()=>{
    _ensureTarbahModal();
    _setTbType('buy');
    if(typeof _loadTbNotes==='function')_loadTbNotes(); else _renderTbNotes();
    _renderTarbahList();
    document.getElementById('tarbahModal').classList.add('active');
    setTimeout(()=>document.getElementById('tbNoteText')?.focus(),300);
};
window.addTarbah=()=>{
    const g=id=>(document.getElementById(id).value||'').trim();
    const name=g('tbName'),weight=g('tbWeight'),price=g('tbPrice');
    if(!name&&!weight&&!price){ toast('اكتب شيئاً أولاً','error'); return; }
    window._tarbahList.unshift({id:'tb'+Date.now()+Math.random().toString(36).slice(2,6),type:_tbType,name,weight,price});
    _tarbahPersist(); _renderTarbahList();
    ['tbName','tbWeight','tbPrice'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('tbName').focus();
};
window.delTarbah=(id)=>{
    window._tarbahList=(window._tarbahList||[]).filter(x=>x.id!==id);
    _tarbahPersist(); _renderTarbahList();
};
function _renderTarbahList(){
    const box=document.getElementById('tarbahList'); if(!box)return;
    const L=window._tarbahList||[];
    if(!L.length){ box.innerHTML='<div style="text-align:center;color:var(--t2);font-size:.8rem;padding:1rem">لا ملاحظات بعد</div>'; return; }
    const num=v=>{ const n=parseFloat(String(v||'').replace(/\s/g,'').replace(',','.')); return isFinite(n)?n:0; };
    let totW=0, wpSum=0, wSum=0, pSum=0, pCount=0;
    L.forEach(x=>{ const w=num(x.weight), p=num(x.price);
        if(w>0) totW+=w;
        if(w>0&&p>0){ wpSum+=w*p; wSum+=w; }
        if(p>0){ pSum+=p; pCount++; }
    });
    const avg = wSum>0 ? wpSum/wSum : (pCount>0 ? pSum/pCount : 0);
    const summary=`<div style="position:sticky;top:0;z-index:1;display:flex;justify-content:space-around;gap:.5rem;background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:.55rem;margin-bottom:.2rem">
        <div style="text-align:center;color:var(--t)"><div style="color:var(--t2);font-size:.68rem">مجموع الميزان</div><strong style="font-size:.9rem">${fmt(totW,2)} غ</strong></div>
        <div style="text-align:center;color:var(--t)"><div style="color:var(--t2);font-size:.68rem">متوسط السعر</div><strong style="font-size:.9rem">${avg>0?fmt(avg,0):'—'}</strong></div>
    </div>`;
    const items=L.map(x=>{
        const badge=x.type==='sell'
            ?'<span style="color:#dc2626;font-weight:800">بيع</span> · '
            :x.type==='buy'?'<span style="color:#16a34a;font-weight:800">شراء</span> · ':'';
        return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:.55rem .7rem">
            <div style="font-size:.85rem;line-height:1.5;color:var(--t)">
                ${badge}<strong style="color:var(--t)">${x.name||'—'}</strong>${x.weight?` · ⚖️ ${x.weight}`:''}${x.price?` · 💵 ${x.price}`:''}
            </div>
            <button onclick="delTarbah('${x.id}')" style="background:transparent;border:none;color:#dc2626;font-size:1.05rem;cursor:pointer;padding:.2rem">🗑</button>
        </div>`;
    }).join('');
    box.innerHTML=summary+items;
}
window._renderTarbahList=_renderTarbahList;
function _restoreDubaiCalcInputs(){
    try{
        const raw=localStorage.getItem(_dcKey());
        if(!raw)return false;
        const v=JSON.parse(raw);
        if(v.disc    !==undefined) document.getElementById('dcDisc').value    =v.disc;
        if(v.ship    !==undefined) document.getElementById('dcShip').value    =v.ship;
        if(v.dollar  !==undefined) document.getElementById('dcDollar').value  =v.dollar;
        if(v.expenses!==undefined) document.getElementById('dcExpenses').value=v.expenses;
        return !!(v.disc||v.ship||v.dollar||v.expenses);
    }catch(e){return false;}
}
window.openDubaiCalc=()=>{
    /* استعادة القيم المحفوظة */
    const hadSaved=_restoreDubaiCalcInputs();
    /* إذا لم تكن قيمة للدولار محفوظة، نأخذها من الإعدادات */
    const dEl=document.getElementById('dcDollar');
    if(!dEl.value) dEl.value=dollarRate;
    /* ربط الحفظ التلقائي عند كل تغيير (مرة واحدة فقط لكل حقل) */
    ['dcDisc','dcShip','dcDollar','dcExpenses'].forEach(id=>{
        const el=document.getElementById(id);
        if(el&&!el._dcSave){el._dcSave=true;el.addEventListener('input',_saveDubaiCalcInputs);}
    });
    /* احفظ فوراً (تشمل قيمة الدولار المُعبَّأة برمجياً) */
    _saveDubaiCalcInputs();
    document.getElementById('dubaiCalcModal').classList.add('active');
    autoCalcDubai();
};
/* تحديث تلقائي عند تغيّر السعر اللحظي إذا كانت النافذة مفتوحة وبها قيم */
function autoCalcDubai(){
    /* حدّث حقل السعر في نموذج دبي إذا كان مفتوحاً */
    const dubaiMod=document.getElementById('dubaiModal');
    if(dubaiMod&&dubaiMod.classList.contains('active')&&liveSpotPrice>0){
        const prEl=document.getElementById('dubaiPrice');
        if(prEl&&!prEl._userEdited) prEl.value=liveSpotPrice;
    }
    const modal=document.getElementById('dubaiCalcModal');
    if(!modal||!modal.classList.contains('active'))return;
    const disc=document.getElementById('dcDisc').value;
    if(!disc)return; /* لا تحسب بدون قيم */
    calcDubaiSell();
}
window.calcDubaiSell=()=>{
    const spot    =liveSpotPrice;
    const disc    =parseFloat(document.getElementById('dcDisc').value)||0;
    const ship    =parseFloat(document.getElementById('dcShip').value)||0;
    const dollar  =parseFloat(document.getElementById('dcDollar').value)||dollarRate;
    const expenses=parseFloat(document.getElementById('dcExpenses').value)||0;
    const res=document.getElementById('dcResult');
    if(!spot){
        res.textContent='⚠️ سعر الشاشة اللحظي غير متاح بعد';
        res.style.color='var(--rd)';
        return;
    }
    /* المعادلة: ((سعر الشاشة - الخصم) × 32.15 - الشحن) ÷ 100 × الدولار × 0.73 - المصاريف */
    const result=((spot-disc)*32.15 - ship)/100*dollar*0.73 - expenses;
    /* تقريب النتيجة للألف الأعلى وحذف الكسر */
    const rounded=Math.ceil(result/1000)*1000;
    const fmt=v=>v.toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:0});
    res.innerHTML=`<span style="font-size:.72rem;color:var(--t2)">سعر الشاشة: ${spot.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} $/أوقية</span><br>
        <span style="font-size:1.4rem;color:var(--gr);font-weight:900">${fmt(rounded)}</span>`;
    /* تحديث الشارة في الهيدر */
    const _dsr=document.getElementById('dubaiSellResult'); if(_dsr)_dsr.textContent=fmt(rounded);
};

/* يحسب سعر بيع دبي تلقائياً من القيم المحفوظة + السعر اللحظي، دون فتح الحاسبة */
window._refreshDubaiSell=()=>{
    const el=document.getElementById('dubaiSellResult');
    if(!el||!liveSpotPrice)return;
    let disc=0,ship=0,dollar=dollarRate,expenses=0;
    try{
        const raw=localStorage.getItem(_dcKey());
        if(raw){const v=JSON.parse(raw);
            disc=parseFloat(v.disc)||0; ship=parseFloat(v.ship)||0;
            dollar=parseFloat(v.dollar)||dollarRate; expenses=parseFloat(v.expenses)||0;}
    }catch(e){}
    const result=((liveSpotPrice-disc)*32.15 - ship)/100*dollar*0.73 - expenses;
    const rounded=Math.ceil(result/1000)*1000;
    el.textContent=rounded.toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:0});
};

window.saveDubai=()=>{
    const o=document.getElementById('dubaiOffice').value.trim();
    const w=parseFloat(document.getElementById('dubaiWeight').value);
    const sp=parseFloat(document.getElementById('dubaiPrice').value);
    const disc=parseFloat(document.getElementById('dubaiDisc').value)||0;
    if(!o||isNaN(w)||w<=0||isNaN(sp)||sp<=0)return toast('تأكد من البيانات','error');
    const usd=Math.max(0,(sp-disc)*w/31.1035);
    const _cur24=getCustBal(o,'ذهب 24');
    const fromDebt=Math.min(w,Math.max(0,_cur24));
    const fromInv=w-fromDebt;
    let barsRemove=[],barUpdates=[];
    if(fromInv>0.001){
        if(B['ذهب 24']<fromInv-0.001)return toast('⚠️ مخزون 24 أو دين المكتب غير كافٍ','error');
        const r=_pickBarsToRemove('24',fromInv);
        barsRemove=r.barsRemove;barUpdates=r.barUpdates;
    }
    const did='DUB-'+uid();
    const dt=new Date().toLocaleDateString('fr-FR');
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    /* سعر الصرف = آخر «بيع دولار» (لا الشراء) — dollInvoices الأحدث أولاً */
    const _sellRate=(dollInvoices.find(x=>x&&x.isBuy===false&&Number(x.r)>0)||{}).r||dollarRate;
    const _dub={id:did,c:o,w,sp,disc,usd,dt,rate:_sellRate};
    emitEvent('DUBAI',
        {o,w,sp,disc,usd,rate:_sellRate,fromDebt,fromInv,barsRemove,barUpdates},
        {dubaiInvoice:_dub,op:{c:o,t:'بيع دبي',m:'دولار',a:usd,_ts:Date.now(),dt:nowStr,sentW:w,sp,disc,did,rate:_sellRate}}
    );
    window._editRestore=null;
    closeModal('dubaiModal');
    toast('🏙️ تم ترحيل عملية دبي');
    /* تنزيل تلقائي مُلغى — اعرض من الأرشيف 👁 */
};
['dubaiWeight','dubaiPrice','dubaiDisc'].forEach(id=>{
    document.getElementById(id).addEventListener('input',()=>{
        /* إذا عدّل المستخدم السعر يدوياً — لا نعيد الكتابة فوقه */
        if(id==='dubaiPrice') document.getElementById('dubaiPrice')._userEdited=true;
        const w=parseFloat(document.getElementById('dubaiWeight').value)||0;
        const sp=parseFloat(document.getElementById('dubaiPrice').value)||0;
        const disc=parseFloat(document.getElementById('dubaiDisc').value)||0;
        document.getElementById('dubaiTotal').textContent='💰 '+fmt(Math.max(0,(sp-disc)*w/31.1035),2)+' USD';
    });
});

/* ═══ تفاصيل العملية (helper مشترك بين السجل والفاتورة) ═══ */
function opDetailLines(o,custView){
    const f=(n,d=2)=>_locTrunc(n,d);
    const lines=[];
    const t=(typeof _normOpType==='function')?_normOpType(o):(o.t||'');   /* يطبّع العمليات القديمة «قبض/دفع دينار» ذات الفاتورة الذهبية */
    if(t==='شراء سلعة'||t==='بيع سلعة'){
        const isBuy=t==='شراء سلعة';
        const inv=(typeof dollInvoices!=='undefined'?dollInvoices:[]).find(x=>x.id===o.did);
        if(!inv){
            /* لا فاتورة مفصّلة — سطر واحد موجز فقط إن كان فيه قيمة */
            if(Math.abs(o.a||0)>0.001)lines.push(`⚖️ صافي المكافئ (705): ${f(o.a||0,2)} غ${o.fee?` · 💰 الأجرة: ${f(o.fee,0)} دج`:''}`);
        }else{
            /* 🎯 اعرض فقط الأقسام التي فيها قيمة فعلية — لا سطور صفرية.
               ملاحظة: نقرأ المكوّنات (دينار/لاكاص/كاصي حي...) دائماً ما دامت الفاتورة موجودة،
               حتى لو كان حقل items مفقوداً أو ليس مصفوفة (فواتير كاصي حي / دينار صرف القديمة) */
            const realItems=(Array.isArray(inv.items)?inv.items:[]).filter(it=>(it.w||0)>0.001);
            realItems.forEach(it=>{
                const fv=it.fv!=null?it.fv:((it.w||0)*(it.p||0));
                lines.push(`${it.n==='روتور'?'♻️':'🛍️'} ${it.n} — ${f(it.w,2)}غ عيار ${f(it.k,0)}${it.p?` × ${f(it.p,0)} دج/غ = ${f(fv,0)} دج`:''}`);
            });
            if(inv.rot&&(inv.rot.w||0)>0.001)lines.push(`♻️ روتور (مرتجع): ${f(inv.rot.w,2)}غ عيار ${f(inv.rot.k,0)}${inv.rot.p?` × ${f(inv.rot.p,0)} دج/غ = ${f(inv.rot.fv||0,0)} دج`:''}`);
            if(inv.kass&&inv.kass.eq>0.001)lines.push(`⚱️ ${isBuy?'دفعت':'أخذت'} لاكاص: ${inv.kass.items.map(it=>f(it.w,2)+'غ/'+f(it.k,0)).join(' + ')} = ${f(inv.kass.eq,2)} غ (705)`);
            if(inv.cash>0.001)lines.push(`💵 ${isBuy?'دفعت':'أخذت'} دينار: ${f(inv.cash,0)} دج (${isBuy?'خرج من':'دخل إلى'} السيولة)`);
            if(inv.cashiCash&&(inv.cashiCash.amt||0)>0.001)lines.push(`💵 كاصي بالصوارد: ${f(inv.cashiCash.amt,0)} دج ÷ ${f(inv.cashiCash.rate,0)} = ${f(inv.cashiCash.eq,2)} غ (705)`);
            if(inv.cashiFee&&inv.cashiFee.items&&(inv.cashiFee.din||0)>0.001)lines.push(`⚱️ أجرة بالكاصي: ${inv.cashiFee.items.map(it=>f(it.w,2)+'غ/'+f(it.k,0)+'×'+f(it.p,0)).join(' + ')} = ${f(inv.cashiFee.din,0)} دج`);
            /* 🔥 كاصي حي: وزن خام مؤقّت (705) · يُصحَّح عند التذويب */
            if(inv.liveKassi&&(inv.liveKassi.w||0)>0.001){
                const _lkRec=(window._liveKassi||[]).find(x=>x.id===inv.liveKassi.id);
                if(_lkRec&&_lkRec.melted){
                    lines.push(`🔥 كاصي حي: ${f(inv.liveKassi.w,2)}غ خام → ذُوّب ${f(_lkRec.meltW||0,2)}غ عيار ${f(_lkRec.meltK||0,0)} = ${f(_lkRec.real705||0,2)}غ (705) · فرق العيار ${(_lkRec.diff||0)>0?'+':''}${f(_lkRec.diff||0,2)}غ`);
                }else{
                    lines.push(`🔥 كاصي حي: ${f(inv.liveKassi.w,2)}غ خام (سُجّل مؤقتاً 705) — ⏳ بانتظار التذويب`);
                }
            }
            /* سطر المكافئ الإجمالي: فقط إن كان فيه ذهب فعلي (لا في عملية دينار صرفة) */
            const _nEq=(inv.a||0)-(inv.rot?inv.rot.eq||0:0)-(inv.kass?inv.kass.eq||0:0);
            const _nFee=(inv.fee||0)-(inv.rot?inv.rot.fv||0:0);
            if(Math.abs(_nEq)>0.001){
                lines.push(`⚖️ صافي المكافئ (705): ${f(_nEq,2)} غ${_nFee?` · 💰 الأجرة: ${f(_nFee,0)} دج`:''}`);
            }
            /* إن لم يُنتَج أي سطر (فاتورة بلا مكوّنات معروفة) اعرض ملخّصاً من قيمة العملية */
            if(!lines.length&&Math.abs(o.a||0)>0.001)lines.push(`⚖️ صافي المكافئ (705): ${f(o.a||0,2)} غ`);
        }
    } else if(t==='تذويب كاصي حي'){
        if(o.note)lines.push('🔥 '+o.note);
    } else if(t==='قبض دينار'||t==='دفع دينار'){
        const inv=(typeof dollInvoices!=='undefined'?dollInvoices:[]).find(x=>x.id===o.did);
        const amt=inv?((inv.cash||0)+((inv.cashiCash&&inv.cashiCash.amt)||0)):(o.a||0);
        lines.push(`💵 ${t==='قبض دينار'?'قبضت منه':'دفعت له'}: ${f(amt,0)} دج`);
    } else if((t==='شراء'||t==='بيع')&&o.iid){
        const inv=(typeof invoices!=='undefined'?invoices:[]).find(i=>i.id===o.iid);
        if(inv&&inv.items){
            inv.items.forEach(b=>{
                lines.push(`• عيار ${b.k||'?'} — ${f(b.w,2)}غ × ${f(b.ppg||b.p||0,0)} دج/غ = ${f(b.total||b.tot||0,0)} دج`);
            });
            lines.push(`📋 ${inv.ps==='full'?'💵 نقداً':'🔖 دين'} | الإجمالي: ${f(inv.tp,0)} دج`);
            if(inv.akhd) lines.push(`✅ المقبوض: ${f(inv.akhd,0)} دج`);
        }
    } else if(t==='شحن'){
        if(o.sp) lines.push(`💲 السعر: ${o.sp} $/100غ`);
        if(o.rc) lines.push(`📦 المستلم: ${f(o.rc,2)} غ`);
    } else if(t==='رافيناج'){
        if(o.sentW) lines.push(`⚖️ المرسل: ${f(o.sentW,2)} غ 730`);
        if(o.rec24!=null) lines.push(`✨ المستلم: ${f(o.rec24,2)} غ 24 خالص`);
        if(o.fee) lines.push(`💸 الأجرة: ${f(o.fee,0)} دج`);
    }
    if(o.paper) lines.push('📒 قيد دفتري (بدون مخزون)');
    if(o.bars730&&o.bars730.length){
        o.bars730.forEach((b,i)=>lines.push(`🔸 سبيكة ${i+1}: ${f(b.w,2)} غ · عيار ${b.k}`));
    }
    if(o.realW&&o.realK) lines.push(`⚖️ الحقيقي: ${f(o.realW,2)} غ عيار ${o.realK}`);
    if(o.xferTo){
        const _xa=(amt,ty)=>ty==='دينار'?`${f(amt,0)} دج`:ty==='دولار'?`${f(amt,2)} غ سلعة`:`${f(amt,3)} غ ${ty}`;
        lines.push(`🔁 تحويل إلى: ${o.xferTo}`);
        lines.push(`📦 المبلغ: ${_xa(o.a,o.m)}`+((o.xferDstType&&o.xferDstType!==o.m)?` ← ${_xa(o.xferWDst||0,o.xferDstType)}`:''));
    }
    if(o.xferFrom){
        const _xa=(amt,ty)=>ty==='دينار'?`${f(amt,0)} دج`:ty==='دولار'?`${f(amt,2)} غ سلعة`:`${f(amt,3)} غ ${ty}`;
        lines.push(`🔁 تحويل وارد من: ${o.xferFrom}`);
        lines.push(`📥 المبلغ: ${_xa(o.a,o.m)}`);
    }
    if(o.crossKarat)      lines.push(`🔄 تسوية 730 بـ24 — دُفع: ${f(o.paid24||0,3)} غ ذهب 24`);
    if(o.fromInv)         lines.push(`📦 تسوية فيزيائية من مخزون الـ24`);
    if(o.receivePhysical) lines.push(`📥 استلام فيزيائي — ${f(o.actualW||0,3)} غ عيار ${o.actualK||730}`);
    if(o.partial)         lines.push(`⚡ تصفية جزئية — الباقي في الديون`);
    if(o.note && o.t!=='تذويب كاصي حي') lines.push(`📝 ${o.note}`);
    return lines;
}

/* ═══════════ LOG ═══════════ */
window.showShipLog=()=>{
    const ships=(ops||[]).filter(o=>o.t==='شحن').slice().sort((a,b)=>(b._ts||0)-(a._ts||0));
    const totW=ships.reduce((s,o)=>s+(Number(o.a)||0),0);
    const totRc=ships.reduce((s,o)=>s+(Number(o.rc)||0),0);
    const totCost=ships.reduce((s,o)=>s+((Number(o.rc)||0)*(Number(o.sp)||0)),0);
    let m=document.getElementById('shipLogModal');
    if(!m){m=document.createElement('div');m.id='shipLogModal';m.className='modal-overlay';document.body.appendChild(m);}
    const rows=ships.length?ships.map(o=>{
        const w=Number(o.a)||0, rc=Number(o.rc)||0, p=Number(o.sp)||0, cost=rc*p;
        return `
        <div style="padding:.55rem .2rem;border-bottom:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div style="font-weight:800;font-size:.84rem">🏢 ${(o.c||'—')}</div>
                <div style="font-size:.68rem;color:var(--t3)">${o.dt||''}</div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--t2);margin-top:.25rem">
                <span>مشحون: <strong>${fmt(w,2)} غ</strong></span>
                <span>استلم (خالص): <strong style="color:#16a34a">${fmt(rc,2)} غ</strong></span>
            </div>
            ${p?`<div style="display:flex;justify-content:space-between;font-size:.7rem;color:var(--t3);margin-top:.2rem">
                <span>السعر: ${fmt(p,2)}</span>
                <span>التكلفة: ${fmt(cost,2)} $</span>
            </div>`:''}
        </div>`;
    }).join(''):'<div style="text-align:center;padding:2rem;color:var(--t3)">لا توجد عمليات شحن</div>';
    m.innerHTML=`<div class="modal-box" style="max-width:460px">
        <div class="modal-header"><h3 style="font-size:.95rem">🚢 سجل الشحن</h3><button class="close-btn" onclick="closeModal('shipLogModal')">✕</button></div>
        <div style="padding:.9rem">
          <div class="infobox" style="margin-bottom:.6rem;font-size:.74rem">عدد الشحنات: <strong>${ships.length}</strong> · مشحون: <strong>${fmt(totW,2)} غ</strong> · استلم: <strong style="color:#16a34a">${fmt(totRc,2)} غ</strong>${totCost?` · تكلفة: <strong>${fmt(totCost,2)} $</strong>`:''}</div>
          <div style="max-height:55vh;overflow-y:auto">${rows}</div>
        </div></div>`;
    m.classList.add('active');
};

/* ═══════════ LOG (الرئيسي) ═══════════ */
/* 📅 فلتر اليوم في السجل */
window._logToday=()=>{
    const d=new Date();
    const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const el=document.getElementById('logDayFilter'); if(el)el.value=iso;
    renderLog();
};
window._logClearDay=()=>{
    const el=document.getElementById('logDayFilter'); if(el)el.value='';
    renderLog();
};
/* 📅 فلترة السجل باليوم */
window._logToday=()=>{
    const d=new Date();
    const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const el=document.getElementById('logDayFilter'); if(el)el.value=iso;
    renderLog();
};
window._logClearDay=()=>{
    const el=document.getElementById('logDayFilter'); if(el)el.value='';
    renderLog();
};
function renderLog(){
    const s=(document.getElementById('logSearch')?.value||'').toLowerCase();
    const f=document.getElementById('logFilter')?.value||'all';
    const day=document.getElementById('logDayFilter')?.value||'';
    let fl=ops;
    /* 👤 سجل الأدمين لا يخلط عمليات الموظفين (لها لاقوبال) — إلا للموظف نفسه يرى عملياته */
    if(window._userRole==='employee'){ fl=fl.filter(o=>o.empOwner===_currentUser); }
    else{ fl=fl.filter(o=>!o.empOwner); }
    if(s)fl=fl.filter(o=>(o.c||'').toLowerCase().includes(s));
    if(f!=='all')fl=fl.filter(o=>o.t===f);
    /* 📅 فلترة باليوم: قارن تاريخ العملية باليوم المختار */
    if(day){
        const dStart=new Date(day+'T00:00:00').getTime();
        const dEnd=dStart+86400000;
        fl=fl.filter(o=>{ const ts=o._ts||0; return ts>=dStart&&ts<dEnd; });
    }
    const list=document.getElementById('logList');
    if(!fl.length){list.innerHTML='<div style="text-align:center;padding:2.5rem;color:var(--t3)"><i class="fas fa-inbox" style="font-size:2rem;display:block;margin-bottom:.5rem"></i>لا توجد عمليات'+(day?' في هذا اليوم':'')+'</div>';return}
    const outTypes=new Set(['أعطيت','بيع','بيع دولار','شحن','مصاريف','سلف','دولار صادر','دفع دينار','دفع ذهب 24']);
    const colors={'سلف':'#f97316','رافيناج':'#ea580c','مصاريف':'#dc2626','شحن':'#8b5cf6','بيع دبي':'#14b8a6'};
    list.innerHTML=fl.map(o=>{
        const out=outTypes.has(o.t);
        const bg=colors[o.t]||(out?'var(--rd)':'var(--gr)');
        const _da=window._opDispAmt?_opDispAmt(o):{a:o.a||0,unit:(o.m==='دينار'?'DZD':'g')};
        const unit=_da.unit;
        const dlines=opDetailLines(o);
        const detailHtml=dlines.length
            ?dlines.map(l=>`<br><span style="color:var(--t2);font-size:.6rem;line-height:1.6">${l}</span>`).join('')
            :'';
        /* 👤 من قام بالعملية (يظهر فقط إن كان معروفاً) */
        /* 👤 اسم من قام بالعملية — يظهر دائماً بخط صغير */
        const _byName=o.by||o.empOwner||window._dataSpace||window._currentUser||'';
        const byHtml=_byName?`<br><span style="color:var(--t3);font-size:.56rem;font-style:italic">👤 ${_byName}</span>`:'';
        return`<div class="log-item" style="align-items:flex-start">
            <div class="log-avatar" style="background:${bg};margin-top:.15rem">${(o.c||'?').substring(0,2)}</div>
            <span style="flex:1;min-width:0">
                <strong style="font-size:.68rem">${o.c||''}</strong>
                <br><small style="color:var(--t2)">${o.dt||''} · <span style="color:${bg};font-weight:700">${_realOpName(o)}</span></small>${detailHtml}${byHtml}
            </span>
            <span style="color:${out?'var(--rd)':'var(--gr)'};font-weight:900;font-size:.7rem;white-space:nowrap;margin-top:.1rem">
                ${out?'−':'+'}${fmt(_da.a||0,2)} ${unit}
            </span>
            <button class="btndel" onclick="delOp('${o.id}')" style="margin-top:.1rem"><i class="fas fa-trash-alt"></i></button>
        </div>`;
    }).join('');
    /* علامة مائية باسم المستخدم خلف السجل */
    const _wmEl=document.getElementById('logWm');
    if(_wmEl){
        const u=((typeof _currentUser!=='undefined'&&_currentUser)?_currentUser:(localStorage.getItem('gp12_user')||sessionStorage.getItem('gp12_user')||'')).toString();
        const row=u?(u+' • ').repeat(4):'';
        const ln=`<div style="transform:rotate(-26deg);white-space:nowrap;font-size:40px;font-weight:900;color:#d4af37;opacity:.06;letter-spacing:2px;margin:26px 0">${row}</div>`;
        _wmEl.innerHTML=u?ln+ln+ln+ln:'';
    }
}
/* ═══ إرسال سجل زبون ═══ */
window.openSendLog=()=>{
    document.getElementById('sendLogCustomer').value='';
    document.getElementById('sendLogPreview').textContent='';
    document.getElementById('sendLogPeriod').value='all';
    document.getElementById('sendLogModal').classList.add('active');
    setTimeout(()=>document.getElementById('sendLogCustomer').focus(),350);
};
window.previewSendLog=()=>{
    const c=document.getElementById('sendLogCustomer').value.trim();
    const days=document.getElementById('sendLogPeriod').value;
    if(!c){document.getElementById('sendLogPreview').textContent='';return;}
    const cutoff=days==='all'?0:Date.now()-days*86400000;
    const custOps=ops.filter(o=>{
        if((o.c||'').toLowerCase()!==c.toLowerCase())return false;
        if(o.t==='شحن')return false; /* الشحن له سجلّ مستقلّ */
        if(cutoff>0){
            /* نحاول تحليل التاريخ من dt */
            return true; /* نُظهر الكل ونفلتر بالعرض */
        }
        return true;
    });
    document.getElementById('sendLogPreview').textContent=
        custOps.length?`✅ ${custOps.length} معاملة للزبون "${c}"`:`⚠️ لا توجد معاملات للزبون "${c}"`;
};
window.sendCustomerLog=()=>{
    const c=document.getElementById('sendLogCustomer').value.trim();
    if(!c)return toast('اختر زبوناً أولاً','error');
    const custOps=ops.filter(o=>(o.c||'').toLowerCase()===c.toLowerCase()&&o.t!=='شحن');
    if(!custOps.length)return toast('لا توجد معاملات لهذا الزبون','error');

    const outTypes=new Set(['أعطيت','بيع','بيع دولار','شحن','مصاريف','سلف','دولار صادر','دفع دينار','دفع ذهب 24']);
    const typeColors={'أعطيت':'#ef4444','استلمت':'#22c55e','شراء':'#3b82f6','بيع':'#ef4444',
        'سلف':'#f97316','رافيناج':'#ea580c','مصاريف':'#dc2626','شحن':'#8b5cf6','تحويل لزبون':'#7c3aed'};
    const user=document.getElementById('currentUserDisplay').textContent||'';
    const now=new Date().toLocaleDateString('ar-DZ',{year:'numeric',month:'long',day:'numeric'});

    const rows=custOps.map((o,i)=>{
        const out=outTypes.has(o.t);
        const unit=o.m==='دينار'?'DZD':'g';
        const clr=typeColors[o.t]||(out?'#ef4444':'#22c55e');
        const dlines=opDetailLines(o);
        const detailCell=dlines.length
            ?`<td style="font-size:.72rem;color:#555;line-height:1.8">${dlines.map(l=>`<span style="display:block">${l}</span>`).join('')}</td>`
            :'<td style="color:#ccc">—</td>';
        return`<tr style="background:${i%2?'#f9f7f0':'#fff'}">
            <td style="color:#999;font-size:.75rem">${custOps.length-i}</td>
            <td style="font-size:.78rem">${o.dt||''}</td>
            <td><span style="background:${clr};color:#fff;padding:.1rem .45rem;border-radius:4px;font-size:.72rem;white-space:nowrap">${_realOpName(o)}</span></td>
            <td style="font-size:.78rem">${_tDisp(o.m||'')}</td>
            <td style="font-weight:700;color:${clr};white-space:nowrap">${out?'−':'+'}${_locTrunc(o.a||0,2)} ${unit}</td>
            ${detailCell}
        </tr>`;
    }).join('');

    /* الرصيد الصافي الحقيقي من جدول الديون */
    const _metals=['دينار','دولار','ذهب 730','ذهب 24'];
    const _units={دينار:'DZD',دولار:'غ','ذهب 730':'g','ذهب 24':'g'};
    const _custDebts=_metals.map(m=>({m,v:getCustBal(c,m)})).filter(x=>Math.abs(x.v)>0.001);
    const netBalHtml=_custDebts.length?`
<h2 style="border-color:#b8860b;color:#b8860b">💰 الرصيد الصافي الحالي</h2>
<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1.2rem">
${_custDebts.map(({m,v})=>{
    const owed=v>0;
    const unit=_units[m];
    const lbl=owed?'يَدين لنا':'نَدين له';
    const clr=owed?'#16a34a':'#dc2626';
    const bg=owed?'#f0fdf4':'#fef2f2';
    const border=owed?'#86efac':'#fca5a5';
    return`<div style="flex:1;min-width:140px;background:${bg};border:2px solid ${border};border-radius:8px;padding:.6rem .8rem;text-align:center">
        <div style="font-size:.72rem;color:#666;margin-bottom:.2rem">${_tDisp(m)}</div>
        <div style="font-size:1.25rem;font-weight:900;color:${clr}">${_locTrunc(Math.abs(v),2)} ${unit}</div>
        <div style="font-size:.7rem;font-weight:700;color:${clr};margin-top:.15rem">${lbl}</div>
    </div>`;
}).join('')}
</div>`
:`<div style="background:#f9f7f0;border:1px dashed #c8b87a;border-radius:6px;padding:.7rem;text-align:center;color:#888;font-size:.82rem;margin-bottom:1rem">✅ لا توجد أرصدة مستحقة — الحساب صافٍ</div>`;

    const html=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<title>سجل معاملات — ${c}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;background:#fff;color:#111;padding:1.2cm;font-size:13px}
h1{color:#b8860b;font-size:1.5rem;text-align:center;margin-bottom:.2rem}
.sub{text-align:center;color:#777;font-size:.78rem;margin-bottom:1rem}
h2{font-size:.95rem;color:#555;margin:1rem 0 .35rem;border-bottom:2px solid #e5e0d0;padding-bottom:.25rem}
table{width:100%;border-collapse:collapse;margin-bottom:1rem;font-size:.8rem}
th{background:#b8860b;color:#fff;padding:.4rem .5rem;text-align:right}
td{padding:.35rem .5rem;border-bottom:1px solid #f0ece0;vertical-align:top}
.detail-line{display:block;color:#555;font-size:.72rem;line-height:1.8}
.footer{text-align:center;color:#aaa;font-size:.7rem;margin-top:1.5rem;border-top:1px solid #eee;padding-top:.5rem}
@media print{body{padding:.8cm}th{-webkit-print-color-adjust:exact;print-color-adjust:exact}div{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<h1>🥇 GoldPro</h1>
<div class="sub">سجل معاملات الزبون: <strong>${c}</strong> | طُبع بتاريخ ${now} | المستخدم: ${user}</div>

<h2>📋 تفاصيل المعاملات (${custOps.length})</h2>
<table><thead><tr><th>#</th><th>التاريخ</th><th>النوع</th><th>العملة</th><th>المبلغ</th><th>التفاصيل</th></tr></thead>
<tbody>${rows}</tbody></table>

${netBalHtml}

<div class="footer">GoldPro — وثيقة خاصة بالزبون ${c} | ${now}</div>
<script>window.onload=()=>window.print()<\/script>
</body></html>`;

    const w2=window.open('','_blank','width=900,height=750');
    if(w2){w2.document.write(html);w2.document.close();closeModal('sendLogModal');}
    else toast('فعّل النوافذ المنبثقة لطباعة السجل','error');
};

/* ═══ 👁 عرض سجل الزبون داخل التطبيق (بلا نوافذ منبثقة ولا طباعة) ═══ */
/* 📋 عرض سجل زبون مباشرة (من بطاقة الزبون) — منظور الأدمين، بلا نافذة إرسال */
window.viewCustomerLogDirect=(c)=>{
    if(!c)return;
    window._logViewCust=c;
    const custOps=ops.filter(o=>(o.c||'').toLowerCase()===c.toLowerCase()&&o.t!=='شحن');
    if(!custOps.length)return toast('لا توجد معاملات لهذا الزبون','info');
    let html='';
    try{ html=buildCustomerLogHtml(c,custOps,false); }catch(e){ return toast('تعذّر بناء السجل','error'); }
    const ov=document.getElementById('logViewOverlay');
    const fr=document.getElementById('logViewFrame');
    if(!ov||!fr)return toast('العارض غير متاح','error');
    document.getElementById('logViewTitle').textContent='📋 سجل '+c;
    fr.srcdoc=html;
    ov.style.display='flex';
};
window.viewCustomerLog=()=>{
    const c=document.getElementById('sendLogCustomer').value.trim();
    if(!c)return toast('اختر زبوناً أولاً','error');
    window._logViewCust=c;
    let custOps=ops.filter(o=>(o.c||'').toLowerCase()===c.toLowerCase()&&o.t!=='شحن');
    /* احترام فلتر الفترة */
    const days=document.getElementById('sendLogPeriod')?.value||'all';
    if(days!=='all'){
        const cut=Date.now()-parseInt(days,10)*86400000;
        custOps=custOps.filter(o=>(o._ts||0)>=cut);
    }
    if(!custOps.length)return toast('لا توجد معاملات لهذا الزبون','error');
    let html='';
    try{ html=buildCustomerLogHtml(c,custOps,false); }catch(e){ return toast('تعذّر بناء السجل','error'); } /* false = منظور الأدمين */
    const ov=document.getElementById('logViewOverlay');
    const fr=document.getElementById('logViewFrame');
    if(!ov||!fr)return toast('العارض غير متاح','error');
    document.getElementById('logViewTitle').textContent='📋 سجل '+c;
    fr.srcdoc=html;
    ov.style.display='flex';
    closeModal('sendLogModal');
};
window.closeLogView=()=>{
    const ov=document.getElementById('logViewOverlay');
    if(ov)ov.style.display='none';
    const fr=document.getElementById('logViewFrame');
    if(fr)fr.srcdoc='';
};
/* 📲 إرسال السجل المعروض مباشرةً عبر واتساب (منظور الزبون) */
window.sendLogViewWA=async()=>{
    const c=window._logViewCust||'';
    if(!c)return toast('لا يوجد زبون','error');
    const custOps=ops.filter(o=>(o.c||'').toLowerCase()===c.toLowerCase()&&o.t!=='شحن');
    if(!custOps.length)return toast('لا توجد معاملات لهذا الزبون','error');
    if(typeof html2pdf==='undefined')return toast('مكتبة PDF غير محمّلة — أعد فتح التطبيق','error');
    toast('⏳ جاري تحضير السجل للواتساب...','info');
    const fname=`سجل_${c.replace(/\s+/g,'_')}.pdf`;
    html2pdf().set(_logPdfOpts(c)).from(buildCustomerLogHtml(c,custOps,true)).outputPdf('blob') /* true = منظور الزبون */
        .then(blob=>_showShareCard(blob,fname,`سجل معاملات ${c}`))
        .catch(e=>toast('❌ خطأ في توليد PDF: '+(e&&e.message||e),'error'));
};
window.printLogView=()=>{
    const fr=document.getElementById('logViewFrame');
    try{ fr.contentWindow.focus(); fr.contentWindow.print(); }catch(e){ toast('تعذّرت الطباعة','error'); }
};

/* ═══ واتساب — PDF عبر Web Share API (جوال) أو نافذة طباعة (كمبيوتر) ═══ */
/* ══ بناء HTML سجل الزبون — يُستخدَم مع html2pdf مثل الفاتورة تماماً ══ */
/* 🔢 يمنع انقسام الأرقام (مع وحدتها) على سطرين في السجل — يمسّ النص فقط لا وسوم HTML */
/* 🧾 فاتورة العملية: [النوع, المعرّف] أو null */
function _opDocRef(o){
    if(!o)return null;
    const has=(arr,id)=>Array.isArray(arr)&&arr.some(v=>v&&v.id===id);
    if(o._doc&&o._doc[1])return o._doc;
    if(o.did){ if(typeof dollInvoices!=='undefined'&&has(dollInvoices,o.did))return ['doll',o.did];
               if(typeof dubaiInvoices!=='undefined'&&has(dubaiInvoices,o.did))return ['dubai',o.did]; }
    if(o.iid&&typeof invoices!=='undefined'&&has(invoices,o.iid))return ['inv',o.iid];
    if(o.rid&&typeof rafInvoices!=='undefined'&&has(rafInvoices,o.rid))return ['raf',o.rid];
    return null;
}
function _nwNums(l){
    /* الرقم يُعزل باتجاه LTR حتى لا تنقلب مجموعات الآلاف (140 000 000 ← 000 000 140) داخل نص عربي */
    const re=/([−+\-]?\d(?:[\d.,]|[ \u00a0\u202f](?=\d))*)(\s?(?:غ|دج|g|DZD)(?![\u0621-\u064a]))?/g;
    return String(l).replace(/(<[^>]*>)|([^<]+)/g,(m,tag,txt)=>tag?tag:txt.replace(re,(x,num,u)=>
        `<span style="white-space:nowrap"><bdi dir="ltr" style="unicode-bidi:isolate">${num}</bdi>${u||''}</span>`));
}
function buildCustomerLogHtml(c,custOps,custView){
    /* custView=true → السجل بمنظور الزبون (معكوس) · false/غياب → منظور المحل (الأدمين) */
    const f=(n,d=2)=>_locTrunc(n,d);
    const now=new Date().toLocaleDateString('ar-DZ',{year:'numeric',month:'long',day:'numeric'});
    const user=document.getElementById('currentUserDisplay')?.textContent||'';
    const outTypes=new Set(['أعطيت','بيع','بيع دولار','شحن','مصاريف','سلف','دولار صادر','دفع دينار','دفع ذهب 24']);
    const tColor={'أعطيت':'#dc2626','استلمت':'#16a34a','شراء':'#2563eb','بيع':'#dc2626',
        'سلف':'#ea580c','رافيناج':'#92400e','مصاريف':'#dc2626','شحن':'#7c3aed','بيع دبي':'#0d9488',
        'بيع دولار':'#dc2626','شراء دولار':'#2563eb','تحويل لزبون':'#7c3aed','تحويل وارد':'#16a34a','دولار وارد':'#16a34a','دولار صادر':'#dc2626'};

    /* 🔄 عكس أسماء العمليات من منظور الزبون */
    const _flipName=(t)=>({
        'شراء سلعة':'بعت سلعة للمحل','بيع سلعة':'اشتريت سلعة من المحل',
        'قبض دينار':'دفعت للمحل','دفع دينار':'قبضت من المحل',
        'قبضت دينار':'دفعت للمحل','دفعت دينار':'قبضت من المحل','أخذت دينار':'دفعت للمحل',
        'شراء':'بعت للمحل','بيع':'اشتريت من المحل',
        'أعطيت':'استلمت من المحل','استلمت':'سلّمت للمحل',
        'تسليم':'استلمت من المحل','استلام':'سلّمت للمحل',
        'دولار صادر':'سلعة استلمتها','دولار وارد':'سلعة سلّمتها',
        'بيع دولار':'اشتريت سلعة من المحل','شراء دولار':'بعت سلعة للمحل',
        'سلف':'سلفة','رافيناج':'رافيناج','تصفية':'تصفية','مصاريف':'مصاريف','شحن':'شحن'
    }[t]||_tName(t)||t||'');
    const _nameOf=(o)=>{const t=typeof o==='object'?_realOpName(o):o;return custView?_flipName(t):(t||'—');};

    /* أرصدة الزبون */
    const _modes=['دينار','دولار','ذهب 730','ذهب 24'];
    const _units={دينار:'DZD',دولار:'غ','ذهب 730':'g','ذهب 24':'g'};
    const balances=_modes.map(m=>({m,v:getCustBal(c,m)})).filter(x=>Math.abs(x.v)>0.001);

    const balHtml=balances.length
        ?balances.map(({m,v0})=>{
            const v=custView?-getCustBal(c,m):getCustBal(c,m); /* الزبون يرى العكس */
            const owed=v>0;
            let bg,border,col,lbl;
            if(custView){
                /* منظور الزبون */
                bg=owed?'#fef2f2':'#f0fdf4';
                border=owed?'#fca5a5':'#86efac';
                col=owed?'#b91c1c':'#15803d';
                lbl=owed?'لك عند المحل':'عليك للمحل';
            }else{
                /* منظور المحل — مطابق لدفتر الديون: موجب = نسالو (أخضر) · سالب = يسالي (أحمر) */
                bg=owed?'#f0fdf4':'#fef2f2';
                border=owed?'#86efac':'#fca5a5';
                col=owed?'#15803d':'#b91c1c';
                lbl=owed?'نسالو':'يسالي';
            }
            return`<td style="width:${100/balances.length}%;padding:8px;background:${bg};
                border:2px solid ${border};border-radius:6px;text-align:center;vertical-align:middle">
                <div style="font-size:18px;font-weight:900;color:${col};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${f(Math.abs(v),2)} ${_units[m]}</div>
                <div style="font-size:11px;color:#555;margin-top:2px">${_tDisp(m)}</div>
                <div style="font-size:11px;font-weight:700;color:${col}">${lbl}</div>
            </td>`;}).join('')
        :`<td style="text-align:center;color:#6b7280;padding:10px;font-size:13px">
            ✅ لا توجد أرصدة مستحقة — الحساب صافٍ</td>`;

    /* صفوف الجدول */
    const rows=custOps.map((o,i)=>{
        const outRaw=outTypes.has(o.t);
        const out=custView?!outRaw:outRaw;      /* الزبون يرى الاتجاه معكوساً */
        const _da=window._opDispAmt?_opDispAmt(o):{a:o.a||0,unit:(o.m==='دينار'?'DZD':'g')};
        const unit=_da.unit;
        const _neg=(Number(_da.a)||0)<0, _out2=_neg?!out:out;   /* مبلغ سالب (مثل فرق التذويب) يقلب الإشارة بدل «+-» */
        const amtColor=_out2?'#dc2626':'#16a34a';
        const amtSign=_out2?'−':'+';
        const tc=tColor[o.t]||'#374151';
        const bg=i%2===0?'#fff':'#fafaf7';
        const dlines=opDetailLines(o,custView);
        const detailHtml=dlines.length
            ?`<div style="font-size:12px;color:#1f2937;line-height:1.6">${
                dlines.map(l=>`<span style="display:block;margin-bottom:2px">${_nwNums(l)}</span>`).join('')}</div>`:'';
        const _amtS=f(Math.abs(_da.a),unit==='DZD'?0:2);
        const _dtH=String(o.dt||'—').replace(/\s*(?:à|,)\s*/,'<br>');
        const _ref=_opDocRef(o);
        const _click=_ref?` onclick="try{parent.viewDoc('${_ref[0]}','${String(_ref[1]).replace(/'/g,"\\'")}')}catch(e){}" style="background:${bg};cursor:pointer"`:` style="background:${bg}"`;
        return`<tr${_click}>
            <td style="padding:8px 6px;font-size:10px;color:#6b7280;overflow-wrap:anywhere;border-bottom:1px solid #e5e7eb;vertical-align:top;line-height:1.4">${_dtH}</td>
            <td style="padding:8px 6px;font-size:11px;font-weight:800;border-right:1px solid #eef0f3;color:${tc};border-bottom:1px solid #e5e7eb;vertical-align:top;line-height:1.35">${_nameOf(o)}${_ref?`<br><span style="font-size:9px;color:#b8860b;font-weight:800">🧾 الفاتورة</span>`:''}${!custView?`<br><span style="font-size:9px;color:#9ca3af;font-weight:600;font-style:italic">✍️ ${o.by||o.empOwner||user||''}</span>`:''}</td>
            <td style="padding:8px 6px;font-size:12px;font-weight:900;border-right:1px solid #eef0f3;color:${amtColor};border-bottom:1px solid #e5e7eb;vertical-align:top;line-height:1.3;white-space:nowrap;${_amtS.length>9?'font-size:10px;':''}" dir="ltr">${amtSign}${_amtS}<br><span style="font-size:9px;font-weight:700">${unit}</span></td>
            <td style="padding:8px 8px;font-size:12px;border-right:1px solid #eef0f3;border-bottom:1px solid #e5e7eb;vertical-align:top">${detailHtml}</td>
        </tr>`;}).join('');

    const _wmRow=user?(user+' • ').repeat(5):'';
    const _wmLine=`<div style="transform:rotate(-26deg);white-space:nowrap;text-align:center;font-size:52px;font-weight:900;color:#b8860b;opacity:.06;letter-spacing:2px;margin:30px 0">${_wmRow}</div>`;
    return`<div style="position:relative;overflow:hidden;padding:14px;font-family:'Tajawal',Arial,sans-serif;direction:rtl;max-width:720px;margin:auto;font-size:13px">
        <!-- علامة مائية (لوقو) باسم المستخدم خلف السجل -->
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;z-index:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden">
            ${user?_wmLine+_wmLine+_wmLine+_wmLine:''}
        </div>
        <div style="position:relative;z-index:1">
        <!-- ترويسة -->
        <div style="background:#b8860b;color:#fff;border-radius:8px 8px 0 0;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:0">
            <span style="font-size:20px;font-weight:900;letter-spacing:1px">GoldPro</span>
            <span style="font-size:14px;font-weight:700">${c}</span>
            <span style="font-size:11px;opacity:.85">${now}</span>
        </div>
        <div style="background:#7a5c00;color:#ffe;padding:4px 16px;font-size:10px;text-align:left;margin-bottom:10px">${user}</div>

        <!-- أرصدة -->
        <div style="margin-bottom:10px">
            <div style="background:#b8860b;color:#fff;padding:5px 10px;font-weight:700;font-size:12px;border-radius:4px 4px 0 0">
                💰 الرصيد الصافي الحالي
            </div>
            <table style="width:100%;border-collapse:separate;border-spacing:4px;background:#f9f6ef;padding:6px;border-radius:0 0 6px 6px">
                <tr>${balHtml}</tr>
            </table>
        </div>

        <!-- جدول المعاملات -->
        <table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed">
            <thead>
                <tr style="background:#374151;color:#fff">
                    <th style="padding:8px 6px;text-align:right;width:15%;font-size:11px">التاريخ</th>
                    <th style="padding:8px 6px;text-align:right;width:18%;font-size:11px">النوع</th>
                    <th style="padding:8px 6px;text-align:right;width:20%;font-size:11px">المبلغ</th>
                    <th style="padding:8px 8px;text-align:right;width:47%;font-size:11px">التفاصيل</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>

        <!-- تذييل -->
        <div style="margin-top:10px;text-align:center;font-size:10px;color:#9ca3af">
            GoldPro | ${c} | ${now} | ${custOps.length} عملية
        </div>
        </div>
    </div>`;
}
function _logPdfOpts(c){
    const safe=c.replace(/\s+/g,'_');
    return{margin:4,filename:`سجل_${safe}.pdf`,image:{type:'jpeg',quality:.97},
        html2canvas:{scale:2,useCORS:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}};
}

window.sendCustomerLogWA=async()=>{
    const c=document.getElementById('sendLogCustomer').value.trim();
    if(!c)return toast('اختر زبوناً أولاً','error');
    const custOps=ops.filter(o=>(o.c||'').toLowerCase()===c.toLowerCase()&&o.t!=='شحن');
    if(!custOps.length)return toast('لا توجد معاملات لهذا الزبون','error');

    toast('⏳ جاري إنشاء PDF...','info');
    const safeC=c.replace(/\s+/g,'_');
    const fname=`سجل_${safeC}.pdf`;
    closeModal('sendLogModal');

    html2pdf().set(_logPdfOpts(c)).from(buildCustomerLogHtml(c,custOps,true)).outputPdf('blob') /* true = منظور الزبون */
        .then(blob=>_showShareCard(blob,fname,`سجل معاملات ${c}`))
        .catch(e=>toast('❌ خطأ في توليد PDF: '+(e&&e.message||e),'error'));
};

window.delOp=(id)=>{
    /* 🔒 حارس الملكية: كلٌّ يحذف عملياته فقط */
    const _op=ops.find(o=>String(o.id)===String(id));
    if(_op){
        const _me=window._currentUser, _isEmp=window._userRole==='employee';
        const mine=_isEmp?(_op.empOwner===_me):(!_op.empOwner);
        if(!mine)return toast('🚫 لا يمكنك حذف عملية ليست لك','error');
    }
    if(!confirm('حذف هذه العملية وعكس أثرها على الحسابات؟'))return;
    /* السطور المولّدة (تحويل وارد/دولار وارد…) تحمل لاحقة _in/_pty — نُبطل حدثها الأصلي */
    const baseId=String(id).replace(/_(in|pty)$/,'');
    if(baseId!==String(id)&&!confirm('هذا سطر مرآة لعملية أصلية — سيُحذف مع عمليته الأصلية (الطرفان). متابعة؟'))return;
    if(typeof _warnIfConsumedEvt==='function'&&_warnIfConsumedEvt(baseId)){
        if(!confirm('⚠️ سبائك هذه العملية استُهلكت في عمليات لاحقة (بيع/رافيناج/شحن). حذفها قد يترك أثراً غير متسق. هل أنت متأكد؟'))return;
    }
    emitEvent('VOID',{voids:baseId},{});
    toast('↩️ تم حذف العملية وعكس أثرها','info');
};

/* ═══════════ DEBTS ═══════════ */
window._debtFilter=window._debtFilter||'all';
window.setDebtFilter=(f)=>{
    window._debtFilter=f;
    document.querySelectorAll('.debtFilterBtn').forEach(b=>{
        const on=b.getAttribute('data-f')===f;
        const c=b.getAttribute('data-f')==='market'?'#0369a1':b.getAttribute('data-f')==='workshop'?'#c2410c':'var(--g600)';
        b.style.background=on?c:'transparent';
        b.style.color=on?'#fff':c;
    });
    renderDebts();
};
window.renderProfit=()=>{
    const el=document.getElementById('profitContent'); if(!el)return;
    const cap=window._capital||{gold705:0,din:0,ts:0,price:0};
    const bk=_netBuckets();
    const curG=bk.gold705Total||0, curD=bk.cashValue||0;
    const hasCap=Math.abs(cap.gold705)>0.001||Math.abs(cap.din)>0.5;
    if(!hasCap){
        el.innerHTML=`<div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:1.2rem;text-align:center">
            <div style="font-size:2rem">💼</div>
            <div style="font-weight:900;margin:.4rem 0">لم تُدخل رأس المال بعد</div>
            <div style="font-size:.78rem;color:var(--t2);line-height:1.7">رأس مالك هو <strong>الأرصدة الافتتاحية</strong> — ما تملكه لحظة البداية.<br>افتحها من ⚙ الإعدادات وأدخل: الدينار + السلعة بالتفصيل + ديون الزبائن.<br>بعدها تُحسب أرباحك تلقائياً هنا.</div>
        </div>`;
        return;
    }
    const pG=Math.round((curG-cap.gold705)*1000)/1000;   /* ربح الذهب بالغرام (705) */
    const pD=Math.round(curD-cap.din);                    /* ربح الدينار */
    const pGval=pG*goldPrice;                             /* ربح الذهب مقوّماً بالسعر الحالي */
    const total=pGval+pD;
    const capValNow=cap.gold705*goldPrice+cap.din;        /* رأس المال بأسعار اليوم */
    const capValThen=cap.price?(cap.gold705*cap.price+cap.din):0;
    const pct=capValNow>0?(total/capValNow*100):0;
    const C=(v)=>v>=0?'var(--gr)':'var(--rd)';
    const S=(v)=>v>0?'+':'';
    const box=(title,rows)=>`<div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:.8rem;margin-bottom:.6rem">
        <div style="font-weight:900;font-size:.82rem;color:var(--g500);margin-bottom:.5rem">${title}</div>${rows}</div>`;
    const row=(l,v,c)=>`<div style="display:flex;justify-content:space-between;padding:.25rem 0;font-size:.82rem">
        <span style="color:var(--t2)">${l}</span><strong style="color:${c||'var(--t)'}" dir="ltr">${v}</strong></div>`;

    el.innerHTML=
    /* الربح الكلي */
    `<div style="background:linear-gradient(135deg,${total>=0?'rgba(16,185,129,.15)':'rgba(239,68,68,.15)'},var(--card));border:2px solid ${C(total)};border-radius:16px;padding:1rem;margin-bottom:.7rem;text-align:center">
        <div style="font-size:.75rem;color:var(--t2);font-weight:800">${total>=0?'📈 صافي الربح':'📉 صافي الخسارة'}</div>
        <div style="font-size:1.6rem;font-weight:900;color:${C(total)};margin:.2rem 0" dir="ltr">${S(total)}${fmt(total,0)} دج</div>
        <div style="font-size:.7rem;color:var(--t2)" dir="ltr">${S(pct)}${fmt(pct,1)}% من رأس المال</div>
    </div>`
    +box('💼 رأس المال (من الأرصدة الافتتاحية)',
        row('🥇 ذهب (705)',fmt(cap.gold705,2)+' غ')+
        row('💵 دينار',fmt(cap.din,0)+' دج')+
        (capValThen?row('القيمة وقتها (سعر '+fmt(cap.price,0)+')',fmt(capValThen,0)+' دج','var(--t2)'):'')+
        row('القيمة بسعر اليوم',fmt(capValNow,0)+' دج','var(--g500)')+
        (cap.ts?`<div style="font-size:.62rem;color:var(--t3);text-align:left;margin-top:.3rem">${new Date(cap.ts).toLocaleDateString('fr-FR')}</div>`:''))
    +box('📊 الوضع الحالي',
        row('🥇 ذهب (705)',fmt(curG,2)+' غ')+
        row('💵 دينار',fmt(curD,0)+' دج')+
        row('القيمة الإجمالية',fmtDin(bk.goldValue+bk.cashValue)+' دج','var(--g500)'))
    +box('📈 الربح الحقيقي (بلا أثر تقلّب السعر)',
        row('🥇 ربح الذهب',S(pG)+fmt(pG,2)+' غ (705)',C(pG))+
        row('💵 ربح الدينار',S(pD)+fmt(pD,0)+' دج',C(pD))+
        `<div style="border-top:1px dashed var(--border);margin:.4rem 0"></div>`+
        row('قيمة ربح الذهب اليوم',S(pGval)+fmt(pGval,0)+' دج',C(pGval))+
        row('الصافي بالدينار',S(total)+fmt(total,0)+' دج',C(total)))
    +`<div style="background:rgba(59,130,246,.08);border:1px solid rgba(59,130,246,.3);border-radius:10px;padding:.6rem;font-size:.68rem;color:var(--t2);line-height:1.6">
        ℹ️ <strong>لماذا الربح مفصول؟</strong> لو ارتفع سعر الذهب فقيمة أصولك ترتفع دون أن تربح غراماً واحداً.
        <strong>ربح الذهب بالغرام</strong> هو ربحك الحقيقي من التجارة، وقيمته بالدينار تتغيّر مع السعر.
    </div>`;
};
function renderDebts(){
    const tb=document.getElementById('debtsBody');
    const tf=document.getElementById('debtsFoot');
    const _adminDebts=debts.filter(d=>!d.empOwner);
    if(!_adminDebts.length){tb.innerHTML='<tr><td colspan="4" style="padding:2rem;color:var(--t3)">لا توجد ديون</td></tr>';if(tf)tf.innerHTML='';const _t1=document.getElementById('debtsTh24');if(_t1)_t1.style.display='none';return}
    const cd={};
    debts.forEach(d=>{
        /* 👤 ديون الموظفين لا تُجمع مع ديون الأدمين — تظهر في بطاقة لاقوبال فقط */
        if(d.empOwner)return;
        if(!cd[d.c])cd[d.c]={di:0,do:0,g7:0,g2:0};
        cd[d.c][d.type==='دينار'?'di':d.type==='دولار'?'do':d.type==='ذهب 730'?'g7':'g2']+=(d.a||0);
    });
    const kind=window._custKind||{};
    const filter=window._debtFilter||'all';
    /* تصفية حسب التصنيف: السوق (أبيع له) / الورشات (أشتري منه) */
    const entries=Object.entries(cd).filter(([n])=>{
        if(filter==='all')return true;
        return (kind[n]||'market')===filter; /* غير المصنّف يُعامل كسوق افتراضياً */
    });
    const lastTx={};
    ops.forEach(o=>{ if(o&&o.c){ const t=o._ts||0; if(t>(lastTx[o.c]||0)) lastTx[o.c]=t; } });
    const fD=(v,d=0,unit='')=>{
        if(!v||Math.abs(v)<0.001)return'—';
        /* الدينار (Da) يُقرّب لأقرب ألف · الذهب يبقى بكسوره */
        const isDin=unit==='Da'||unit==='دج';
        const shown=isDin?fmtDin(v):fmt(v,d);
        return`<span class="${v>0?'debt-pos':'debt-neg'}">${shown}</span>${unit?`<small style="font-size:.65rem;color:var(--t3);margin-right:.15rem"> ${unit}</small>`:''}`;
    };
    if(!entries.length){tb.innerHTML='<tr><td colspan="4" style="padding:2rem;color:var(--t3)">لا توجد ديون في هذا القسم</td></tr>';if(tf)tf.innerHTML='';const _t0=document.getElementById('debtsTh24');if(_t0)_t0.style.display='none';return;}
    /* 🙈 عمود ذهب 24: يظهر فقط إن كان هناك رصيد 24 لأحد الزبائن */
    const has24=entries.some(([,v])=>Math.abs(v.g2||0)>0.001);
    const _th24=document.getElementById('debtsTh24'); if(_th24)_th24.style.display=has24?'':'none';
    tb.innerHTML=entries
        .sort((a,b)=>{
            const ta=lastTx[a[0]]||0, tb2=lastTx[b[0]]||0;
            if(tb2!==ta) return tb2-ta;
            return Math.abs(b[1].di)-Math.abs(a[1].di);
        })
        .map(([n,v])=>{
            /* 👤 زبون الموظف يُوسم «قوبال» */
            const _empCust={};
            (debts||[]).forEach(d=>{ if(d.empOwner)_empCust[d.c]=true; });
            const tag=_empCust[n]
                ?'<span style="font-size:.55rem;background:rgba(124,58,237,.15);color:#7c3aed;padding:.05rem .3rem;border-radius:.5rem;margin-right:.2rem">قوبال</span>'
                :((kind[n]||'market')==='workshop'?'<span style="font-size:.55rem;background:rgba(194,65,12,.15);color:#c2410c;padding:.05rem .3rem;border-radius:.5rem;margin-right:.2rem">ورشة</span>':'<span style="font-size:.55rem;background:rgba(3,105,161,.15);color:#0369a1;padding:.05rem .3rem;border-radius:.5rem;margin-right:.2rem">سوق</span>');
            return`<tr>
            <td><strong style="cursor:pointer;color:var(--g600);text-decoration:underline;text-decoration-style:dotted" onclick="openGoodsFor('${n.replace(/'/g,"\\'")}')" title="فتح بطاقة الزبون">${n}</strong> ${filter==='all'?tag:''}</td>
            <td>${fD(v.di,0,'Da')}</td><td>${fD(v.do,2,'غ')}</td>
            ${has24?`<td>${fD(v.g2,2,'غ (24)')}</td>`:''}
        </tr>`;}).join('');
    /* الإجمالي */
    const tot=entries.reduce((s,[,v])=>({di:s.di+v.di,do:s.do+v.do,g2:s.g2+v.g2}),{di:0,do:0,g2:0});
    if(tf)tf.innerHTML=`<tr style="border-top:2px solid var(--g600);font-weight:900;background:var(--card2)">
        <td style="font-weight:900">الإجمالي (${entries.length})</td>
        <td>${fD(tot.di,0,'Da')}</td><td>${fD(tot.do,2,'غ')}</td>
        ${has24?`<td>${fD(tot.g2,2,'غ (24)')}</td>`:''}
    </tr>`;
}
window.exportDebtsPdf=function(){
    if(!debts.length){toast('لا توجد ديون للتصدير','info');return;}
    if(typeof html2pdf==='undefined'){toast('مكتبة PDF غير محمّلة — أعد فتح التطبيق','error');return;}

    /* تجميع الديون لكل زبون */
    const cd={};
    debts.forEach(d=>{
        if(!cd[d.c])cd[d.c]={di:0,do:0,g2:0};
        if(d.type==='دينار')cd[d.c].di+=(d.a||0);
        else if(d.type==='دولار')cd[d.c].do+=(d.a||0);
        else if(d.type==='ذهب 24')cd[d.c].g2+=(d.a||0);
        else if(d.type==='ذهب 730')cd[d.c].do+=(d.a||0)*(730/705); /* قديم → 705 */
    });
    const rows=Object.entries(cd).filter(([,v])=>Math.abs(v.di)>0.001||Math.abs(v.do)>0.001||Math.abs(v.g2)>0.001)
        .sort((a,b)=>Math.abs(b[1].di)-Math.abs(a[1].di));

    /* مجاميع الأعمدة */
    const tot={di:0,do:0,g2:0};
    rows.forEach(([,v])=>{tot.di+=v.di;tot.do+=v.do;tot.g2+=v.g2;});

    /* الفائدة الشهرية = لاكاص + سلعة − مصاريف — نفس منطق showMonthlyProfit */
    const monthlyProfit=_mpStats(_mpKey(Date.now())).total;

    /* ذهب البيع المتبقي (الكاصي) وسعره */
    const tr=window._cashiTracker||{buyW:0,buyDin:0,soldW:0,soldDin:0};
    const netW=Math.round((tr.buyW-tr.soldW)*1000)/1000;
    const netDin=Math.round(tr.buyDin-tr.soldDin);
    let cashiLabel,cashiVal,cashiPrice;
    if(Math.abs(netW)<0.001){ cashiLabel='لا يوجد كاصي معلّق'; cashiVal='—'; cashiPrice=''; }
    else if(netW>0){ cashiLabel='🛒 لاكاص تشتريه'; cashiVal=fmt(netW,2)+' غ'; cashiPrice=fmt(Math.round(netDin/netW),0)+' دج/غ'; }
    else { cashiLabel='🏷️ لاكاص تبيعه'; cashiVal=fmt(Math.abs(netW),2)+' غ'; cashiPrice=fmt(Math.round(Math.abs(netDin)/Math.abs(netW)),0)+' دج/غ'; }

    const f0=n=>Math.round(n||0).toLocaleString('fr-FR');
    const fV=(v,d=0)=>{
        if(!v||Math.abs(v)<0.001)return'<span style="color:#bbb">—</span>';
        const col=v>0?'#16a34a':'#dc2626';
        return`<span style="color:${col};font-weight:700">${v>0?'+':'−'}${fmt(Math.abs(v),d)}</span>`;
    };
    const dt=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'});
    const shopName=(document.getElementById('currentUserDisplay')?.textContent)||'';

    /* بطاقة مجموع */
    const card=(icon,label,value,sub,color)=>`
        <div style="flex:1;min-width:120px;background:#fff;border:1.5px solid ${color};border-radius:10px;padding:8px 6px;text-align:center">
            <div style="font-size:15px">${icon}</div>
            <div style="font-size:9px;color:#666;margin:2px 0">${label}</div>
            <div style="font-size:14px;font-weight:900;color:${color}">${value}</div>
            ${sub?`<div style="font-size:8.5px;color:#888;margin-top:1px">${sub}</div>`:''}
        </div>`;

    const html=`
    <div style="padding:14px;font-family:Tajawal,sans-serif;direction:rtl;max-width:640px;margin:auto;color:#1a1a1a">
        <div style="text-align:center;border-bottom:2px solid #1a1a1a;padding-bottom:9px;margin-bottom:11px">
            <div style="font-size:20px;font-weight:900">📒 دفتر الديون${shopName?' — '+shopName:''}</div>
            <div style="font-size:11px;color:#666;margin-top:3px">بتاريخ: ${dt} — عدد الزبائن: ${rows.length}</div>
        </div>

        <!-- بطاقات المجاميع -->
        <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
            ${card('💵','مجموع الدينار',fmtDin(tot.di)+' دج','','#0369a1')}
            ${card('🥇','مجموع ذهب 705',fmt(tot.do,2)+' غ','','#b45309')}
            ${card('💎','مجموع ذهب 24',fmt(tot.g2,2)+' غ','','#7c3aed')}
        </div>

        <!-- الفائدة الشهرية + ذهب البيع -->
        <div style="display:flex;gap:6px;margin-bottom:11px;flex-wrap:wrap">
            ${card('📈','الفائدة الشهرية',f0(monthlyProfit)+' دج','لاكاص + سلعة − مصاريف','#16a34a')}
            ${card(netW>=0?'🛒':'🏷️',cashiLabel,cashiVal,cashiPrice?('السعر: '+cashiPrice):'','#d97706')}
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
                <tr style="background:#1a1a1a;color:#fff;text-align:center">
                    <th style="padding:7px;border:1px solid #555">الزبون</th>
                    <th style="padding:7px;border:1px solid #555">💵 دينار</th>
                    <th style="padding:7px;border:1px solid #555">🥇 ذهب 705 (غ)</th>
                    <th style="padding:7px;border:1px solid #555">💎 ذهب 24 (غ)</th>
                </tr>
            </thead>
            <tbody>
                ${rows.map(([n,v],i)=>`
                <tr style="text-align:center;background:${i%2===0?'#fff':'#f7f7f7'}">
                    <td style="border:1px solid #ccc;padding:6px;font-weight:800;text-align:right">${n}</td>
                    <td style="border:1px solid #ccc;padding:6px">${fV(v.di,0)}</td>
                    <td style="border:1px solid #ccc;padding:6px">${fV(v.do,2)}</td>
                    <td style="border:1px solid #ccc;padding:6px">${fV(v.g2,2)}</td>
                </tr>`).join('')}
            </tbody>
            <tfoot>
                <tr style="background:#f0e6c8;font-weight:900;text-align:center">
                    <td style="border:1.5px solid #999;padding:7px;text-align:right">الإجمالي</td>
                    <td style="border:1.5px solid #999;padding:7px">${fV(tot.di,0)}</td>
                    <td style="border:1.5px solid #999;padding:7px">${fV(tot.do,2)}</td>
                    <td style="border:1.5px solid #999;padding:7px">${fV(tot.g2,2)}</td>
                </tr>
            </tfoot>
        </table>
        <div style="margin-top:9px;font-size:9.5px;color:#888;text-align:center">
            أخضر = نسالو · أحمر = يسالي &nbsp;|&nbsp; سعر الذهب: ${f0(goldPrice)} دج/غ
        </div>
    </div>`;

    toast('📄 جاري توليد الملف...','info');
    const opts={margin:6,filename:`ديون_${dt}.pdf`,image:{type:'jpeg',quality:.98},html2canvas:{scale:2,useCORS:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}};
    html2pdf().set(opts).from(html).save()
        .then(()=>toast('✅ تم تنزيل دفتر الديون','success'))
        .catch(e=>toast('❌ تعذّر توليد PDF','error'));
};

let _settleCustomer='';
window.openSettle=(name)=>{
    _settleCustomer=name;
    document.getElementById('settleCustomerName').textContent=name;
    _renderSettleRows();
    document.getElementById('settleModal').classList.add('active');
};
function _renderSettleRows(){
    const rows=document.getElementById('settleRows');
    const cd={دينار:0,دولار:0,'ذهب 730':0,'ذهب 24':0};
    debts.filter(d=>d.c===_settleCustomer).forEach(d=>{cd[d.type]=(cd[d.type]||0)+(d.a||0)});
    const icons={دينار:'💵',دولار:'🥇','ذهب 730':'👑','ذهب 24':'💎'};
    const units={دينار:'دج',دولار:'غ','ذهب 730':'غ','ذهب 24':'غ'};
    const decs={دينار:0,دولار:2,'ذهب 730':2,'ذهب 24':2};
    const active=Object.entries(cd).filter(([,v])=>Math.abs(v)>0.001);
    const buyGoldBox=((typeof _usersCache!=='undefined'&&_usersCache[_currentUser]&&_usersCache[_currentUser].isAdmin)?`
    <div style="margin-top:.7rem;padding-top:.7rem;border-top:1px dashed var(--border);display:flex;gap:.4rem">
        <button class="btn-settle" style="flex:1;background:rgba(100,116,139,.12);color:#475569;border-color:#94a3b8" onclick="_adminRenameCust('${_settleCustomer.replace(/'/g,"\\'")}')">✏️ إعادة تسمية</button>
    </div>`:'');
    if(!active.length){rows.innerHTML='<div style="text-align:center;padding:1rem;color:var(--t3)">لا توجد أرصدة للتصفية</div>'+buyGoldBox;return}
    rows.innerHTML=active.map(([type,val])=>{
        const cls=val>0?'debt-pos':'debt-neg';
        /* موجب = تسالو (هو مدين لك) ، سالب = يسالك (أنت مدين له) */
        const dir=val>0?'تسالو':'يسالك';
        const isGold=type==='ذهب 730'||type==='ذهب 24';
        const btnLabel=isGold?(val<0?'🛒 شراء':'💰 بيع'):'صفّي';
        /* أزرار التسوية الإضافية للذهب */
        const extraBtn=type==='ذهب 730'
            ?`<button class="btn-settle" style="background:rgba(217,119,6,.12);color:#d97706;border-color:#d97706;font-size:.72rem;padding:.3rem .5rem" onclick="settle730With24()">🔄 بـ24</button>`
             +(val>0?`<button class="btn-settle" style="background:rgba(16,185,129,.12);color:#059669;border-color:#059669;font-size:.72rem;padding:.3rem .5rem" onclick="receiveSettle730()">📥 استلام</button>`:'')
            :type==='ذهب 24'
            ?`<button class="btn-settle" style="background:rgba(59,130,246,.1);color:#3b82f6;border-color:#3b82f6;font-size:.72rem;padding:.3rem .5rem" onclick="settle24FromInv()">📦 مخزون</button>`
            :'';
        const xferBtn=`<button class="btn-settle" style="background:rgba(139,92,246,.12);color:#7c3aed;border-color:#7c3aed;font-size:.72rem;padding:.3rem .5rem" onclick="openXfer('${type}')">🔁 تحويل لزبون</button>`;
        /* 🔄 تحويل الدينار كاملاً إلى ذهب (705) في حساب نفس الزبون — زر خاص بالدينار */
        const dinToGoldBtn=type==='دينار'
            ?`<button class="btn-settle" style="background:rgba(217,119,6,.12);color:#d97706;border-color:#d97706;font-size:.72rem;padding:.3rem .5rem" onclick="openDinToGold()">🔄 لكاصي</button>`
            :'';
        return`<div class="settle-row">
            <div>
                <div class="sr-info">${icons[type]} ${_tDisp(type)} — <span style="font-size:.7rem;color:var(--t2)">${dir}</span></div>
                <div class="sr-val ${cls}">${fmt(Math.abs(val),decs[type])} ${units[type]}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:.3rem;align-items:flex-end">
                <button class="btn-settle" onclick="settleOne('${type}')">${btnLabel}</button>
                ${extraBtn}
                ${dinToGoldBtn}
                ${xferBtn}
            </div>
        </div>`;
    }).join('')+buyGoldBox;
}

/* ═══════════ 🔄 تحويل رصيد الدينار كاملاً إلى ذهب (705) لنفس الزبون ═══════════
   يُدخل المستخدم السعر (دج/غ 705) → كل رصيد الدينار يتحوّل لذهب في حساب الزبون،
   ويصبح رصيد الدينار صفراً. لا يمسّ المخزون ولا الكوفر (تحويل عملة دَين فقط). */
window._dtgBal=()=>debts.filter(d=>d.c===_settleCustomer&&d.type==='دينار').reduce((s,d)=>s+(d.a||0),0);
window.openDinToGold=()=>{
    const c=_settleCustomer;
    const dinBal=_dtgBal();
    if(Math.abs(dinBal)<0.001)return toast('لا يوجد رصيد دينار لتحويله','info');
    let ov=document.getElementById('dinToGoldOverlay');
    if(!ov){ ov=document.createElement('div'); ov.id='dinToGoldOverlay'; ov.className='modal-overlay'; document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');}); }
    const dir=dinBal>0?'تسالو':'يسالك';
    ov.innerHTML=`<div class="modal" style="max-width:380px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center;color:#d97706;margin-bottom:.3rem">🔄 تحويل الدينار إلى ذهب</h3>
        <div style="font-size:.74rem;color:var(--t3);text-align:center;margin-bottom:.6rem">الزبون: <strong style="color:var(--t)">${c}</strong></div>
        <div style="background:rgba(217,119,6,.08);border:1.5px solid #d97706;border-radius:12px;padding:.6rem;margin-bottom:.7rem;text-align:center">
            <div style="font-size:.7rem;color:var(--t2);font-weight:800">رصيد الدينار الحالي (${dir})</div>
            <div style="font-size:1.3rem;font-weight:900;color:${dinBal>0?'#16a34a':'#dc2626'}" dir="ltr">${fmt(Math.abs(dinBal),0)} دج</div>
        </div>
        <label style="display:block;font-size:.72rem;color:var(--t2);font-weight:800;margin-bottom:.25rem;text-align:right">💵 المبلغ المراد تحويله (دج)</label>
        <input type="text" inputmode="decimal" id="dtgAmt" placeholder="كل الرصيد" value="${fmt(Math.abs(dinBal),0)}" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid #d97706;background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this);_dtgPreview()">
        <label style="display:block;font-size:.72rem;color:var(--t2);font-weight:800;margin-bottom:.25rem;text-align:right">🏷️ سعر الذهب (دج لكل غ · 705)</label>
        <input type="text" inputmode="decimal" id="dtgPrice" placeholder="مثال: 200000" dir="ltr"
            style="width:100%;padding:.7rem;border-radius:10px;border:1.5px solid var(--border);background:var(--card2);color:var(--t);font-family:Tajawal,sans-serif;font-size:1rem;font-weight:800;text-align:right;margin-bottom:.5rem;box-sizing:border-box"
            oninput="liveNum(this);_dtgPreview()">
        <div id="dtgPreview" style="font-size:.78rem;text-align:center;color:var(--g600);font-weight:800;margin-bottom:.6rem"></div>
        <div style="display:flex;gap:.5rem">
            <button onclick="document.getElementById('dinToGoldOverlay').classList.remove('active')"
                style="flex:1;padding:.7rem;border:1.5px solid var(--border);border-radius:12px;background:transparent;color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
            <button onclick="saveDinToGold()"
                style="flex:2;padding:.7rem;border:none;border-radius:12px;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-family:Tajawal,sans-serif;font-weight:900;cursor:pointer">🔄 تحويل</button>
        </div>
    </div>`;
    ov.classList.add('active');
    setTimeout(()=>{const e=document.getElementById('dtgPrice');if(e)e.focus();},300);
};
window._dtgPreview=()=>{
    const el=document.getElementById('dtgPreview'); if(!el)return;
    const dinBal=_dtgBal(), price=readNum('dtgPrice');
    let amt=readNum('dtgAmt'); const maxAmt=Math.abs(dinBal);
    if(!amt||amt<=0)amt=maxAmt;                 /* فارغ = كل الرصيد */
    if(price>0){
        const g=amt/price, rem=maxAmt-amt;      /* rem سالب = تحويل أكبر من الدين → ينقلب */
        let remTxt;
        if(Math.abs(rem)<0.5) remTxt='الدينار يصبح 0';
        else if(rem>0) remTxt=`المتبقي بالدينار: <span style="color:var(--t)">${fmt(rem,0)} دج</span>`;
        else remTxt=`سينقلب الدينار: <span style="color:#dc2626">${fmt(Math.abs(rem),0)} دج ${dinBal>0?'يسالك':'تسالو'}</span>`;
        el.innerHTML=`الناتج: <span style="color:var(--t)">${fmt(g,2)} غ (705)</span> · ${remTxt}`;
    }else el.textContent='';
};
window.saveDinToGold=()=>{
    const c=_settleCustomer;
    const dinBal=_dtgBal();
    if(Math.abs(dinBal)<0.001)return toast('لا يوجد رصيد دينار','error');
    const price=readNum('dtgPrice');
    if(!price||price<=0)return toast('أدخل سعر الذهب','error');
    const maxAmt=Math.abs(dinBal);
    let amt=readNum('dtgAmt'); if(!amt||amt<=0)amt=maxAmt;   /* فارغ = كل الرصيد */
    /* يُسمح بمبلغ أكبر من الرصيد → ينقلب الدينار للاتجاه المعاكس */
    const sign=dinBal>0?1:-1;                    /* اتجاه الرصيد الأصلي (تسالو/يسالك) */
    const dinMove=sign*amt;                      /* الدينار المُحوّل بإشارته */
    const g=Math.round((dinMove/price)*1000)/1000;
    const _dd=debts.find(d=>d.c===c&&d.type==='دينار');
    const emp=(_dd&&_dd.empOwner)||null;
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const note=`${fmt(amt,0)} دج ÷ ${fmt(price,0)} = ${fmt(Math.abs(g),2)}غ (705)`;
    emitEvent('CUR_CONVERT',
        {c,from:'دينار',fromAmt:dinMove,to:'دولار',toAmt:g,price,empOwner:emp,note},
        {op:{c,t:'تحويل دينار لذهب',m:'دولار',a:Math.abs(g),_ts:Date.now(),dt:nowStr,note,empOwner:emp||undefined}}
    );
    document.getElementById('dinToGoldOverlay').classList.remove('active');
    setTimeout(()=>{ if(typeof _renderSettleRows==='function')_renderSettleRows(); toast('🔄 تم تحويل الدينار إلى ذهب','success'); },200);
};

/* ═══════════ تحويل رصيد ذهب لحساب زبون آخر (لا يمسّ المخزون) ═══════════ */
let _xferSrcType=null,_xferSrcBal=0,_xferMode='same';
/* 🔁 تحويل لزبون من بطاقة الزبون: يضبط الزبون ثم يختار نوع الرصيد المتاح */
window._xferFromCard=(name)=>{
    document.getElementById('custCardOverlay').classList.remove('active');
    _settleCustomer=name;
    const di=getCustBal(name,'دينار'), dO=getCustBal(name,'دولار'), g2=getCustBal(name,'ذهب 24');
    const avail=[];
    if(Math.abs(di)>0.001)avail.push({t:'دينار',lbl:'دينار',v:di});
    if(Math.abs(dO)>0.001)avail.push({t:'دولار',lbl:'ذهب 705',v:dO});
    if(Math.abs(g2)>0.001)avail.push({t:'ذهب 24',lbl:'ذهب 24',v:g2});
    if(!avail.length){toast('لا يوجد رصيد لتحويله','info');return;}
    if(avail.length===1){openXfer(avail[0].t);return;}
    /* أكثر من نوع → اسأل أيّها */
    let ov=document.getElementById('xferPickOverlay');
    if(!ov){
        ov=document.createElement('div');ov.id='xferPickOverlay';ov.className='modal-overlay';
        document.body.appendChild(ov);
        ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('active');});
    }
    ov.innerHTML=`<div class="modal" style="max-width:340px">
        <div class="modal-handle"></div>
        <h3 style="text-align:center">أي رصيد تحوّل؟ — ${name}</h3>
        <div style="display:flex;flex-direction:column;gap:.5rem;margin-top:.5rem">
            ${avail.map(a=>`<button onclick="document.getElementById('xferPickOverlay').classList.remove('active');openXfer('${a.t}')"
                style="padding:.7rem;border:1.5px solid var(--g500);border-radius:12px;background:transparent;color:var(--t);font-family:Tajawal,sans-serif;font-weight:900;font-size:.9rem;cursor:pointer">
                ${a.lbl}: ${fmt(Math.abs(a.v),a.t==='دينار'?0:a.t==='دولار'?2:3)} ${a.t==='دينار'?'دج':'غ'} · ${a.v>0?'يسالك':'تسالو'}</button>`).join('')}
            <button onclick="document.getElementById('xferPickOverlay').classList.remove('active')"
                style="padding:.5rem;border:none;border-radius:10px;background:rgba(120,120,120,.12);color:var(--t2);font-family:Tajawal,sans-serif;font-weight:800;cursor:pointer">إلغاء</button>
        </div>
    </div>`;
    ov.classList.add('active');
};
window.openXfer=(srcType)=>{
    const bal=debts.filter(x=>x.c===_settleCustomer&&x.type===srcType).reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(bal)<0.001){toast('لا يوجد رصيد لهذا النوع','info');return;}
    _xferSrcType=srcType; _xferSrcBal=bal; _xferMode='same';
    _ensureXferModal();
    const isGold=srcType==='ذهب 730'||srcType==='ذهب 24';
    const unit=srcType==='دينار'?'دج':'غ';
    const dec=srcType==='دينار'?0:srcType==='دولار'?2:3;
    const dir=bal>0?'تسالو (مدين لك)':'يسالك (أنت مدين له)';
    document.getElementById('xferFrom').textContent=_settleCustomer;
    document.getElementById('xferSrcInfo').textContent=`${srcType} — ${fmt(Math.abs(bal),dec)} ${unit} · ${dir}`;
    document.getElementById('xferTarget').value='';
    document.getElementById('xferW').value=(Math.round(Math.abs(bal)*1000)/1000).toString().replace('.',',');
    document.getElementById('xferWLabel').textContent=`المبلغ المحوّل (${unit})`;
    /* خيار التحويل بين العيارين للذهب فقط */
    const modeRow=document.getElementById('xferModeRow');
    if(isGold){
        modeRow.style.display='flex';
        const other=srcType==='ذهب 730'?'ذهب 24':'ذهب 730';
        document.getElementById('xferModeSame').textContent=`كما هي (${srcType})`;
        document.getElementById('xferModeConv').textContent=`حوّل لـ${other}`;
        _setXferMode('same');
    }else{
        modeRow.style.display='none';
        _xferMode='same';
        _xferCalc();
    }
    document.getElementById('xferModal').classList.add('active');
    if(window._acAttach)_acAttach('xferTarget');
    setTimeout(()=>document.getElementById('xferTarget').focus(),320);
};
window._setXferMode=(m)=>{
    _xferMode=m;
    const a=document.getElementById('xferModeSame'),b=document.getElementById('xferModeConv');
    const base='flex:1;padding:.55rem;border:1.5px solid;border-radius:8px;font-size:.78rem;font-weight:700;cursor:pointer;';
    const on='background:#7c3aed;color:#fff;border-color:#7c3aed', off='background:transparent;color:#7c3aed;border-color:#7c3aed';
    a.style.cssText=base+(m==='same'?on:off);
    b.style.cssText=base+(m==='conv'?on:off);
    _xferCalc();
};
function _xferCalc(){
    const isGold=_xferSrcType==='ذهب 730'||_xferSrcType==='ذهب 24';
    const W=readNum('xferW');
    let dstType=_xferSrcType,wDst=W;
    if(isGold&&_xferMode==='conv'){
        if(_xferSrcType==='ذهب 730'){dstType='ذهب 24';wDst=W*730/1000;}
        else{dstType='ذهب 730';wDst=W*1000/730;}
    }
    const dec=dstType==='دينار'?0:dstType==='دولار'?2:3;
    const txt=isGold?`${fmt(wDst,dec)} غ ${dstType}`:`${fmt(wDst,dec)} ${dstType==='دينار'?'دج':'$'}`;
    const el=document.getElementById('xferPreview'); if(!el)return;
    el.innerHTML=`يستلم الزبون الهدف: <strong style="color:#7c3aed">${txt}</strong>`
        +((isGold&&_xferMode==='conv')?`<br><span style="font-size:.7rem;color:var(--t3)">${_xferSrcType==='ذهب 730'?'المكافئ = الكمية × 730 ÷ 1000':'المكافئ = الكمية × 1000 ÷ 730'}</span>`:'');
}
window._xferCalc=_xferCalc;
window.doXfer=()=>{
    const to=(document.getElementById('xferTarget').value||'').trim();
    if(!to){toast('⚠️ اكتب اسم الزبون الهدف','error');return;}
    if(to===_settleCustomer){toast('⚠️ لا يمكن التحويل لنفس الزبون','error');return;}
    const W=readNum('xferW');
    if(!W||W<=0){toast('⚠️ أدخل كمية صحيحة','error');return;}
    const unit=_xferSrcType==='دينار'?'دج':'غ';
    const dec=_xferSrcType==='دينار'?0:_xferSrcType==='دولار'?2:3;
    if(W>Math.abs(_xferSrcBal)+0.001){toast(`⚠️ الكمية أكبر من الرصيد المتاح (${fmt(Math.abs(_xferSrcBal),dec)} ${unit})`,'error');return;}
    const sign=_xferSrcBal>0?1:-1;
    const isGold=_xferSrcType==='ذهب 730'||_xferSrcType==='ذهب 24';
    let dstType=_xferSrcType,wDst=W;
    if(isGold&&_xferMode==='conv'){
        if(_xferSrcType==='ذهب 730'){dstType='ذهب 24';wDst=W*730/1000;}
        else{dstType='ذهب 730';wDst=W*1000/730;}
    }
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    const _xEmp=(window._userRole==='employee'?_currentUser:null);
    emitEvent('XFER',
        {from:_settleCustomer,to,srcType:_xferSrcType,dstType,srcDelta:sign*W,dstDelta:sign*wDst,w:W,wDst,empOwner:_xEmp},
        {op:{c:_settleCustomer,t:'تحويل لزبون',m:_xferSrcType,a:W,_ts:Date.now(),dt:nowStr,empOwner:_xEmp||undefined,
             xferTo:to,xferDstType:dstType,xferWDst:wDst,xferSign:sign}}
    );
    closeModal('xferModal');closeModal('settleModal');
    toast(`🔁 حُوّل ${fmt(W,dec)} ${unit} من ${_settleCustomer} إلى ${to}`+((isGold&&_xferMode==='conv')?` (محوّل لـ${dstType})`:''),'success');
};
function _ensureXferModal(){
    if(document.getElementById('xferModal'))return;
    const div=document.createElement('div');
    div.id='xferModal'; div.className='modal-overlay';
    div.innerHTML=`
    <div class="modal-box" style="max-width:340px">
        <div class="modal-header">
            <h3 style="font-size:.9rem">🔁 تحويل رصيد لحساب زبون آخر</h3>
            <button class="close-btn" onclick="closeModal('xferModal')">✕</button>
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.7rem">
            <div style="background:var(--card2);border-radius:8px;padding:.7rem;font-size:.82rem;display:flex;flex-direction:column;gap:.3rem">
                <div><span style="color:var(--t2)">من حساب:</span> <strong id="xferFrom"></strong></div>
                <div><span style="color:var(--t2)">الرصيد:</span> <span id="xferSrcInfo" style="font-weight:700"></span></div>
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">الزبون الهدف</label>
                <input id="xferTarget" type="text" placeholder="اسم الزبون" autocomplete="off"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;box-sizing:border-box" />
            </div>
            <div>
                <label id="xferWLabel" style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">المبلغ المحوّل (غ)</label>
                <input id="xferW" type="text" inputmode="decimal" dir="ltr" placeholder="0,000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this);_xferCalc()" />
            </div>
            <div id="xferModeRow" style="display:flex;gap:.5rem">
                <button id="xferModeSame" onclick="_setXferMode('same')"></button>
                <button id="xferModeConv" onclick="_setXferMode('conv')"></button>
            </div>
            <div id="xferPreview" style="background:rgba(124,58,237,.07);border-radius:8px;padding:.6rem;text-align:center;font-size:.85rem;line-height:1.6"></div>
            <div style="font-size:.72rem;color:var(--t3);text-align:center;line-height:1.5">يُخصم من حساب المصدر ويُضاف لحساب الهدف — دون أي تأثير على المخزون</div>
            <button class="bg" style="width:100%;padding:.7rem;font-size:.93rem" onclick="doXfer()">✅ تأكيد التحويل</button>
        </div>
    </div>`;
    document.body.appendChild(div);
}

/* تصفية نقدية بمبلغ حر: جزئي يُبقي الباقي، وزائد عن الدين يقلب الرصيد باستئذان */
function _cashSettlePrompt(type){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type===type).reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001)return false;
    const unit=type==='دولار'?'غ':'دج';
    const v=prompt(`تصفية ${_tDisp(type)} مع ${_settleCustomer}\nالدين الحالي: ${fmt(Math.abs(net),type==='دولار'?2:0)} ${unit} ${net>0?'(يسالك)':'(تسالو)'}\nأدخل المبلغ (افتراضي: كامل الدين):`,String(Math.abs(net)));
    if(v===null)return false;
    const amt=parseFloat(String(v).replace(',','.'));
    if(isNaN(amt)||amt<=0)return toast('مبلغ غير صالح','error'),false;
    if(amt>Math.abs(net)+0.001){
        const over=amt-Math.abs(net);
        if(!confirm(`⚠️ المبلغ أكبر من الدين بـ${fmt(over,type==='دولار'?2:0)} ${unit} — سينقلب الرصيد للاتجاه المعاكس. متابعة؟`))return false;
    }
    if(net<0){ /* أنت الدافع: تحقّق السيولة */
        if(type==='دينار'&&B.دينار<amt-0.001)return toast(`⚠️ رصيد الدينار غير كافٍ (متاح: ${fmt(B.دينار,0)} دج)`,'error'),false;
        if(type==='دولار'&&B.دولار<amt-0.001)return toast('⚠️ رصيد السلعة غير كافٍ','error'),false;
    }
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE_CASH',
        {empOwner:(window._userRole==='employee'?_currentUser:undefined),c:_settleCustomer,type,net,amt},
        {op:{c:_settleCustomer,t:'تصفية',m:type,a:net>0?amt:-amt,_ts:Date.now(),dt:nowStr,partial:amt<Math.abs(net)-0.001,empOwner:(window._userRole==='employee'?_currentUser:undefined)}}
    );
    return true;
}
function _applySettle(type){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type===type).reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001)return false;
    if(type==='دينار'&&net<0&&B.دينار<Math.abs(net)-0.001)
        {toast(`⚠️ رصيد الدينار غير كافٍ للتصفية (متاح: ${fmt(B.دينار,0)} دج)`,'error');return false;}
    if(type==='دولار'&&net<0&&B.دولار<Math.abs(net)-0.001)
        {toast('⚠️ رصيد السلعة غير كافٍ للتصفية','error');return false;}
    if(type==='ذهب 730'&&net>0){const av=g730.reduce((s,b)=>s+(b.w||0),0);if(av<net-0.001){toast(`⚠️ مخزون 730 غير كافٍ للبيع (متاح: ${fmt(av,2)} غ)`,'error');return false;}}
    if(type==='ذهب 24' &&net>0){const av=g24.reduce((s,b)=>s+(b.w||0),0);if(av<net-0.001){toast(`⚠️ مخزون 24 غير كافٍ للبيع (متاح: ${fmt(av,2)} غ)`,'error');return false;}}
    let barsRemove=[],barUpdates=[];
    if(type==='ذهب 730'&&net>0){
        const r=_pickBarsToRemove('730',net);
        if(r.short>0.001){toast(`⚠️ لا توجد سبائك 705 كاملة بهذا الوزن — لا قصّ في مخزون 705 (عجز ${fmt(r.short,2)} غ)`,'error');return false;}
        barsRemove=r.barsRemove;barUpdates=r.barUpdates;
    }
    if(type==='ذهب 24' &&net>0){const r=_pickBarsToRemove('24',net);barsRemove=r.barsRemove;barUpdates=r.barUpdates;}
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE',
        {empOwner:(window._userRole==='employee'?_currentUser:undefined),c:_settleCustomer,type,net,barsRemove,barUpdates},
        {op:{c:_settleCustomer,t:'تصفية',m:type,a:net,_ts:Date.now(),dt:nowStr,empOwner:(window._userRole==='employee'?_currentUser:undefined)}}
    );
    return true;
}
window.settleOne=(type)=>{
    if(type==='ذهب 730'||type==='ذهب 24'){_openGoldSettleModal(type);return;}
    if(!_cashSettlePrompt(type))return;
    /* emitEvent داخل _applySettle يستدعي _reproject ← syncBal+updAll+save تلقائياً */
    _renderSettleRows();
    toast(`✅ تم تصفية ${_tDisp(type)} مع ${_settleCustomer}`);
};
window.settleAll=()=>{
    const types=['دينار','دولار','ذهب 730','ذهب 24'];
    let done=0;
    types.forEach(t=>{const ok=_applySettle(t);if(ok)done++;});
    /* emitEvent داخل _applySettle يستدعي _reproject ← syncBal+updAll+save تلقائياً */
    _renderSettleRows();
    if(done)toast(`✅ تم تصفية جميع أرصدة ${_settleCustomer}`);
    else toast('لا توجد أرصدة','info');
};

/* ═══════════ GOLD SETTLE WITH PRICE + INVOICE ═══════════ */
let _gsType='',_gsNet=0,_gsCustomer='',_gsForceBuy=false;

function _ensureGoldSettleModal(){
    if(document.getElementById('goldSettleModal'))return;
    const div=document.createElement('div');
    div.id='goldSettleModal';
    div.className='modal-overlay';
    div.innerHTML=`
    <div class="modal-box" style="max-width:340px">
        <div class="modal-header">
            <h3 id="gsmTitle" style="font-size:.95rem"></h3>
            <button class="close-btn" onclick="closeModal('goldSettleModal')">✕</button>
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.75rem">
            <div style="background:var(--card2);border-radius:8px;padding:.6rem;display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:.78rem;color:var(--t2)">إجمالي الدين</span>
                <strong id="gsmQty" style="color:var(--rd);font-size:1rem"></strong>
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">كمية التصفية (غ)</label>
                <input id="gsmPartialW" type="text" inputmode="decimal" dir="ltr" placeholder="0,000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this);_gsmCalc()" />
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">سعر الغرام (دج)</label>
                <input id="gsmPrice" type="text" inputmode="numeric" dir="ltr" placeholder="مثال: 12 500"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this);_gsmCalc()" />
            </div>
            <div id="gsmTotalBox" style="display:none;background:var(--card2);border-radius:8px;padding:.6rem;display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:.78rem;color:var(--t2)">المجموع</span>
                <strong id="gsmTotal" style="color:var(--g600);font-size:1rem"></strong>
            </div>
            <button class="bg" style="width:100%;padding:.75rem;font-size:.95rem" onclick="_gsmConfirm()">✅ تأكيد وحفظ الفاتورة</button>
        </div>
    </div>`;
    document.body.appendChild(div);
}

function _openGoldSettleModal(type,forceBuy){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type===type).reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001&&!forceBuy){toast('لا توجد أرصدة','info');return;}
    _ensureGoldSettleModal();
    _gsType=type; _gsNet=net; _gsCustomer=_settleCustomer; _gsForceBuy=!!forceBuy;
    const isBuy=forceBuy?true:(net<0);
    const icon=isBuy?'🛒':'💰';
    const action=isBuy?'شراء':'بيع';
    document.getElementById('gsmTitle').textContent=`${icon} ${action} ${_tDisp(type)} — ${_settleCustomer}`;
    document.getElementById('gsmQty').textContent=(forceBuy&&Math.abs(net)<0.001)?'شراء حر':fmt(Math.abs(net),3)+' غ';
    document.getElementById('gsmPartialW').value=(forceBuy&&Math.abs(net)<0.001)?'':Math.abs(net).toString().replace('.',',');
    document.getElementById('gsmPrice').value='';
    document.getElementById('gsmTotalBox').style.display='none';
    document.getElementById('goldSettleModal').classList.add('active');
    setTimeout(()=>document.getElementById('gsmPartialW').focus(),320);
}

window._gsmCalc=function(){
    const ppg=readNum('gsmPrice');
    const w=readNum('gsmPartialW')||0;
    const k=_gsType==='ذهب 24'?1000:730;
    const total=w*(k/730)*ppg;
    const box=document.getElementById('gsmTotalBox');
    if(ppg>0&&w>0){
        box.style.display='flex';
        document.getElementById('gsmTotal').textContent=fmt(total,0)+' دج';
        const net=_gsNet, isBuy=_gsForceBuy?true:(net<0);
        let prev=document.getElementById('gsmDirPreview');
        if(!prev){prev=document.createElement('div');prev.id='gsmDirPreview';prev.style.cssText='font-size:.72rem;line-height:1.7;background:var(--card2);border-radius:8px;padding:.55rem;margin-top:.1rem';box.parentNode.insertBefore(prev,box.nextSibling);}
        let cashTxt,gTxt;
        if(_gsForceBuy){
            cashTxt=`ستدين للزبون بـ <b>${fmt(total,0)} دج</b>`;
            gTxt=`الزبون سيدين لك <b>${fmt(w,3)} غ</b> ذهب`;
        }else{
            const goldNew=net>0?(net-w):(net+w);
            cashTxt=isBuy?`ستدين للزبون بـ <b>${fmt(total,0)} دج</b>`:`الزبون سيدين لك بـ <b>${fmt(total,0)} دج</b>`;
            gTxt=Math.abs(goldNew)<0.001?'رصيد الذهب: صفر':(goldNew>0?`الزبون سيدين لك <b>${fmt(Math.abs(goldNew),3)} غ</b> ذهب`:`ستدين للزبون <b>${fmt(Math.abs(goldNew),3)} غ</b> ذهب`);
        }
        prev.innerHTML=`💵 ${cashTxt}<br>👑 ${gTxt}`;
    }else{
        box.style.display='none';
        const prev=document.getElementById('gsmDirPreview'); if(prev)prev.innerHTML='';
    }
};

window._gsmConfirm=function(){
    const ppg=readNum('gsmPrice');
    if(!ppg||ppg<=0){toast('⚠️ أدخل سعر الغرام','error');return;}
    const w=readNum('gsmPartialW');
    if(!w||w<=0){toast('⚠️ أدخل كمية التصفية','error');return;}
    const type=_gsType, net=_gsNet, c=_gsCustomer;
    if(w<0.001){closeModal('goldSettleModal');return;}
    const isBuy=_gsForceBuy?true:(net<0);
    const k=type==='ذهب 24'?1000:730;
    const eq730=w*(k/730);
    const total=Math.round(eq730*ppg);
    const prevBal=getCustBal(c,'دينار');
    const iid='INV-'+uid();
    const cashTotal=_gsForceBuy?-total:(isBuy?-total:total); /* شراء حر: أنا مدين للزبون بالنقد (−) */
    const settledAmt=isBuy?-w:w;
    const remaining=parseFloat((Math.abs(net)-w).toFixed(4));
    const item={w,k,ppg,eq730,total,is1000:k===1000,sbt:type==='ذهب 24'?'24':'730'};
    const _inv={
        id:iid,c,t:isBuy?'buy':'sell',ps:'debt',
        dt:new Date().toLocaleDateString('fr-FR'),
        items:[item],tp:total,akhd:0,prevBal,
        note:_gsForceBuy?'شراء ذهب من الزبون':(remaining>0.001?`تصفية جزئية (باقٍ ${fmt(remaining,3)} غ)`:'تصفية ديون')
    };
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE_GSM',
        {c,type,net,isBuy,cashTotal,remaining,w,k,ppg,iid,freeBuy:_gsForceBuy},
        {invoice:_inv,op:{c,t:_gsForceBuy?'شراء':'تصفية',m:type,a:settledAmt,_ts:Date.now(),dt:nowStr,cashSettle:true,iid,cashTotal,partial:remaining>0.001}}
    );
    closeModal('goldSettleModal');
    _renderSettleRows();
    const msg=remaining>0.001
        ?`✅ تم تصفية ${fmt(w,3)} غ — الباقي: ${fmt(remaining,3)} غ`
        :`✅ تم تصفية ${_tDisp(type)} مع ${c} وحفظ الفاتورة`;
    toast(msg);
    /* تنزيل تلقائي مُلغى */
};

/* ═══════════ تسوية ذهب 730 بـ ذهب 24 (تحويل بالعيار) ═══════════ */
window.settle730With24=function(){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 730').reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001){toast('لا يوجد دين ذهب 730','info');return;}
    const w730=Math.abs(net);
    const avail24=g24.reduce((s,b)=>s+(b.w||0),0);
    _ensureSettle730Modal();
    document.getElementById('s730cName').textContent=_settleCustomer;
    document.getElementById('s730cDir').textContent=net>0?'تسالو':'يسالك';
    document.getElementById('s730cW730').textContent=fmt(w730,3)+' غ';
    document.getElementById('s730cAvail').textContent=fmt(avail24,2)+' غ';
    document.getElementById('s730cPartial').value=w730.toString().replace('.',',');
    _s730cCalcEquiv();
    document.getElementById('s730cModal').classList.add('active');
    setTimeout(()=>document.getElementById('s730cPartial').focus(),320);
};
function _ensureSettle730Modal(){
    if(document.getElementById('s730cModal'))return;
    const div=document.createElement('div');
    div.id='s730cModal';div.className='modal-overlay';
    div.innerHTML=`
    <div class="modal-box" style="max-width:320px">
        <div class="modal-header">
            <h3 style="font-size:.9rem">🔄 تسوية ذهب 730 بـ ذهب 24</h3>
            <button class="close-btn" onclick="closeModal('s730cModal')">✕</button>
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.65rem">
            <div style="background:var(--card2);border-radius:8px;padding:.75rem;display:grid;grid-template-columns:auto 1fr;gap:.45rem .9rem;font-size:.82rem;align-items:center">
                <span style="color:var(--t2)">الزبون</span><strong id="s730cName"></strong>
                <span style="color:var(--t2)">الاتجاه</span><span id="s730cDir" style="color:#f59e0b;font-weight:700"></span>
                <span style="color:var(--t2)">إجمالي دين 730</span><strong id="s730cW730" style="color:#ef4444"></strong>
                <span style="color:var(--t2)">متاح بمخزون 24</span><strong id="s730cAvail" style="color:#16a34a"></strong>
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">كمية التصفية (معيار 730)</label>
                <input id="s730cPartial" type="text" inputmode="decimal" dir="ltr" placeholder="0,000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this);_s730cCalcEquiv()" />
            </div>
            <div style="background:var(--card2);border-radius:8px;padding:.6rem;display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:.78rem;color:var(--t2)">مكافئ 24k يُخصم</span>
                <strong id="s730cEquiv" style="color:#d97706;font-size:1rem"></strong>
            </div>
            <div style="font-size:.74rem;color:var(--t3);text-align:center;line-height:1.5;background:rgba(217,119,6,.07);border-radius:6px;padding:.45rem">
                المكافئ = كمية التصفية × (730 ÷ 1000)<br>يُخصم من مخزون الـ24 والباقي يبقى ديناً
            </div>
            <button class="bg" style="width:100%;padding:.7rem;font-size:.93rem" onclick="_confirm730With24()">✅ تأكيد التسوية</button>
        </div>
    </div>`;
    document.body.appendChild(div);
}
window._s730cCalcEquiv=function(){
    const partial=readNum('s730cPartial')||0;
    const eq=parseFloat((partial*730/1000).toFixed(3));
    const el=document.getElementById('s730cEquiv');
    if(el) el.textContent=fmt(eq,3)+' غ';
};
window._confirm730With24=function(){
    const partial=readNum('s730cPartial');
    if(!partial||partial<=0){toast('⚠️ أدخل كمية التصفية','error');return;}
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 730').reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001){closeModal('s730cModal');return;}
    if(partial>Math.abs(net)+0.001){toast(`⚠️ الكمية أكبر من الدين (${fmt(Math.abs(net),3)} غ)`,'error');return;}
    const equiv24=parseFloat((partial*730/1000).toFixed(3));
    const avail24=g24.reduce((s,b)=>s+(b.w||0),0);
    if(avail24<equiv24-0.001){toast(`⚠️ مخزون الـ24 غير كافٍ — متاح: ${fmt(avail24,2)} غ — مطلوب: ${fmt(equiv24,3)} غ`,'error');return;}
    const {barsRemove,barUpdates}=_pickBarsToRemove('24',equiv24);
    const remaining=parseFloat((Math.abs(net)-partial).toFixed(4));
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE_730_24',
        {c:_settleCustomer,partial,net,equiv24,remaining,barsRemove,barUpdates},
        {op:{c:_settleCustomer,t:'تصفية',m:'ذهب 730',a:net>0?partial:-partial,_ts:Date.now(),dt:nowStr,crossKarat:true,paid24:equiv24,partial:remaining>0.001,empOwner:(window._userRole==='employee'?_currentUser:undefined)}}
    );
    closeModal('s730cModal');
    _renderSettleRows();
    const msg=remaining>0.001
        ?`✅ تم: ${fmt(partial,3)} غ 730 ← ${fmt(equiv24,3)} غ 24 — الباقي: ${fmt(remaining,3)} غ`
        :`✅ تم: ${fmt(partial,3)} غ 730 ← ${fmt(equiv24,3)} غ 24 خُصمت من المخزون`;
    toast(msg);
};

/* ═══════════ تسوية ذهب 24 من المخزون مباشرة ═══════════ */
window.settle24FromInv=function(){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 24').reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001){toast('لا يوجد دين ذهب 24','info');return;}
    const w=Math.abs(net);
    const avail24=g24.reduce((s,b)=>s+(b.w||0),0);
    const isGiving=net<0;
    _ensure24InvModal();
    document.getElementById('i24cName').textContent=_settleCustomer;
    document.getElementById('i24cW').textContent=fmt(w,3)+' غ';
    const _d24el=document.getElementById('i24cDir');
    _d24el.textContent=isGiving?'تعطيه ← يخرج من المخزون':'يعطيك ← يدخل المخزون';
    _d24el.style.color=isGiving?'#ef4444':'#16a34a';
    document.getElementById('i24cAvail').textContent=fmt(avail24,2)+' غ';
    document.getElementById('i24cPartial').value=w.toString().replace('.',',');
    document.getElementById('i24cModal').classList.add('active');
    setTimeout(()=>document.getElementById('i24cPartial').focus(),320);
};
function _ensure24InvModal(){
    if(document.getElementById('i24cModal'))return;
    const div=document.createElement('div');
    div.id='i24cModal';div.className='modal-overlay';
    div.innerHTML=`
    <div class="modal-box" style="max-width:320px">
        <div class="modal-header">
            <h3 style="font-size:.9rem">📦 تسوية ذهب 24 من المخزون</h3>
            <button class="close-btn" onclick="closeModal('i24cModal')">✕</button>
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.65rem">
            <div style="background:var(--card2);border-radius:8px;padding:.75rem;display:grid;grid-template-columns:auto 1fr;gap:.45rem .9rem;font-size:.82rem;align-items:center">
                <span style="color:var(--t2)">الزبون</span><strong id="i24cName"></strong>
                <span style="color:var(--t2)">إجمالي الدين</span><strong id="i24cW" style="color:#ef4444"></strong>
                <span style="color:var(--t2)">الاتجاه</span><strong id="i24cDir"></strong>
                <span style="color:var(--t2)">مخزون الـ24</span><strong id="i24cAvail" style="color:#16a34a"></strong>
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">كمية التصفية (غ)</label>
                <input id="i24cPartial" type="text" inputmode="decimal" dir="ltr" placeholder="0,000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this)" />
            </div>
            <div style="font-size:.74rem;color:var(--t3);text-align:center;line-height:1.5;background:rgba(59,130,246,.07);border-radius:6px;padding:.45rem">
                تسوية فيزيائية — يُعدَّل مخزون الـ24 والباقي يبقى ديناً
            </div>
            <button class="bg" style="width:100%;padding:.7rem;font-size:.93rem" onclick="_confirm24FromInv()">✅ تأكيد التسوية</button>
        </div>
    </div>`;
    document.body.appendChild(div);
}
window._confirm24FromInv=function(){
    const partial=readNum('i24cPartial');
    if(!partial||partial<=0){toast('⚠️ أدخل كمية التصفية','error');return;}
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 24').reduce((s,x)=>s+(x.a||0),0);
    if(Math.abs(net)<0.001){closeModal('i24cModal');return;}
    if(partial>Math.abs(net)+0.001){toast(`⚠️ الكمية أكبر من الدين (${fmt(Math.abs(net),3)} غ)`,'error');return;}
    const avail24=g24.reduce((s,b)=>s+(b.w||0),0);
    const isGiving=net<0;
    if(isGiving&&avail24<partial-0.001){toast(`⚠️ مخزون الـ24 غير كافٍ — متاح: ${fmt(avail24,2)} غ`,'error');return;}
    let barsRemove=[],barUpdates=[],barsAdd=[];
    const dt=new Date().toLocaleDateString('fr-FR');
    const dispBars={};
    if(isGiving){
        const r=_pickBarsToRemove('24',partial);
        barsRemove=r.barsRemove;barUpdates=r.barUpdates;
    }else{
        const bid=uid();
        barsAdd=[{id:bid,pool:'24',w:partial,k:1000}];
        dispBars[bid]={desc:`استلام من ${_settleCustomer}`,dt,src:'تصفية'};
    }
    const remaining=parseFloat((Math.abs(net)-partial).toFixed(4));
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE_24_INV',
        {empOwner:(window._userRole==='employee'?_currentUser:undefined),c:_settleCustomer,partial,net,remaining,isGiving,barsRemove,barUpdates,barsAdd},
        {bars:Object.keys(dispBars).length?dispBars:undefined,
         op:{c:_settleCustomer,t:'تصفية',m:'ذهب 24',a:net>0?partial:-partial,_ts:Date.now(),dt:nowStr,fromInv:true,partial:remaining>0.001}}
    );
    closeModal('i24cModal');
    _renderSettleRows();
    const msg=remaining>0.001
        ?`✅ تم: ${fmt(partial,3)} غ ${isGiving?'خُصمت':'أُضيفت'} — الباقي: ${fmt(remaining,3)} غ`
        :`✅ تم: ${fmt(partial,3)} غ ذهب 24 ${isGiving?'خُصمت من المخزون':'أُضيفت للمخزون'}`;
    toast(msg);
};

/* ═══════════ استلام ذهب 730 فيزيائي لتسوية الدين ═══════════ */
let _rs730Net=0;
window.receiveSettle730=function(){
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 730').reduce((s,x)=>s+(x.a||0),0);
    if(net<=0.001){toast('لا يوجد دين ذهب 730 للاستلام','info');return;}
    _rs730Net=net;
    _ensureReceive730Modal();
    document.getElementById('rs730cName').textContent=_settleCustomer;
    document.getElementById('rs730cDebt').textContent=fmt(net,3)+' غ (معيار 730)';
    document.getElementById('rs730Partial').value=net.toString().replace('.',',');
    document.getElementById('rs730Karat').value='730';
    _rs730CalcWeight();
    document.getElementById('rs730Modal').classList.add('active');
    setTimeout(()=>document.getElementById('rs730Partial').focus(),320);
};
function _ensureReceive730Modal(){
    if(document.getElementById('rs730Modal'))return;
    const div=document.createElement('div');
    div.id='rs730Modal';div.className='modal-overlay';
    div.innerHTML=`
    <div class="modal-box" style="max-width:340px">
        <div class="modal-header">
            <h3 style="font-size:.9rem">📥 استلام ذهب 730 (تسوية دين)</h3>
            <button class="close-btn" onclick="closeModal('rs730Modal')">✕</button>
        </div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.65rem">
            <div style="background:var(--card2);border-radius:8px;padding:.75rem;display:grid;grid-template-columns:auto 1fr;gap:.45rem .9rem;font-size:.82rem;align-items:center">
                <span style="color:var(--t2)">الزبون</span><strong id="rs730cName"></strong>
                <span style="color:var(--t2)">إجمالي الدين (معيار 730)</span><strong id="rs730cDebt" style="color:#ef4444"></strong>
                <span style="color:var(--t2)">الوزن الفعلي المطلوب</span><strong id="rs730cReqW" style="color:#16a34a"></strong>
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">كمية التصفية (معيار 730)</label>
                <input id="rs730Partial" type="text" inputmode="decimal" dir="ltr" placeholder="0,000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:right;box-sizing:border-box"
                    oninput="liveNum(this);_rs730CalcWeight()" />
            </div>
            <div>
                <label style="font-size:.78rem;color:var(--t2);display:block;margin-bottom:.3rem">عيار الذهب المُسلَّم</label>
                <input id="rs730Karat" type="number" inputmode="numeric" value="730" min="100" max="1000"
                    style="width:100%;padding:.65rem;border:1.5px solid var(--border);border-radius:8px;font-size:1rem;font-family:inherit;text-align:center;box-sizing:border-box"
                    oninput="_rs730CalcWeight()" />
            </div>
            <div style="font-size:.74rem;color:var(--t3);text-align:center;line-height:1.5;background:rgba(16,185,129,.07);border-radius:6px;padding:.45rem">
                الوزن = كمية التصفية × 730 ÷ عيار الذهب المُسلَّم<br>يُضاف للمخزون والباقي يبقى ديناً
            </div>
            <button class="bg" style="width:100%;padding:.7rem;font-size:.93rem" onclick="_confirmReceive730()">✅ تأكيد الاستلام</button>
        </div>
    </div>`;
    document.body.appendChild(div);
}
window._rs730CalcWeight=function(){
    const partial=readNum('rs730Partial')||_rs730Net;
    const k=parseFloat(document.getElementById('rs730Karat')?.value)||730;
    const reqW=parseFloat((partial*730/k).toFixed(3));
    const el=document.getElementById('rs730cReqW');
    if(el) el.textContent=fmt(reqW,3)+' غ (عيار '+k+')';
};
window._confirmReceive730=function(){
    const partial=readNum('rs730Partial');
    if(!partial||partial<=0){toast('⚠️ أدخل كمية التصفية','error');return;}
    const k=parseFloat(document.getElementById('rs730Karat').value)||0;
    if(!k||k<100||k>1000){toast('⚠️ عيار غير صالح','error');return;}
    const net=debts.filter(x=>x.c===_settleCustomer&&x.type==='ذهب 730').reduce((s,x)=>s+(x.a||0),0);
    if(net<=0.001){closeModal('rs730Modal');return;}
    if(partial>net+0.001){toast(`⚠️ الكمية أكبر من الدين (${fmt(net,3)} غ)`,'error');return;}
    const reqW=parseFloat((partial*730/k).toFixed(3));
    const bid=uid();
    const barsAdd=[{id:bid,pool:'730',w:reqW,k}];
    const dt=new Date().toLocaleDateString('fr-FR');
    const dispBars={};
    dispBars[bid]={desc:`استلام تصفية من ${_settleCustomer}`,dt,src:'تصفية'};
    const remaining=parseFloat((net-partial).toFixed(4));
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('SETTLE_730_REC',
        {c:_settleCustomer,partial,net,k,reqW,remaining,barsAdd},
        {bars:dispBars,op:{c:_settleCustomer,t:'تصفية',m:'ذهب 730',a:partial,_ts:Date.now(),dt:nowStr,receivePhysical:true,actualW:reqW,actualK:k,partial:remaining>0.001}}
    );
    closeModal('rs730Modal');
    _renderSettleRows();
    const msg=remaining>0.001
        ?`✅ استُلم ${fmt(reqW,3)} غ عيار ${k} — الباقي: ${fmt(remaining,3)} غ معيار 730`
        :`✅ استُلم ${fmt(reqW,3)} غ عيار ${k} من ${_settleCustomer} — أُضيف للمخزون`;
    toast(msg);
    return; /* ─── نهاية الكود الجديد ─── */
};

/* ═══════════ ARCHIVE ═══════════ */
/* 📅 تاريخ الفاتورة بصيغة YYYY-MM-DD (من _ts أو dt أو من الطابع الزمني في المعرّف) */
function _invISO(v){
    const p2=n=>String(n).padStart(2,'0');
    const fromTs=t=>{const d=new Date(t);return isNaN(d)?'':d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());};
    if(v._ts||v.ts)return fromTs(v._ts||v.ts);
    const m=String(v.dt||v.date||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m)return m[3]+'-'+p2(m[2])+'-'+p2(m[1]);
    const id=String(v.id||''), t=parseInt(id.slice(-8),36);
    if(t>1.5e12&&t<2.5e12)return fromTs(t);
    return '';
}
window._archSetDay=(iso)=>{const d=document.getElementById('archDay'),m=document.getElementById('archMonth');
    if(d)d.value=iso||''; if(iso&&m)m.value=''; renderArchive();};
window._archSetMonth=(ym)=>{const d=document.getElementById('archDay'),m=document.getElementById('archMonth');
    if(m)m.value=ym||''; if(ym&&d)d.value=''; renderArchive();};
window._archToday=()=>{const n=new Date();_archSetDay(n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'));};
window._archClearDate=()=>{_archSetDay('');_archSetMonth('');};
let _archiveFilter='gold', _archiveSub='all';
window.setArchiveFilter=(f)=>{ _archiveFilter=f; _archiveSub='all'; renderArchive(); };
window.setArchiveSub=(x)=>{ _archiveSub=x; renderArchive(); };
function _renderArchiveChips(){
    const bar=document.getElementById('archFilterBar'); if(!bar)return;
    /* 👤 الموظف: لاكاص فقط */
    const _isEmp=window._userRole==='employee';
    if(_isEmp)_archiveFilter='gold';
    const chips=_isEmp?[['gold','⚱️ لاكاص']]:[['gold','⚱️ لاكاص'],['doll','🛍️ سلعة'],['raf','🔥 رافيناج']];
    const st=(on,c)=>`white-space:nowrap;padding:.35rem .75rem;border-radius:999px;border:1.5px solid ${c};font-size:.76rem;font-weight:800;cursor:pointer;font-family:inherit;${on?`background:${c};color:#fff`:`background:transparent;color:${c}`}`;
    let h=`<div style="display:flex;gap:.4rem;width:100%">${chips.map(([k,l])=>`<button onclick="setArchiveFilter('${k}')" style="flex:1;${st(_archiveFilter===k,'var(--g600)')}">${l}</button>`).join('')}</div>`;
    if(_archiveFilter==='gold'||_archiveFilter==='doll'){
        const subs=[['all','📋 الكل','var(--g600)'],['buy','🟢 شراء','var(--gr)'],['sell','🔴 بيع','var(--rd)']];
        h+=`<div style="display:flex;gap:.4rem;width:100%;margin-top:.4rem">${subs.map(([k,l,c])=>`<button onclick="setArchiveSub('${k}')" style="flex:1;${st(_archiveSub===k,c)};padding:.25rem .5rem;font-size:.7rem">${l}</button>`).join('')}</div>`;
    }
    bar.style.flexDirection='column';
    bar.innerHTML=h;
}
function renderArchive(){
    const empty='<div style="text-align:center;padding:1.5rem;color:var(--t3);font-size:.8rem"><i class="fas fa-folder-open"></i> لا توجد سجلات</div>';
    /* 👤 عزل: الأدمين يرى فواتيره · الموظف يرى فواتيره (فواتير الموظفين لها لاقوبال) */
    const _me=window._currentUser, _isEmp=window._userRole==='employee';
    const _mine0=(v)=> _isEmp ? (v&&v.empOwner===_me) : (!(v&&v.empOwner));
    const _aDay=(document.getElementById('archDay')||{}).value||'', _aMon=(document.getElementById('archMonth')||{}).value||'';
    const _mineInv=(v)=>{ if(!_mine0(v))return false; if(!_aDay&&!_aMon)return true;
        const iso=_invISO(v); if(!iso)return false;
        return _aDay?iso===_aDay:iso.slice(0,7)===_aMon; };
    _renderArchiveChips();
    const F=_archiveFilter, sub=_archiveSub;
    const f=F==='gold'?(sub==='all'?'gold':sub):F==='doll'?(sub==='buy'?'dollBuy':sub==='sell'?'dollSell':'doll'):F;
    const _sec=(id,vis)=>{const e=document.getElementById(id);if(e)e.style.display=vis?'':'none';};
    _sec('archSec-gold', F==='gold');
    _sec('archSec-raf',  !_isEmp&&F==='raf');
    _sec('archSec-doll', !_isEmp&&F==='doll');
    /* فواتير الشراء/البيع */
    const _invMine=invoices.filter(_mineInv);
    const goldList=f==='buy'?_invMine.filter(i=>i.t==='buy'):f==='sell'?_invMine.filter(i=>i.t==='sell'):_invMine;
    document.getElementById('archiveCount').textContent=goldList.length;
    document.getElementById('archiveList').innerHTML=goldList.length?goldList.map(inv=>`
        <div class="saved-card">
            <div>
                <strong>${inv.c}</strong>
                <span style="color:${inv.t==='buy'?'var(--gr)':'var(--rd)'};font-weight:800;margin-right:.25rem">${inv.t==='buy'?'شراء':'بيع'}</span>
                <span style="color:var(--g600);font-weight:900">${fmt(inv.tp||0,0)} DZD</span>
                <small style="color:var(--t2);display:block">${inv.dt} · ${inv.ps==='full'?'💵 نقداً':'🔖 دين'} · ${(inv.items||[]).length} بند</small>
                ${(inv.by||inv.empOwner)?`<small style="color:var(--t3);font-style:italic;display:block;font-size:.62rem">✍️ ${inv.by||inv.empOwner}</small>`:''}
            </div>
            <div style="display:flex;gap:.3rem">
                <button class="btn-pdf" onclick="editInv('${inv.id}')" style="background:rgba(124,58,237,.12);color:#7c3aed" title="تعديل"><i class="fas fa-pen"></i></button>
                <button class="btn-pdf" onclick="viewDoc('inv','${inv.id}')" title="عرض"><i class="fas fa-eye"></i></button>
                <button class="btn-wa"  onclick="waInv('${inv.id}')"><i class="fab fa-whatsapp"></i></button>
                <button class="btndel" onclick="delInv('${inv.id}')"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>`).join(''):empty;
    /* أرشيف الرافيناج */
    const _rafArch=rafInvoices.filter(_mineInv);
    document.getElementById('rafArchiveCount').textContent=_rafArch.length;
    document.getElementById('rafArchiveList').innerHTML=_rafArch.length?_rafArch.map(r=>`
        <div class="saved-card">
            <div>
                <strong>${r.c}</strong>
                <span style="color:#c2410c;font-weight:800;margin-right:.25rem">🔥 رافيناج</span>
                <span style="color:var(--g600);font-weight:900">${fmt(r.sentW||0,2)} غ</span>
                <small style="color:var(--t2);display:block">${r.dt} · ${r.rows.length} قطعة · خالص: ${fmt(r.eq24||0,2)} غ</small>
            </div>
            <div style="display:flex;gap:.3rem">
                <button class="btn-pdf" onclick="editRafInv('${r.id}')" style="background:rgba(124,58,237,.12);color:#7c3aed" title="تعديل"><i class="fas fa-pen"></i></button>
                <button class="btn-pdf" onclick="viewDoc('raf','${r.id}')" title="عرض"><i class="fas fa-eye"></i></button>
                <button class="btn-wa"  onclick="waRaf('${r.id}')"><i class="fab fa-whatsapp"></i></button>
                <button class="btndel" onclick="delRaf('${r.id}')"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>`).join(''):empty;
    /* أرشيف الدولار */
    const _dollArch=dollInvoices.filter(_mineInv).filter(d=>f==='dollBuy'?!!d.isBuy:f==='dollSell'?!d.isBuy:true);
    document.getElementById('dollArchiveCount').textContent=_dollArch.length;
    document.getElementById('dollArchiveList').innerHTML=_dollArch.length?_dollArch.map(d=>`
        <div class="saved-card">
            <div>
                <strong>👤 ${d.c}</strong>
                <span style="color:${d.isBuy?'var(--gr)':'#0369a1'};font-weight:800;margin-right:.25rem">${_dollDispName(d)}</span>
                <span style="color:var(--g600);font-weight:900">${_dollDispAmt(d)}</span>
                ${d.fee?`<span style="color:var(--t2);font-weight:800;font-size:.7rem"> · أجرة ${fmt(d.fee,0)} دج</span>`:''}
                ${Array.isArray(d.items)&&d.items.length
                    ?d.items.map(it=>`<small style="color:var(--t2);display:block;font-size:.62rem">🛍️ ${it.n} · ⚖️ ${fmt(it.w||0,2)} غ · 🏷️ ${fmt(it.k||0,0)}${it.p?' · 💰 '+fmt(it.p,0)+' دج/غ = '+fmt(it.fv!=null?it.fv:(it.w*it.p),0)+' دج':''}</small>`).join('')
                    :''}
                ${d.rot?`<small style="color:#0d9488;display:block;font-size:.62rem;font-weight:800">♻️ روتور (مرتجع): ⚖️ ${fmt(d.rot.w,2)} غ · 🏷️ ${fmt(d.rot.k,0)}${d.rot.p?' · 💰 '+fmt(d.rot.p,0)+' دج/غ = '+fmt(d.rot.fv||0,0)+' دج':''}</small>`:''}
                ${d.cash?`<small style="color:#0369a1;display:block;font-size:.62rem;font-weight:800">💵 ${d.isBuy?'دفعت':'أخذت'} دينار: ${fmt(d.cash,0)} دج</small>`:''}
                ${d.kass&&d.kass.eq?`<small style="color:#0d9488;display:block;font-size:.62rem;font-weight:800">⚱️ ${d.isBuy?'دفعت':'أخذت'} لاكاص: ${d.kass.items.map(it=>fmt(it.w,2)+'غ/'+fmt(it.k,0)).join(' + ')} = ${fmt(d.kass.eq,2)} غ (705)</small>`:''}
                ${d.cashiCash&&(d.cashiCash.amt||0)>0.001?`<small style="color:#b45309;display:block;font-size:.62rem;font-weight:800">💵 كاصي بالصوارد: ${fmt(d.cashiCash.amt,0)} دج ÷ ${fmt(d.cashiCash.rate,0)} = ${fmt(d.cashiCash.eq,2)} غ (705)</small>`:''}
                ${d.cashiFee&&d.cashiFee.items&&(d.cashiFee.din||0)>0.001?`<small style="color:#7c3aed;display:block;font-size:.62rem;font-weight:800">⚱️ أجرة بالكاصي: ${d.cashiFee.items.map(it=>fmt(it.w,2)+'غ/'+fmt(it.k,0)+'×'+fmt(it.p,0)).join(' + ')} = ${fmt(d.cashiFee.din,0)} دج · ${fmt(d.cashiFee.eq,2)} غ (705)</small>`:''}
                ${d.liveKassi&&(d.liveKassi.w||0)>0.001?`<small style="color:#ea580c;display:block;font-size:.62rem;font-weight:800">🔥 كاصي حي: ${fmt(d.liveKassi.w,2)} غ خام (مؤقت 705)</small>`:''}
                ${(d.rot||d.cash||(d.kass&&d.kass.eq)||(d.cashiCash&&d.cashiCash.amt)||(d.cashiFee&&d.cashiFee.din)||(d.liveKassi&&d.liveKassi.w))?`<small style="color:var(--g600);display:block;font-size:.62rem;font-weight:900">= الصافي: ${fmt((d.a||0)-(d.rot?d.rot.eq||0:0)-(d.kass?d.kass.eq||0:0)-(d.cashiCash?d.cashiCash.eq||0:0)-(d.liveKassi?d.liveKassi.w||0:0),2)} غ (705) · ${fmt((d.fee||0)-(d.rot?d.rot.fv||0:0)-(d.cash||0)-(d.cashiFee?d.cashiFee.din||0:0),0)} دج</small>`:''}
                <small style="color:var(--t3);display:block;font-size:.58rem">${d.dt}</small>
                ${(d.by||d.empOwner)?`<small style="color:var(--t3);font-style:italic;display:block;font-size:.62rem">✍️ ${d.by||d.empOwner}</small>`:''}
            </div>
            <div style="display:flex;gap:.3rem">
                ${d.img?`<button class="btn-pdf" onclick="_viewGoodsImg('${d.img}')" style="background:rgba(59,130,246,.12);color:#2563eb" title="صورة السلعة">📷</button>`:''}
                <button class="btn-pdf" onclick="editDoll('${d.id}')" style="background:rgba(124,58,237,.12);color:#7c3aed" title="تعديل"><i class="fas fa-pen"></i></button>
                <button class="btn-pdf" onclick="viewDoc('doll','${d.id}')" title="عرض"><i class="fas fa-eye"></i></button>
                <button class="btn-wa"  onclick="waDoll('${d.id}')"><i class="fab fa-whatsapp"></i></button>
                <button class="btndel" onclick="delDoll('${d.id}')"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>`).join(''):empty;
    /* أرشيف دبي — القسم محذوف من الواجهة، حراسة فقط */
    const _dubCntEl=document.getElementById('dubaiArchiveCount');
    const _dubListEl=document.getElementById('dubaiArchiveList');
    if(_dubCntEl)_dubCntEl.textContent=dubaiInvoices.length;
    if(_dubListEl)_dubListEl.innerHTML=dubaiInvoices.length?dubaiInvoices.map(d=>`
        <div class="saved-card">
            <div>
                <strong>${d.c}</strong>
                <span style="color:#0f766e;font-weight:800;margin-right:.25rem">🏙️ دبي</span>
                <span style="color:var(--g600);font-weight:900">${fmt(d.usd||0,2)} $</span>
                <small style="color:var(--t2);display:block">${d.dt} · ${fmt(d.w||0,2)} غ · شاشة ${fmt(d.sp||0,2)}${d.disc?' · خصم '+fmt(d.disc,2):''}</small>
                ${_dubPGLine(d)}
            </div>
            <div style="display:flex;gap:.3rem">
                <button class="btn-pdf" onclick="editDubInv('${d.id}')" style="background:rgba(124,58,237,.12);color:#7c3aed" title="تعديل"><i class="fas fa-pen"></i></button>
                <button class="btn-pdf" onclick="viewDoc('dubai','${d.id}')" title="عرض"><i class="fas fa-eye"></i></button>
                <button class="btn-wa"  onclick="waDubai('${d.id}')"><i class="fab fa-whatsapp"></i></button>
                <button class="btndel" onclick="delDubai('${d.id}')"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>`).join(''):empty;
    /* طبّق بحث الاسم بعد كل رسم (يبقى الفلتر ثابتاً) */
    try{const i=document.getElementById('archSearch');if(i)window._archQ=i.value;_applyArchSearch();}catch(e){}
}
/* فتح واتساب — whatsapp:// يعبر WebView مباشرة لنظام أندرويد */
function _waOpen(){
    const isMobile=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    if(isMobile){ window.location.href='whatsapp://send'; }
    else { window.open('https://web.whatsapp.com','_blank'); }
}

/* ══ بطاقة المشاركة — مستقلة كلياً، تحل مشكلة user gesture مع html2pdf ══ */
let _pendingBlob=null, _pendingFname='', _pendingTitle='';

function _closeShareCard(){
    const ov=document.getElementById('_waShareOv');
    if(!ov)return;
    ov.style.opacity='0';
    setTimeout(()=>{if(ov.parentNode)ov.parentNode.removeChild(ov);},260);
}

window._doWaShare=async function(){
    if(!_pendingBlob)return;
    const blob=_pendingBlob, fname=_pendingFname, title=_pendingTitle;
    _pendingBlob=null;
    _closeShareCard();
    const file=new File([blob],fname,{type:'application/pdf'});
    /* جوال يدعم Web Share API مع ملفات */
    if(navigator.canShare&&navigator.canShare({files:[file]})){
        try{ await navigator.share({files:[file],title}); return; }
        catch(e){ if(e.name==='AbortError')return; }
    }
    /* Fallback: تنزيل ثم فتح واتساب تلقائياً */
    const u=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download=fname;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),3000);
    toast('📥 تم تنزيل PDF — سيُفتح واتساب لإرساله','info');
    /* افتح واتساب بعد لحظة حتى يكتمل التنزيل */
    setTimeout(()=>{
        const isMob=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
        if(isMob) window.location.href='whatsapp://send';
        else window.open('https://web.whatsapp.com','_blank');
    },1800);
};

window._doDownload=function(){
    if(!_pendingBlob)return;
    const blob=_pendingBlob,fname=_pendingFname;
    _pendingBlob=null;_closeShareCard();
    const u=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download=fname;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),3000);
    toast('📥 تم تنزيل PDF','info');
};

window._closeWaCard=function(){_pendingBlob=null;_closeShareCard();};

function _showShareCard(blob,fname,title){
    _pendingBlob=blob;_pendingFname=fname;_pendingTitle=title;
    /* أزل أي بطاقة سابقة */
    const old=document.getElementById('_waShareOv');
    if(old&&old.parentNode)old.parentNode.removeChild(old);

    const ov=document.createElement('div');
    ov.id='_waShareOv';
    Object.assign(ov.style,{
        position:'fixed',inset:'0',zIndex:'2147483647',
        background:'rgba(0,0,0,.6)',display:'flex',
        alignItems:'center',justifyContent:'center',
        padding:'1rem',opacity:'0',transition:'opacity .22s',
        fontFamily:'Tajawal,sans-serif',direction:'rtl'
    });
    const isMob=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const hasNativeShare=!!(navigator.canShare);
    ov.innerHTML=`
    <div style="background:var(--card,#fff);border-radius:16px;padding:1.4rem 1.3rem;
                max-width:320px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.35);
                border:1px solid var(--border,#e2e8f0)">
        <div style="font-weight:900;font-size:1rem;color:var(--g400,#f59e0b);
                    text-align:center;margin-bottom:1rem">📄 ${title}</div>
        <div style="display:flex;flex-direction:column;gap:.6rem">
            ${hasNativeShare?`
            <button onclick="window._doWaShare()"
                style="padding:.75rem;border-radius:10px;border:none;cursor:pointer;
                       background:#25d366;color:#fff;font-size:.95rem;font-weight:900;
                       font-family:Tajawal,sans-serif;display:flex;align-items:center;
                       justify-content:center;gap:.4rem">
                <i class="fab fa-whatsapp"></i> إرسال مباشر
            </button>`:''}
            <button onclick="window._doDownload()"
                style="padding:.75rem;border-radius:10px;border:none;cursor:pointer;
                       background:#128c7e;color:#fff;font-size:.95rem;font-weight:900;
                       font-family:Tajawal,sans-serif;display:flex;align-items:center;
                       justify-content:center;gap:.4rem">
                📥 تنزيل PDF
            </button>
            <button onclick="window._doDownload();setTimeout(()=>{const m=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);if(m)window.location.href='whatsapp://send';else window.open('https://web.whatsapp.com','_blank');},1800)"
                style="padding:.7rem;border-radius:10px;border:1px solid #25d366;
                       cursor:pointer;background:#fff;color:#25d366;font-size:.9rem;
                       font-weight:900;font-family:Tajawal,sans-serif;text-decoration:none;
                       display:flex;align-items:center;justify-content:center;gap:.4rem;
                       text-align:center;border:none">
                <i class="fab fa-whatsapp"></i> تنزيل وفتح واتساب
            </button>
            <button onclick="window._closeWaCard()"
                style="padding:.5rem;border-radius:10px;border:none;cursor:pointer;
                       background:rgba(239,68,68,.12);color:#ef4444;
                       font-size:.82rem;font-weight:700;font-family:Tajawal,sans-serif">
                إغلاق
            </button>
        </div>
    </div>`;
    ov.addEventListener('click',e=>{if(e.target===ov)window._closeWaCard();});
    document.body.appendChild(ov);
    requestAnimationFrame(()=>ov.style.opacity='1');
}
window.waInv=(id)=>{
    const inv=invoices.find(i=>i.id===id);if(!inv)return;
    const fname=`فاتورة_${inv.c}_${inv.dt}.pdf`;
    toast('⏳ جارٍ تحضير PDF…','info');
    html2pdf().set(pdfOpts(inv)).from(buildInvHtml(inv)).outputPdf('blob')
        .then(blob=>{ _showShareCard(blob,fname,`فاتورة ${inv.c}`); })
        .catch(e=>toast('❌ خطأ في توليد PDF: '+(e&&e.message||e),'error'));
};
/* delInv مُعرَّفة في invoice.js */
/* علامة مائية (لوغو) باسم المستخدم الحالي — مشتركة لكل الفواتير */
function _wmText(){ return ((typeof _currentUser!=='undefined'&&_currentUser)?_currentUser:(localStorage.getItem('gp12_user')||sessionStorage.getItem('gp12_user')||'')).toString(); }
function _wmLayer(){
    const u=_wmText(); if(!u) return '';
    const row=(u+' • ').repeat(4);
    const line=`<div style="transform:rotate(-26deg);white-space:nowrap;text-align:center;font-size:42px;font-weight:900;color:#d4af37;opacity:.07;letter-spacing:2px;margin:22px 0">${row}</div>`;
    return `<div style="position:absolute;top:0;left:0;right:0;bottom:0;z-index:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden">${line+line+line}</div>`;
}

function buildInvHtml(inv){
    const taken=inv.akhd!=null?inv.akhd:(inv.ps==='full'?inv.tp:0);
    /* prevBal محفوظ عند الإنشاء — إن غاب (فواتير قديمة) يُعامَل صفراً */
    const prevBal=inv.prevBal!=null?inv.prevBal:0;
    const isBuy=inv.t==='buy';
    /* بيع: prevBal يُضاف (الزبون مدين بأكثر) — شراء: prevBal يُطرح (يُقاصّ دينه) */
    const finalTotal=isBuy?(inv.tp-prevBal-taken):(inv.tp+prevBal-taken);
    const isPaid=inv.ps==='full';
    const typeLabel=isBuy?'شراء':'بيع';
    const paidLabel=isPaid?'خالص':'غير خالص';
    const _wm=((typeof _currentUser!=='undefined'&&_currentUser)?_currentUser:(localStorage.getItem('gp12_user')||sessionStorage.getItem('gp12_user')||'')).toString();
    const _wmRow=_wm?(_wm+' • ').repeat(4):'';
    const _wmLine=`<div style="transform:rotate(-26deg);white-space:nowrap;text-align:center;font-size:44px;font-weight:900;color:#d4af37;opacity:.07;letter-spacing:2px;margin:22px 0">${_wmRow}</div>`;
    return`<div style="position:relative;overflow:hidden;padding:8px 10px;font-family:'Tajawal',Arial,sans-serif;direction:rtl;max-width:540px;margin:auto;font-size:13px">
        <!-- علامة مائية (لوقو) باسم المستخدم خلف الفاتورة -->
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;z-index:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden">
            ${_wm?_wmLine+_wmLine+_wmLine:''}
        </div>
        <div style="position:relative;z-index:1">
        <!-- ترويسة: نوع الفاتورة + اسم الزبون + حالة الدفع -->
        <div style="display:flex;justify-content:space-between;align-items:stretch;margin-bottom:7px;gap:5px">
            <span style="background:#dc2626;color:#fff;padding:5px 10px;font-weight:900;font-size:13px;border-radius:5px;display:flex;align-items:center">${paidLabel}</span>
            <span style="flex:1;background:#f8f8f8;border:1px solid #ccc;color:#1a1a1a;padding:5px 10px;font-weight:900;font-size:16px;border-radius:5px;display:flex;align-items:center;justify-content:center">${inv.c}</span>
            <span style="background:#dc2626;color:#fff;padding:5px 10px;font-weight:900;font-size:13px;border-radius:5px;display:flex;align-items:center">${typeLabel}</span>
        </div>
        <div style="text-align:center;font-size:11px;color:#999;font-style:italic;margin:-3px 0 6px">✍️ ${inv.by||inv.empOwner||(window._currentUser||'')}</div>
        <!-- رقم الفاتورة والتاريخ — RTL: التاريخ يسار، الرقم يمين -->
        <div style="display:flex;justify-content:space-between;margin-bottom:7px;font-size:11px;color:#333;border-bottom:1px solid #ddd;padding-bottom:5px">
            <span>التاريخ: <strong>${inv.dt}</strong></span>
            <span>رقم: <strong>${inv.id.replace('INV-','')}</strong></span>
        </div>
        <!-- جدول البنود — RTL: الميزان يمين، المجموع يسار -->
        <table style="width:100%;border-collapse:collapse;table-layout:fixed">
            <thead>
                <tr style="background:#1a1a1a;color:#fff;font-weight:800;font-size:11px;text-align:center">
                    <th style="padding:5px 3px;border:1px solid #555;width:22%">الميزان</th>
                    <th style="padding:5px 3px;border:1px solid #555;width:12%">القيراط</th>
                    <th style="padding:5px 3px;border:1px solid #555;width:18%">ال730</th>
                    <th style="padding:5px 3px;border:1px solid #555;width:20%">السعر</th>
                    <th style="padding:5px 3px;border:1px solid #555;width:28%">المجموع</th>
                </tr>
            </thead>
            <tbody>
                ${(inv.items||[]).map((b,idx)=>`<tr style="text-align:center;background:${idx%2?'#fff':'#fafafa'}">
                    <td style="border:1px solid #bbb;padding:5px 3px;font-size:13px;font-weight:700">${fmt(b.w||0,2)}</td>
                    <td style="border:1px solid #bbb;padding:5px 3px;font-size:12px">${b.k||0}</td>
                    <td style="border:1px solid #bbb;padding:5px 3px;font-size:13px;font-weight:700">${fmt(b.eq730||0,2)}</td>
                    <td style="border:1px solid #bbb;padding:5px 3px;font-size:12px">${fmt(b.ppg||0,0)}</td>
                    <td style="border:1px solid #bbb;padding:5px 3px;font-weight:900;font-size:15px">${fmt(b.total||0,0)}</td>
                </tr>`).join('')}
                <tr style="background:#e5e5e5;text-align:center;font-weight:900">
                    <td style="border:1px solid #999;padding:6px 3px;font-size:14px">${fmt(inv.items.reduce((s,b)=>s+(b.w||0),0),2)}</td>
                    <td style="border:1px solid #999;padding:6px 3px;font-size:12px">—</td>
                    <td style="border:1px solid #999;padding:6px 3px;font-size:14px">${fmt(inv.items.reduce((s,b)=>s+(b.eq730||0),0),2)}</td>
                    <td style="border:1px solid #999;padding:6px 3px;font-size:12px">—</td>
                    <td style="border:1px solid #999;padding:6px 3px;font-size:16px">${fmt(inv.tp||0,0)}</td>
                </tr>
            </tbody>
        </table>
        <!-- الرصيد والمجموع النهائي -->
        <div style="margin-top:8px;border:1px solid #bbb;border-radius:4px;overflow:hidden">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid #ddd;font-size:13px">
                <span style="color:#555">الرصيد السابق:</span>
                <span style="font-size:15px;font-weight:800">${fmt(prevBal,0)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid #ddd;font-size:13px">
                <span style="color:#555">أخذ:</span>
                <span style="font-size:15px;font-weight:800">${fmt(taken,0)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#1a1a1a;color:#fff">
                <span style="font-size:13px">المجموع النهائي:</span>
                <span style="font-size:18px;font-weight:900">${fmt(finalTotal,0)}</span>
            </div>
        </div>
        <div style="text-align:center;margin-top:10px;font-size:11px;color:#888">
            توقيع: ___________________________
        </div>
        </div>
    </div>`;
}
function pdfOpts(inv){
    return{margin:4,filename:`فاتورة_${inv.c}_${inv.dt}.pdf`,image:{type:'jpeg',quality:.98},html2canvas:{scale:2},jsPDF:{unit:'mm',format:'a5',orientation:'portrait'}};
}
/* ═══════════ قفل الفواتير PDF بتشفير AES-256 حقيقي (ملف .gpdf) ═══════════ */
function _waToU8(wa){ const w=wa.words,s=wa.sigBytes,u=new Uint8Array(s); for(let i=0;i<s;i++)u[i]=(w[i>>>2]>>>(24-(i%4)*8))&0xff; return u; }
function _dlBlob(blob,name){ const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(url),2000); }
/* يشفّر بايتات الـ PDF بـ AES-256 (مفتاح PBKDF2 من المستخدم+كلمة المرور) ويحفظها كـ .gpdf */
function _savePdfLocked(blob,filename){
    if(typeof _encKey==='undefined'||!_encKey){ _dlBlob(blob,filename); toast('⚠️ حُفظت بدون قفل — سجّل الدخول لتفعيل التشفير','error'); return; }
    const fr=new FileReader();
    fr.onload=()=>{
        try{
            const wa=CryptoJS.lib.WordArray.create(fr.result);
            const salt=CryptoJS.lib.WordArray.random(16), iv=CryptoJS.lib.WordArray.random(16);
            const key=CryptoJS.PBKDF2(_backupKey(),salt,{keySize:256/32,iterations:100000,hasher:CryptoJS.algo.SHA256});
            const ct=CryptoJS.AES.encrypt(wa,key,{iv:iv}).toString();
            const out=JSON.stringify({_gpdf:1,kdf:'PBKDF2-SHA256',iter:100000,_user:_currentUser,name:filename,
                salt:salt.toString(CryptoJS.enc.Hex),iv:iv.toString(CryptoJS.enc.Hex),blob:ct});
            _dlBlob(new Blob([out],{type:'application/octet-stream'}), filename.replace(/\.pdf$/i,'')+'.gpdf');
            toast('🔒 حُفظت الفاتورة مشفّرة AES-256','info');
        }catch(e){ toast('⚠️ فشل التشفير','error'); }
    };
    fr.readAsArrayBuffer(blob);
}
/* يولّد PDF من HTML ثم يحفظه مقفلاً (AES-256) */
function _makeLockedPdf(opts,html){
    toast('🔒 جاري التشفير...','info');
    html2pdf().set(opts).from(html).outputPdf('blob')
        .then(b=>_savePdfLocked(b,opts.filename||'فاتورة.pdf'))
        .catch(e=>toast('❌ خطأ في توليد PDF','error'));
}
/* فتح فاتورة مقفلة (.gpdf): يفكّ بمفتاح المستخدم النشط ويعرض الـ PDF */
let _pendingGpdf=null;
/* يفكّ نصّ ملف .gpdf ويعرض الـ PDF. إن لم يكن المستخدم داخلاً بعد، يخزّنه لما بعد الدخول */
function _openGpdfText(text){
    let p=null; try{p=JSON.parse(text);}catch(_){p=null;}
    if(!p||!p._gpdf||!p.blob){ toast('⚠️ ملف غير صالح','error'); return; }
    if(typeof _encKey==='undefined'||!_encKey){
        _pendingGpdf=text;
        toast('🔑 سجّل الدخول لفتح الفاتورة المقفلة','info');
        return;
    }
    toast('🔓 جاري فك القفل...','info');
    setTimeout(()=>{
        try{
            const salt=CryptoJS.enc.Hex.parse(p.salt), iv=CryptoJS.enc.Hex.parse(p.iv);
            const key=CryptoJS.PBKDF2(_backupKey(),salt,{keySize:256/32,iterations:p.iter||100000,hasher:CryptoJS.algo.SHA256});
            const dec=CryptoJS.AES.decrypt(p.blob,key,{iv:iv});
            const u8=_waToU8(dec);
            if(u8.length<4||u8[0]!==0x25||u8[1]!==0x50||u8[2]!==0x44||u8[3]!==0x46){ toast('🚫 فشل الفتح — كلمة المرور خاطئة أو الملف لا يخصّك','error'); return; }
            const pblob=new Blob([u8],{type:'application/pdf'});
            const url=URL.createObjectURL(pblob);
            const w=window.open(url,'_blank');
            if(!w) _dlBlob(pblob,(p.name||'فاتورة.pdf'));
            setTimeout(()=>URL.revokeObjectURL(url),60000);
            toast('✅ تم فك القفل','info');
        }catch(_){ toast('🚫 فشل الفتح — كلمة المرور خاطئة أو الملف تالف','error'); }
    },50);
}
window._processPendingGpdf=()=>{ if(_pendingGpdf){ const t=_pendingGpdf; _pendingGpdf=null; _openGpdfText(t); } };
window.openLockedPdf=(e)=>{
    const file=e.target.files[0]; if(!file)return; e.target.value='';
    const fr=new FileReader();
    fr.onload=ev=>_openGpdfText(ev.target.result);
    fr.readAsText(file);
};
/* استقبال ملفّات .gpdf المفتوحة عبر «الفتح بواسطة» (File Handling API) */
if('launchQueue' in window && 'setConsumer' in window.launchQueue){
    try{
        window.launchQueue.setConsumer(async (lp)=>{
            if(!lp||!lp.files||!lp.files.length)return;
            try{ const f=await lp.files[0].getFile(); _openGpdfText(await f.text()); }catch(e){}
        });
    }catch(e){}
}
window.printInv=(id)=>{
    const inv=invoices.find(i=>i.id===id);if(!inv)return;
    _makeLockedPdf(pdfOpts(inv),buildInvHtml(inv));
};


/* ═══ PDF الدولار ═══ */
function buildDollHtml(d,custView){
    /* custView=true → الفاتورة من منظور الزبون (كل الاتجاهات معكوسة) */
    const lbl=custView?(d.isBuy?'بعت للمحل':'اشتريت من المحل'):(d.isBuy?'شراء سلعة':'بيع سلعة');
    const col=d.isBuy?'#16a34a':'#0369a1';
    /* لاكاص: المحل يأخذه عند البيع ويدفعه عند الشراء — والزبون بالعكس */
    const kassLbl=custView?(d.isBuy?'أخذ لاكاص':'دفع لاكاص'):(d.isBuy?'دفع لاكاص':'أخذ لاكاص');
    const cashLbl=custView?(d.isBuy?'أخذت دينار':'دفعت دينار'):(d.isBuy?'دفعت دينار':'أخذت دينار');
    const cashiCashLbl=custView?(d.isBuy?'قبض كاصي بالصوارد':'دفع كاصي بالصوارد'):(d.isBuy?'دفع كاصي بالصوارد':'قبض كاصي بالصوارد');
    const cashiFeeLbl='أجرة بالكاصي';
    /* 🛍️ السلع الفعلية فقط (وزن > 0) — مع توافق الصيغة القديمة */
    let items=Array.isArray(d.items)?d.items.filter(it=>(it.w||0)>0.001):[];
    if(!items.length && (d.gw||0)>0.001) items=[{n:d.c,w:d.gw,k:d.gk||0,p:d.a||0}];
    const hasTable = items.length>0 || !!d.rot;   /* أظهر جدول السلع فقط إن وُجدت سلعة أو روتور */
    const rows=items.map(it=>{
        const fv=it.fv!=null?it.fv:((it.w||0)*(it.p||0));
        return`<tr>
            <td style="padding:5px;border:1px solid #bbb;font-weight:800">${it.n||'—'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">${it.w?fmt(it.w,2)+' غ':'—'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">${it.k?fmt(it.k,0):'—'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">${it.p?fmt(it.p,0)+' دج/غ':'—'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:left;font-weight:800">${fmt(fv,0)} دج</td>
        </tr>`;}).join('')
        +(d.rot?(Array.isArray(d.rot.items)&&d.rot.items.length?d.rot.items:[d.rot]).map(r=>`<tr style="background:#f0fdfa">
            <td style="padding:5px;border:1px solid #bbb;font-weight:900;color:#0d9488">♻️ روتور${r.n?' · '+r.n:' (مرتجع)'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">− ${fmt(r.w,2)} غ</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">${fmt(r.k,0)}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:center">${r.p?fmt(r.p,0)+' دج/غ':'—'}</td>
            <td style="padding:5px;border:1px solid #bbb;text-align:left;font-weight:800">− ${fmt(r.fv||0,0)} دج</td>
        </tr>`).join(''):'');
    return`<div style="position:relative;overflow:hidden;padding:12px;font-family:Tajawal,sans-serif;direction:rtl;max-width:480px;margin:auto">
        ${_wmLayer()}
        <div style="position:relative;z-index:1">
        <div style="text-align:center;border-bottom:2px solid ${col};padding-bottom:8px;margin-bottom:10px">
            <div style="font-size:19px;font-weight:900;color:${col}">🛍️ ${lbl}</div>
            <div style="font-size:13px;color:#555">👤 ${d.c} — ${d.dt}</div>
            <div style="font-size:11px;color:#999;font-style:italic;margin-top:2px">✍️ ${d.by||d.empOwner||(window._currentUser||'')}</div>
        </div>
        ${hasTable?`<table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead><tr style="background:#f3f3f3">
                <th style="padding:5px;border:1px solid #bbb">السلعة</th>
                <th style="padding:5px;border:1px solid #bbb">الوزن</th>
                <th style="padding:5px;border:1px solid #bbb">العيار</th>
                <th style="padding:5px;border:1px solid #bbb">أجرة/غ</th>
                <th style="padding:5px;border:1px solid #bbb">المجموع</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>`:''}
        ${d.kass&&d.kass.eq?(()=>{
            /* ⚱️ جدول لاكاص — مثل جدول السلع: كل سبيكة بوزنها وعيارها ومكافئها */
            const kItems=(Array.isArray(d.kass.items)?d.kass.items:[]).filter(it=>(it.w||0)>0.001);
            const kRows=kItems.map((it,i)=>{
                const eq=(Number(it.w)||0)*(Number(it.k)||705)/705;
                return`<tr>
                    <td style="padding:5px;border:1px solid #99d5cc;text-align:center;font-weight:800">${i+1}</td>
                    <td style="padding:5px;border:1px solid #99d5cc;text-align:center">${fmt(it.w,2)} غ</td>
                    <td style="padding:5px;border:1px solid #99d5cc;text-align:center">${fmt(it.k,0)}</td>
                    <td style="padding:5px;border:1px solid #99d5cc;text-align:left;font-weight:800">${fmt(eq,2)} غ</td>
                </tr>`;}).join('');
            return`<div style="margin-top:10px;font-size:13px;font-weight:900;color:#0d9488">⚱️ ${kassLbl}</div>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:4px">
                <thead><tr style="background:#e6f7f4;color:#0f766e">
                    <th style="padding:5px;border:1px solid #99d5cc">#</th>
                    <th style="padding:5px;border:1px solid #99d5cc">الوزن</th>
                    <th style="padding:5px;border:1px solid #99d5cc">العيار</th>
                    <th style="padding:5px;border:1px solid #99d5cc">المكافئ (705)</th>
                </tr></thead>
                <tbody>${kRows}</tbody>
                <tfoot><tr style="background:#f0fdfa;font-weight:900;color:#0f766e">
                    <td colspan="3" style="padding:5px;border:1px solid #99d5cc;text-align:center">مجموع المكافئ (705)</td>
                    <td style="padding:5px;border:1px solid #99d5cc;text-align:left">− ${fmt(d.kass.eq,2)} غ</td>
                </tr></tfoot>
            </table>`;})():''}
        ${d.cash?`<div style="margin-top:10px;font-size:13px;font-weight:900;color:#0369a1">💵 ${cashLbl}</div>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:4px">
                <thead><tr style="background:#e0f2fe;color:#0369a1"><th style="padding:5px;border:1px solid #7dd3fc">البيان</th><th style="padding:5px;border:1px solid #7dd3fc">المبلغ</th></tr></thead>
                <tbody><tr><td style="padding:5px;border:1px solid #7dd3fc;text-align:center">${cashLbl}</td><td style="padding:5px;border:1px solid #7dd3fc;text-align:left;font-weight:800">− ${fmt(d.cash,0)} دج</td></tr></tbody>
            </table>`:''}
        ${(()=>{
            /* 🧾 أقسام مكوّنات الفاتورة بجداول صغيرة متناسقة (كاصي بالصوارد · أجرة بالكاصي · كاصي حي) */
            const T=(title,c,bg,brd,heads,rows,foot)=>`<div style="margin-top:10px;font-size:13px;font-weight:900;color:${c}">${title}</div>
                <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:4px">
                    <thead><tr style="background:${bg};color:${c}">${heads.map(h=>`<th style="padding:5px;border:1px solid ${brd}">${h}</th>`).join('')}</tr></thead>
                    <tbody>${rows.map(r=>`<tr>${r.map((v,i)=>`<td style="padding:5px;border:1px solid ${brd};text-align:${i===r.length-1?'left':'center'};${i===r.length-1?'font-weight:800':''}">${v}</td>`).join('')}</tr>`).join('')}</tbody>
                    ${foot?`<tfoot><tr style="background:${bg};font-weight:900;color:${c}"><td colspan="${heads.length-foot.length+1}" style="padding:5px;border:1px solid ${brd};text-align:center">${foot[0]}</td>${foot.slice(1).map((v,i,a)=>`<td style="padding:5px;border:1px solid ${brd};text-align:${i===a.length-1?'left':'center'}">${v}</td>`).join('')}</tr></tfoot>`:''}
                </table>`;
            let out='';
            /* 💵 كاصي بالصوارد: المبلغ ÷ السعر = المكافئ */
            if(d.cashiCash&&(d.cashiCash.amt||0)>0.001){
                out+=T(`💵 ${cashiCashLbl}`,'#b45309','#fef3c7','#f5d08a',
                    ['المبلغ','السعر (دج/غ)','المكافئ (705)'],
                    [[`${fmt(d.cashiCash.amt,0)} دج`,fmt(d.cashiCash.rate,0),`− ${fmt(d.cashiCash.eq,2)} غ`]],null);
            }
            /* ⚱️ أجرة بالكاصي: سبائك بوزنها وعيارها + قيمة الأجرة بالدينار */
            if(d.cashiFee&&(d.cashiFee.din||0)>0.001){
                const fi=(Array.isArray(d.cashiFee.items)?d.cashiFee.items:[]).filter(it=>(it.w||0)>0.001);
                const feq=d.cashiFee.eq||fi.reduce((s,it)=>s+(Number(it.w)||0)*(Number(it.k)||705)/705,0);
                out+=T(`⚱️ ${cashiFeeLbl}`,'#7c3aed','#f3e8ff','#d8b4fe',
                    ['#','الوزن','العيار','المكافئ (705)','السعر (دج/غ)','القيمة'],
                    fi.map((it,i)=>{const e=(Number(it.w)||0)*(Number(it.k)||705)/705, pr=Number(it.p)||0;
                        return [i+1,`${fmt(it.w,2)} غ`,fmt(it.k,0),`${fmt(e,2)} غ`,pr>0?fmt(pr,0):'—',`${fmt(it.din!=null?it.din:Math.round(e*pr),0)} دج`];}),
                    ['المجموع',`${fmt(feq,2)} غ`,'',`${fmt(d.cashiFee.din,0)} دج`]);
            }
            /* 🔥 كاصي حي: الوزن الخام + حالة التذويب */
            if(d.liveKassi&&(d.liveKassi.w||0)>0.001){
                const lk=(window._liveKassi||[]).find(x=>x.id===d.liveKassi.id)||{};
                const st=lk.melted
                    ?`✅ ذُوّب: ${fmt(lk.meltW,2)}غ عيار ${fmt(lk.meltK,0)} = ${fmt(lk.real705,2)}غ`
                    :'⏳ بانتظار التذويب';
                const eq=d.liveKassi.w;   /* ما خُصم في الفاتورة؛ فرق التذويب عملية مستقلة في السجل */
                out+=T('🔥 كاصي حي','#ea580c','#ffedd5','#fdba74',
                    ['الوزن الخام','الحالة','المكافئ (705)'],
                    [[`${fmt(d.liveKassi.w,2)} غ`,st,`− ${fmt(eq,2)} غ${lk.melted?'':' <small style="font-weight:600">(مؤقت)</small>'}`]],
                    lk.melted&&Math.abs(lk.diff||0)>0.001?[`فرق العيار بعد التذويب`,`${lk.diff>0?'+':''}${fmt(lk.diff,2)} غ`]:null);
            }
            return out;
        })()}
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-weight:900;font-size:16px;border-top:2px solid ${col};padding-top:6px">
            <span>صافي المكافئ (705):</span><span>${fmt((d.a||0)-(d.rot?d.rot.eq||0:0)-(d.kass?d.kass.eq||0:0)-(d.cashiCash?d.cashiCash.eq||0:0)-(d.liveKassi?d.liveKassi.w||0:0),2)} غ</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-weight:900;font-size:15px;padding-top:4px"><span>صافي الدينار:</span><span>${fmt((d.fee||0)-(d.rot?d.rot.fv||0:0)-(d.cash||0)-(d.cashiFee?d.cashiFee.din||0:0),0)} دج</span></div>
        <div style="text-align:center;margin-top:12px;font-size:12px;color:#666"><p>توقيع: _______________</p></div>
        </div>
    </div>`;
}
const _dollPdfOpts=(d)=>({margin:4,filename:`سلعة_${d.c}_${d.dt}.pdf`,image:{type:'jpeg',quality:.98},html2canvas:{scale:2},jsPDF:{unit:'mm',format:'a5',orientation:'portrait'}});
window.printDoll=(id)=>{
    const d=dollInvoices.find(x=>x.id===id);if(!d)return;
    _makeLockedPdf(_dollPdfOpts(d),buildDollHtml(d));
};
window.waDoll=(id)=>{
    const d=dollInvoices.find(x=>x.id===id);if(!d)return;
    const fname=`سلعة_${d.c}_${d.dt}.pdf`;
    toast('⏳ جارٍ تحضير PDF…','info');
    html2pdf().set(_dollPdfOpts(d)).from(buildDollHtml(d)).outputPdf('blob')
        .then(blob=>{ _showShareCard(blob,fname,`سلعة ${d.c}`); })
        .catch(e=>toast('❌ خطأ في توليد PDF: '+(e&&e.message||e),'error'));
};
/* delDoll مُعرَّفة في firebase.js */

/* ═══ PDF دبي ═══ */
function buildDubaiHtml(d){
    const netPrice=(d.sp||0)-(d.disc||0);
    const totalUsd=Math.max(0,netPrice*(d.w||0)/31.1035);
    return`<div style="position:relative;overflow:hidden;padding:12px;font-family:Tajawal,sans-serif;direction:rtl;max-width:480px;margin:auto">
        ${_wmLayer()}
        <div style="position:relative;z-index:1">
        <div style="text-align:center;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:10px">
            <div style="font-size:19px;font-weight:900;color:#0f766e">🏙️ بيع دبي</div>
            <div style="font-size:13px;color:#555">${d.c} — ${d.dt}</div>
        </div>
        <div style="font-size:14px;border:1px solid #aaa;padding:10px;border-radius:4px">
            <div style="display:flex;justify-content:space-between;margin-bottom:5px"><span>المكتب:</span><span style="font-weight:800">${d.c}</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:5px"><span>الوزن المرسل:</span><span style="font-weight:900;font-size:15px">${fmt(d.w,3)} غ 24</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:5px"><span>سعر الشاشة:</span><span>${fmt(d.sp,2)} $/أوقية</span></div>
            ${d.disc?`<div style="display:flex;justify-content:space-between;margin-bottom:5px"><span>الخصم:</span><span style="color:#dc2626">−${fmt(d.disc,2)} $/أوقية</span></div>`:''}
            <div style="display:flex;justify-content:space-between;margin-bottom:5px"><span>السعر الصافي:</span><span>${fmt(netPrice,2)} $/أوقية</span></div>
            <div style="display:flex;justify-content:space-between;border-top:1px solid #aaa;padding-top:5px;font-weight:900;font-size:16px">
                <span>الإجمالي:</span><span style="color:#0f766e">${fmt(totalUsd,4)} $</span>
            </div>
        </div>
        <div style="text-align:center;margin-top:12px;font-size:12px;color:#666"><p>توقيع: _______________</p></div>
        </div>
    </div>`;
}
const _dubaiPdfOpts=(d)=>({margin:4,filename:`دبي_${d.c}_${d.dt}.pdf`,image:{type:'jpeg',quality:.98},html2canvas:{scale:2},jsPDF:{unit:'mm',format:'a5',orientation:'portrait'}});
window.printDubai=(id)=>{
    const d=dubaiInvoices.find(x=>x.id===id);if(!d)return;
    _makeLockedPdf(_dubaiPdfOpts(d),buildDubaiHtml(d));
};
window.waDubai=(id)=>{
    const d=dubaiInvoices.find(x=>x.id===id);if(!d)return;
    const fname=`دبي_${d.c}_${d.dt}.pdf`;
    toast('⏳ جارٍ تحضير PDF…','info');
    html2pdf().set(_dubaiPdfOpts(d)).from(buildDubaiHtml(d)).outputPdf('blob')
        .then(blob=>{ _showShareCard(blob,fname,`دبي ${d.c}`); })
        .catch(e=>toast('❌ خطأ في توليد PDF: '+(e&&e.message||e),'error'));
};
/* delDubai مُعرَّفة في firebase.js */

/* ═══════════ NAVIGATION ═══════════ */
/* 🔐 تطبيق صلاحيات الدور: الموظف يرى فاتورة بيع/شراء ومصاريف فقط */
window._applyRolePerms=()=>{
    const role=window._userRole||'admin';
    const isEmp=role==='employee';
    const isPartner=role==='partner';
    document.body.classList.toggle('role-employee',isEmp);
    /* 🤝 الشريك: يرى كل شيء عدا الموظفين ولاقوبال */
    document.body.classList.toggle('role-partner',isPartner);
    /* أخفِ لاقوبال وإدارة المستخدمين عن الشريك مباشرةً (لا نعتمد على CSS وحده) */
    if(isPartner){
        const _lg=document.getElementById('laGobalCard'); if(_lg)_lg.style.display='none';
        const _ap=document.getElementById('adminPanel'); if(_ap)_ap.style.display='none';
    }
    /* 🏦 زر الأرصدة يظهر دائماً (النافذة تعمل دائماً) */
    try{
        ['liqEditBtn','liqSettingsBtn'].forEach(id=>{
            const el=document.getElementById(id); if(el)el.style.display='';
        });
    }catch(e){}
    if(!isEmp){
        /* 🔓 الأدمين: أعِد إظهار كل ما قد يكون أُخفي في جلسة موظف سابقة على الجهاز */
        ['nav-raffinage','goldSaleCard','archSec-raf','archSec-doll','adminOnlySettings'].forEach(id=>{
            const el=document.getElementById(id); if(el&&el.style.display==='none')el.style.display='';
        });
        return;
    }
    /* 🔒 الموظف: إخفاء صريح بـ JS (لا نعتمد على CSS وحده) */
    ['nav-raffinage','goldSaleCard','archSec-raf','archSec-doll','adminOnlySettings'].forEach(id=>{
        const el=document.getElementById(id); if(el)el.style.display='none';
    });
    /* زر «الرئيسية» يفتح صفحة الموظف · زر «الديون» يفتح دفتر ديونه */
    const _nh=document.getElementById('nav-home');
    if(_nh)_nh.setAttribute('onclick','_showEmpHome()');
    const _nd=document.getElementById('nav-debts');
    if(_nd){ _nd.style.display=''; _nd.setAttribute('onclick','_showEmpDebts()'); }
    /* اعرض صفحة الموظف فوراً (بلا تأخير يسبّب ومضة) */
    try{ _showEmpHome(); }catch(e){ setTimeout(()=>{try{_showEmpHome();}catch(_){}} ,60); }
};
/* 👤 عرض صفحة الموظف وتحديث بياناتها */
window._showEmpHome=()=>{
    document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.ni').forEach(x=>x.classList.remove('active'));
    const p=document.getElementById('page-empHome'); if(p)p.classList.add('active');
    const nh=document.getElementById('nav-home'); if(nh)nh.classList.add('active');
    _renderEmpHome();
};
/* 👤 عرض صفحة ديون الموظف (مستقلة) */
window._showEmpDebts=()=>{
    document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.ni').forEach(x=>x.classList.remove('active'));
    const p=document.getElementById('page-empDebts'); if(p)p.classList.add('active');
    const nd=document.getElementById('nav-debts'); if(nd)nd.classList.add('active');
    _renderEmpHome();
};
window._renderEmpHome=()=>{
    if(window._userRole!=='employee')return;
    const me=_currentUser;
    /* صوارد الكوفر = سيولة الموظف (تُجمع من دفعاته ناقص مصاريفه) */
    const coffer=(window._empCoffer&&window._empCoffer[me])||0;
    const _ce=document.getElementById('empCofferBal'); if(_ce)_ce.innerHTML=fmtDin(coffer)+'<small> دج</small>';
    /* 👤 مخزون 705 الخاص بالموظف: سبائكه فقط */
    const myBars=(g730||[]).filter(b=>b.empOwner===me);
    const myEq=myBars.reduce((s,b)=>s+(Number(b.w)||0)*((Number(b.k)||730)/730),0);
    const _g=document.getElementById('empG705Bal'); if(_g)_g.innerHTML=fmt(myEq,2)+'<small> غ</small>';
    /* 📖 دفتر ديون الموظف — بنفس شكل جدول الأدمين (زبائنه فقط) */
    const cd={};
    debts.forEach(d=>{ if(d.empOwner===me){ if(!cd[d.c])cd[d.c]={di:0,do:0,g7:0,g2:0}; cd[d.c][d.type==='دينار'?'di':d.type==='دولار'?'do':d.type==='ذهب 730'?'g7':'g2']+=(d.a||0); } });
    const entries=Object.entries(cd).filter(([,v])=>Math.abs(v.di)>0.001||Math.abs(v.do)>0.001||Math.abs(v.g2)>0.001);
    const lastTx={}; ops.forEach(o=>{ if(o&&o.c){ const t=o._ts||0; if(t>(lastTx[o.c]||0))lastTx[o.c]=t; } });
    const fD=(v,d=0,unit='')=>{
        if(!v||Math.abs(v)<0.001)return'—';
        const isDin=unit==='Da'||unit==='دج';
        const shown=isDin?fmtDin(v):fmt(v,d);
        return`<span class="${v>0?'debt-pos':'debt-neg'}">${shown}</span>${unit?`<small style="font-size:.65rem;color:var(--t3);margin-right:.15rem"> ${unit}</small>`:''}`;
    };
    const tb=document.getElementById('empDebtsBody');
    const tf=document.getElementById('empDebtsFoot');
    if(tb){
        if(!entries.length){ tb.innerHTML='<tr><td colspan="4" style="padding:2rem;color:var(--t3)">لا يوجد زبائن بعد</td></tr>'; if(tf)tf.innerHTML=''; }
        else{
            tb.innerHTML=entries
                .sort((a,b)=>{ const ta=lastTx[a[0]]||0,tb2=lastTx[b[0]]||0; if(tb2!==ta)return tb2-ta; return Math.abs(b[1].di)-Math.abs(a[1].di); })
                .map(([n,v])=>`<tr>
                    <td><strong style="cursor:pointer;color:var(--g600);text-decoration:underline;text-decoration-style:dotted" onclick="openGoodsFor('${n.replace(/'/g,"\\'")}')" title="فتح بطاقة الزبون">${n}</strong></td>
                    <td>${fD(v.di,0,'Da')}</td><td>${fD(v.do,2,'غ')}</td>
                    <td>${fD(v.g2,2,'غ (24)')}</td>
                </tr>`).join('');
            const tot=entries.reduce((s,[,v])=>({di:s.di+v.di,do:s.do+v.do,g2:s.g2+v.g2}),{di:0,do:0,g2:0});
            if(tf)tf.innerHTML=`<tr style="border-top:2px solid var(--g600);font-weight:900;background:var(--card2)">
                <td style="font-weight:900">الإجمالي (${entries.length})</td>
                <td>${fD(tot.di,0,'Da')}</td><td>${fD(tot.do,2,'غ')}</td>
                <td>${fD(tot.g2,2,'غ (24)')}</td>
            </tr>`;
        }
    }
};
window.switchPage=(p)=>{
    /* 🎤 زر الميكروفون: يظهر في الصفحة الرئيسية فقط */
    const _mic=document.getElementById('vaMicWrap');
    if(_mic)_mic.style.display=(p==='home')?'':'none';
    /* 🔐 الموظف: فاتورة فقط */
    if(window._userRole==='employee'&&!['invoice','empHome','log','archive'].includes(p)){
        /* زر الرئيسية للموظف → صفحته الخاصة */
        if(p==='home'){ try{_showEmpHome();}catch(e){} return; }
        if(p==='debts'){ try{_showEmpDebts();}catch(e){} return; }
        return toast('غير مسموح — صلاحيتك: الرئيسية والفاتورة والسجل والأرشيف','error');
    }
    const er=window._editRestore;
    if(er&&er.page&&er.page!==p){ window._editRestore=null; if(typeof _reemitSnapshot==='function')_reemitSnapshot(er.snap); if(typeof _hideRafEditBanner==='function')_hideRafEditBanner(); toast('↩️ أُلغي التعديل واستُعيدت الفاتورة','info'); }
    document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.ni').forEach(x=>x.classList.remove('active'));
    const pe=document.getElementById('page-'+p),ne=document.getElementById('nav-'+p);
    if(pe)pe.classList.add('active');if(ne)ne.classList.add('active');
    if(p==='invoice'){updateInvDate();}
    if(p==='raffinage')calcRaf();
    if(p==='log')renderLog();
    if(p==='archive')renderArchive();
    if(p==='debts')renderDebts();
    if(p==='profit')renderProfit();
    /* كرة السعر: تظهر في الواجهة الرئيسية فقط */
    const _ball=document.getElementById('hdrCenterWrap');
    if(_ball){
        if(p==='home'){ _ball.style.display=''; }
        else { _ball.style.display='none'; _ball.classList.remove('open'); }
    }
};

/* ═══════════ LIVE SPOT PRICE ═══════════ */
async function fetchSpotPrice(){
    const el=document.getElementById('spotPriceDisplay');
    const badge=document.getElementById('spotBadge');
    const fmt2=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    const show=(price)=>{
        el.textContent='XAU '+fmt2(price)+' $/أوقية';
        badge.classList.remove('spot-loading');
        badge.title='سعر الذهب العالمي اللحظي (XAU/USD) — آخر تحديث: '+new Date().toLocaleTimeString('ar-DZ');
        if(typeof _refreshDubaiSell==='function') _refreshDubaiSell();
    };
    /* 1. gold-api.com — مجاني، يدعم CORS */
    try{
        const r=await fetch('https://api.gold-api.com/price/XAU',{cache:'no-store'});
        if(!r.ok)throw new Error();
        const d=await r.json();
        const price=d?.price;
        if(price&&!isNaN(price)){liveSpotPrice=price;show(price);autoCalcDubai();return}
    }catch{}
    /* 2. metals.live — احتياطي */
    try{
        const r=await fetch('https://api.metals.live/v1/spot/gold',{cache:'no-store'});
        if(!r.ok)throw new Error();
        const d=await r.json();
        const price=d?.price??d?.gold??d?.[0]?.gold;
        if(price&&!isNaN(price)){liveSpotPrice=price;show(price);autoCalcDubai();return}
    }catch{}
    /* 3. فشل كلا المصدرين */
    el.textContent='السعر غير متاح';
    badge.classList.add('spot-loading');
}


/* ═══ إكمال تلقائي مخصّص للأسماء — بديل datalist لا يعيق كتابة اسم جديد على الهاتف ═══ */
(function(){
    let _acEl=null,_acInp=null;
    function _acNames(){
        try{ return [...new Set([
            ...((typeof debts!=='undefined'?debts:[])||[]).map(d=>d.c),
            ...((typeof loans!=='undefined'?loans:[])||[]).map(l=>l.c),
            ...((typeof invoices!=='undefined'?invoices:[])||[]).map(i=>i.c),
            ...((typeof ops!=='undefined'?ops:[])||[]).map(o=>o.c)
        ])].filter(Boolean); }catch(e){ return []; }
    }
    /* مطابقة الاسم المُدخَل (صوتاً أو كتابةً) مع زبائنك عند مغادرة الحقل */
    function _snapName(inp){
        /* 🚫 أُلغي التصحيح التلقائي: كان يبدّل أسماء صحيحة («احمد»→«محمد»).
           الاقتراح يبقى في القائمة المنسدلة، لكن لا نغيّر ما يكتبه المستخدم. */
        return;
    }
    function _box(){ if(!_acEl){ _acEl=document.createElement('div'); _acEl.className='ac-box'; _acEl.style.cssText='position:fixed;display:none;z-index:2147483000'; document.body.appendChild(_acEl);} return _acEl; }
    function _hide(){ if(_acEl)_acEl.style.display='none'; _acInp=null; }
    /* يضبط موضع الصندوق أسفل الحقل (يتبعه عند تمرير iOS بدل أن يختفي) */
    function _reposition(){
        if(!_acInp||!_acEl||_acEl.style.display==='none')return;
        const r=_acInp.getBoundingClientRect();
        if(r.width===0&&r.height===0){ _hide(); return; }
        _acEl.style.left=r.left+'px'; _acEl.style.top=(r.bottom+2)+'px'; _acEl.style.width=r.width+'px';
    }
    /* قائمة صغيرة (اقتراحان كحدّ أقصى) أسفل الحقل — لا تغطّي الكتابة ولا تسرق التركيز */
    function _show(inp){
        const v=(inp.value||'').trim().toLowerCase(); const box=_box();
        if(!v){ _hide(); return; }
        const all=_acNames();
        let m=all.filter(n=>n.toLowerCase().startsWith(v)&&n.toLowerCase()!==v);
        if(m.length<2){ all.forEach(n=>{ const ln=n.toLowerCase(); if(ln.includes(v)&&ln!==v&&!m.includes(n))m.push(n); }); }
        m=m.slice(0,3);
        if(!m.length){ _hide(); return; }
        box.innerHTML=m.map(n=>`<div class="ac-item">${String(n).replace(/</g,'&lt;')}</div>`).join('');
        /* pointerdown يعمل على اللمس (آيفون) والفأرة معاً، ويمنع فقدان التركيز قبل الاختيار */
        Array.from(box.children).forEach((el,k)=>{
            const pick=ev=>{ ev.preventDefault(); ev.stopPropagation(); inp.value=m[k]; inp.dispatchEvent(new Event('input',{bubbles:true})); _hide(); };
            el.addEventListener('pointerdown',pick);
            el.addEventListener('touchstart',pick,{passive:false});
            el.addEventListener('mousedown',pick);
        });
        _acInp=inp;
        box.style.display='block';
        _reposition();
    }
    function _attach(id){ const inp=document.getElementById(id); if(!inp||inp._acOn) return; inp._acOn=true;
        inp.removeAttribute('list'); inp.setAttribute('autocomplete','off');
        inp.addEventListener('input',()=>_show(inp));
        inp.addEventListener('focus',()=>setTimeout(()=>_show(inp),30));
        inp.addEventListener('blur',()=>{ setTimeout(_hide,220); _snapName(inp); });
    }
    function init(){ ['invCustomer','rafCustomer','loanCustomer','sellCustomer','gtCustomer','goodsCustomer','expCustomer','sendLogCustomer','shipOffice','dubaiOffice'].forEach(_attach); }
    window._acAttach=_attach;
    /* كشف مباشر للعرض/الإخفاء — للحقول المُنشأة ديناميكياً (أخذت/دفعت…) حيث قد لا يثبت الإرفاق المؤجّل */
    window._acShow=(x)=>{ const inp=(typeof x==='string')?document.getElementById(x):x; if(inp)_show(inp); };
    window._acHide=_hide;
    if(document.readyState!=='loading') init(); else document.addEventListener('DOMContentLoaded',init);
    setTimeout(init,800);
    /* 📱 آيفون: عند فتح لوحة المفاتيح يُمرِّر النظام الحقل تلقائياً → نُعيد وضع الصندوق بدل إخفائه */
    window.addEventListener('scroll',_reposition,true);
    window.addEventListener('resize',_reposition);
    if(window.visualViewport){ visualViewport.addEventListener('resize',_reposition); visualViewport.addEventListener('scroll',_reposition); }
})();

/* ═══════════ حزمة الميزات المنقولة (v49) ═══════════ */

/* ── عارض داخلي للفواتير (بديل تنزيل PDF) ── */
window.viewDoc=(kind,id)=>{
    let html='';
    try{
        if(kind==='inv'){const x=invoices.find(v=>v.id===id); if(x)html=buildInvHtml(x);}
        else if(kind==='raf'){const x=rafInvoices.find(v=>v.id===id); if(x)html=buildRafHtml(x);}
        else if(kind==='doll'){const x=dollInvoices.find(v=>v.id===id); if(x)html=buildDollHtml(x);}
        else if(kind==='dubai'){const x=dubaiInvoices.find(v=>v.id===id); if(x)html=buildDubaiHtml(x);}
    }catch(e){}
    if(!html)return toast('تعذّر عرض الفاتورة','error');
    let m=document.getElementById('docViewModal');
    if(!m){m=document.createElement('div');m.id='docViewModal';
        m.style.cssText='position:fixed;inset:0;background:#fff;z-index:99999;overflow:auto;display:none';
        document.body.appendChild(m);}
    m.innerHTML=`<button onclick="document.getElementById('docViewModal').style.display='none'"
        style="position:fixed;top:10px;left:10px;z-index:100000;width:40px;height:40px;border-radius:50%;border:none;background:#111;color:#fff;font-size:1.1rem;cursor:pointer">✕</button>
        <div style="max-width:820px;margin:0 auto;padding:1rem">${html}</div>`;
    m.style.display='block';
};

/* ── بحث الأرشيف (فلترة حية على كل الأقسام بعد الرسم) ── */
window._archQ='';
window._applyArchSearch=()=>{
    const q=(window._archQ||'').trim();
    ['archiveList','rafArchiveList','dollArchiveList','dubaiArchiveList'].forEach(lid=>{
        const el=document.getElementById(lid); if(!el)return;
        [...el.children].forEach(card=>{
            card.style.display=(!q||card.textContent.includes(q))?'':'none';
        });
    });
};

/* ── بحث دفتر الديون ── */
window._debtQ='';
(function(){
    const _orig=window.renderDebts||renderDebts;
    window.renderDebts=function(){
        _orig.apply(this,arguments);
        let inp=document.getElementById('debtSearch');
        if(!inp){
            const tb=document.getElementById('debtsBody');
            const table=tb&&tb.closest('table');
            if(table){
                const w=document.createElement('div');
                w.innerHTML=`<input id="debtSearch" placeholder="🔍 بحث باسم الزبون…" autocomplete="off"
                  style="width:100%;margin:.3rem 0 .5rem;border:1px solid var(--border);border-radius:10px;padding:.55rem .8rem;font-family:inherit;font-size:.85rem;background:var(--card2);color:var(--t)"
                  oninput="window._debtQ=this.value;_applyDebtSearch()">`;
                table.parentNode.insertBefore(w.firstChild,table);
            }
        }else{ window._debtQ=inp.value; }
        _applyDebtSearch();
    };
    window._applyDebtSearch=()=>{
        const q=(window._debtQ||'').trim();
        const tb=document.getElementById('debtsBody'); if(!tb)return;
        let any=false;
        [...tb.rows].forEach(r=>{
            const name=(r.cells[0]?.textContent||'');
            const show=!q||name.includes(q);
            r.style.display=show?'':'none'; if(show)any=true;
        });
        let msg=document.getElementById('debtNoRes');
        if(!any&&q){
            if(!msg){msg=document.createElement('div');msg.id='debtNoRes';msg.style.cssText='text-align:center;color:var(--t3);padding:.8rem';tb.closest('table').after(msg);}
            msg.textContent=`لا نتائج لـ«${q}»`;
        }else if(msg)msg.remove();
    };
})();

/* ── 🗑️ سلة المحذوفات ── */
window.showTrash=()=>{
    const items=(typeof _trashList==='function')?_trashList():[];
    let m=document.getElementById('trashModal');
    if(!m){m=document.createElement('div');m.id='trashModal';m.className='modal-overlay';document.body.appendChild(m);}
    const rows=items.length?items.map(it=>{
        const d=it.ts?new Date(it.ts).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.55rem .2rem;border-bottom:1px solid var(--border)">
            <div style="text-align:right;min-width:0">
                <div style="font-weight:800;font-size:.8rem;overflow:hidden;text-overflow:ellipsis">${it.desc}</div>
                <div style="font-size:.66rem;color:var(--t3)">حُذف: ${d}</div>
            </div>
            <button onclick="if(confirm('استرجاع هذا العنصر بكامل أثره المالي؟')){_restoreVoid('${it.vid}');showTrash();toast('↩️ تم الاسترجاع','info');}"
                style="flex-shrink:0;background:rgba(22,163,74,.12);color:#16a34a;border:1px solid #16a34a;border-radius:9px;padding:.4rem .7rem;font-family:inherit;font-size:.74rem;cursor:pointer">↩️ استرجاع</button>
        </div>`;
    }).join(''):'<div style="text-align:center;padding:2rem;color:var(--t3)">السلة فارغة</div>';
    m.innerHTML=`<div class="modal-box" style="max-width:470px">
        <div class="modal-header"><h3 style="font-size:.95rem">🗑️ سلة المحذوفات (${items.length})</h3><button class="close-btn" onclick="closeModal('trashModal')">✕</button></div>
        <div style="padding:.9rem"><div style="max-height:60vh;overflow-y:auto">${rows}</div>
        <div style="font-size:.66rem;color:var(--t3);margin-top:.6rem">الاسترجاع يعيد العنصر بكامل أثره (مخزون/ديون/سيولة) كأن الحذف لم يكن.</div></div></div>`;
    m.classList.add('active');
};

/* ── سعر الغرام في أرشيف دبي (أدمين فقط) ── */
window._lastShipSp=()=>{ const s=(ops||[]).find(o=>o.t==='شحن'&&Number(o.sp)>0); return s?Number(s.sp):0; };
window._dubaiPerGram=(d,fullPrice)=>{
    const w=Number(d.w)||0, usd=Number(d.usd)||0; if(!w||!usd)return null;
    const rate=Number(d.rate)||dollarRate||0; if(!rate)return null;
    const ship=fullPrice?0:_lastShipSp(), gp=Number(goldPrice)||0;
    const div=Math.round((w/0.730)*10)/10;                    /* عرف التقريب اليدوي */
    /* المعادلة المعتمدة (وحدة أسعار التطبيق): ÷100 — تحقّقت من بيانات فعلية */
    let pr=(usd - w*ship)*rate/div/100 - (gp*0.001/0.730);
    if(!isFinite(pr)){ pr=usd*rate/div/100; }                 /* بديل تقريبي — لا إسقاط صامت */
    pr=Math.round(pr/100)*100;
    return {pr,rate,stored:(Number(d.rate)>0),noShip:!ship&&!fullPrice,approx:(!ship&&!fullPrice)||!gp};
};
window._dubPGLine=(d)=>{
    try{
        if(!(_usersCache&&_usersCache[_currentUser]&&_usersCache[_currentUser].isAdmin))return '';
        const r=_dubaiPerGram(d); if(!r||!isFinite(r.pr))return '';
        return `<small style="display:block;color:#0f766e;font-weight:800">⚖️ سعر الغرام: ${fmt(r.pr,0)} دج <span style="color:var(--t3);font-weight:600">· صرف ${fmt(r.rate,0)}${r.stored?'':' ⚠️احتياطي'}</span>${r.noShip?' <span style="color:var(--t3)">(بلا شحن)</span>':''}</small>`;
    }catch(e){return '';}
};

/* ── الفائدة الشهرية: فائدة لاكاص + فائدة السلعة − مصاريف الشهر، مع أرشيف شهري ── */
let _mpSel=null;
const _MP_NAMES=['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function _mpKey(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function _mpNext(k){const [y,m]=k.split('-').map(Number);const d=new Date(y,m,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function _mpLbl(k){const [y,m]=k.split('-');return _MP_NAMES[+m-1]+' '+y;}
/* وقت كل فاتورة = وقت حدث إنشائها (الفاتورة نفسها لا تحمل سنة) */
function _mpTsMap(){
    const m={};
    (typeof _allEvents!=='undefined'&&Array.isArray(_allEvents)?_allEvents:[]).forEach(e=>{
        const dp=e&&e.display; if(!dp||!e.ts)return;
        if(dp.dollInvoice&&dp.dollInvoice.id&&!m[dp.dollInvoice.id])m[dp.dollInvoice.id]=e.ts;
        if(dp.invoice&&dp.invoice.id&&!m[dp.invoice.id])m[dp.invoice.id]=e.ts;
    });
    return m;
}
/* حساب الشهر الحي من البيانات */
function _mpStats(mKey){
    const tm=_mpTsMap();
    const inM=id=>!!tm[id]&&_mpKey(tm[id])===mKey;
    const arr=x=>Array.isArray(x)?x:[];
    /* 🥇 فائدة لاكاص: منطق الفاتورة العادية، مقصور على عمليات الشهر */
    let buyEq=0,buyVal=0,sellEq=0,sellVal=0;
    arr(typeof invoices!=='undefined'?invoices:[]).forEach(v=>{
        if(!inM(v.id))return; const isBuy=v.t==='buy';
        (v.items||[]).forEach(it=>{
            const eq=Number(it.eq730)||((Number(it.w)||0)*(Number(it.k)||705)/705);
            if(eq<=0)return;
            const total=it.total!=null?Number(it.total):(eq*(Number(it.ppg)||0));
            if(isBuy){buyEq+=eq;buyVal+=total;}else{sellEq+=eq;sellVal+=total;}
        });
    });
    const lakas=(buyEq>0&&sellEq>0)?((sellVal/sellEq)-(buyVal/buyEq))*Math.min(buyEq,sellEq):0;
    /* 🛍️ فائدة السلعة: (أجرة البيع − أجرة الشراء) لكل سلعة × الوزن المطابق */
    const gb={};
    arr(typeof dollInvoices!=='undefined'?dollInvoices:[]).forEach(v=>{
        if(!inM(v.id))return;
        (v.items||[]).forEach(it=>{
            const w=Number(it.w)||0; if(!it.n||w<=0)return;
            const fv=it.fv!=null?Number(it.fv):(w*(Number(it.p)||0));
            const g=gb[it.n]||(gb[it.n]={buyW:0,buyFee:0,sellW:0,sellFee:0});
            if(v.isBuy){g.buyW+=w;g.buyFee+=fv;}else{g.sellW+=w;g.sellFee+=fv;}
        });
    });
    let goods=0; const goodsRows=[];
    Object.entries(gb).forEach(([n,g])=>{
        const ab=g.buyW>0?g.buyFee/g.buyW:0, as=g.sellW>0?g.sellFee/g.sellW:0;
        const p=(as-ab)*Math.min(g.buyW,g.sellW);
        goods+=p; if(Math.abs(p)>0.5)goodsRows.push([n,Math.round(p)]);
    });
    /* 🧾 مصاريف الشهر (سحب الفائدة ليس مصروفاً) — الدولار يُحوَّل بسعر البيع */
    const dRate=(dollarSellRate>0?dollarSellRate:dollarRate)||0;
    let expenses=0;
    arr(typeof ops!=='undefined'?ops:[]).forEach(o=>{
        if(!o||o.t!=='مصاريف'||!o._ts||_mpKey(o._ts)!==mKey)return;
        if(o.note==='سحب فائدة السبائك'||o.c==='سحب فائدة السبائك')return;
        const a=Math.abs(Number(o.a)||0);
        expenses+=o.m==='دولار'?a*dRate:a;
    });
    const L=Math.round(lakas), G=Math.round(goods), E=Math.round(expenses);
    return {lakas:L,goods:G,expenses:E,total:L+G-E,goodsRows};
}
function _mpLoadArch(){
    if(window._monthArch)return;
    try{window._monthArch=JSON.parse(localStorage.getItem('gp_monthArch_'+(window._currentUser||''))||'{}')||{};}catch(e){window._monthArch={};}
}
function _mpSaveArch(key,snap){
    _mpLoadArch();
    window._monthArch[key]=snap;
    try{localStorage.setItem('gp_monthArch_'+(window._currentUser||''),JSON.stringify(window._monthArch));}catch(e){}
    try{ if(typeof _baseRef!=='undefined'&&_baseRef)_baseRef.child('monthArch/'+key).set(snap); }catch(e){}
}
/* مزامنة الأرشيف من Firebase، وأرشفة تلقائية لكل شهر مضى لم يُؤرشَف بعد */
window._mpSyncArch=()=>{
    try{
        if(typeof _baseRef==='undefined'||!_baseRef)return;
        _baseRef.child('monthArch').once('value').then(sn=>{
            _mpLoadArch();
            window._monthArch=Object.assign({},window._monthArch,sn.val()||{});
            const tss=Object.values(_mpTsMap());
            if(tss.length&&(typeof _fbLoaded==='undefined'||_fbLoaded)){
                const cur=_mpKey(Date.now());
                let k=_mpKey(Math.min(...tss)), guard=0;
                while(k<cur&&guard++<600){
                    if(!window._monthArch[k]){
                        const st=_mpStats(k);
                        if(st.total||st.goods||st.lakas||st.expenses)_mpSaveArch(k,{...st,auto:true,savedAt:Date.now()});
                    }
                    k=_mpNext(k);
                }
            }
            if(document.getElementById('monthProfitModal')?.classList.contains('active'))showMonthlyProfit();
        }).catch(()=>{});
    }catch(e){}
};
window._mpPick=(key)=>{_mpSel=key;showMonthlyProfit(key);};
window.showMonthlyProfit=(mKey)=>{
    _mpLoadArch();
    const curKey=_mpKey(Date.now());
    const tm=_mpTsMap();
    const months=[...new Set([curKey,...Object.values(tm).map(_mpKey),...Object.keys(window._monthArch||{})])].sort().reverse();
    if(mKey)_mpSel=mKey;
    if(!_mpSel||!months.includes(_mpSel))_mpSel=curKey;
    const key=_mpSel;
    const live=_mpStats(key);
    const arch=window._monthArch[key];
    /* الشهر المؤرشف يعرض لقطته المجمّدة، والجاري يعرض الحساب الحي */
    const v=arch||live;
    const f0=n=>Math.round(n||0).toLocaleString('fr-FR');
    const sg=n=>(n>0?'+':n<0?'−':'')+f0(Math.abs(n));
    const cl=n=>n>=0?'#16a34a':'#dc2626';
    const box='background:var(--card2);border-radius:12px;padding:.6rem .5rem;text-align:center;min-width:0';
    const opts=months.map(k=>`<option value="${k}" ${k===key?'selected':''}>${_mpLbl(k)}${k===curKey?' (الجاري)':''}${window._monthArch[k]?' ✓':''}</option>`).join('');
    const goodsHtml=(v.goodsRows&&v.goodsRows.length)?v.goodsRows.map(([n,p])=>`<div style="display:flex;justify-content:space-between;font-size:.72rem;padding:.2rem 0"><span>🛍️ ${n}</span><b style="color:${cl(p)}">${sg(p)}</b></div>`).join(''):'<div style="font-size:.7rem;color:var(--t3)">لا توجد سلع مباعة في هذا الشهر</div>';
    const archList=Object.keys(window._monthArch).sort().reverse().map(k=>{const a=window._monthArch[k];return `<button onclick="_mpPick('${k}')" style="display:flex;justify-content:space-between;width:100%;padding:.4rem .5rem;margin-bottom:.3rem;border:1px solid var(--border,#ddd);border-radius:8px;background:none;color:inherit;font:inherit;font-size:.74rem;cursor:pointer"><span>🗄️ ${_mpLbl(k)}</span><b style="color:${cl(a.total)}">${sg(a.total)} دج</b></button>`;}).join('');
    let m=document.getElementById('monthProfitModal');
    if(!m){m=document.createElement('div');m.id='monthProfitModal';m.className='modal-overlay';document.body.appendChild(m);}
    m.innerHTML=`<div class="modal-box" style="max-width:460px">
      <div class="modal-header"><h3 style="font-size:.95rem">📈 الفائدة الشهرية</h3><button class="close-btn" onclick="closeModal('monthProfitModal')">✕</button></div>
      <div style="padding:.9rem;direction:rtl;text-align:right">
        <select onchange="_mpPick(this.value)" style="width:100%;padding:.5rem;border-radius:10px;margin-bottom:.6rem;font:inherit;font-weight:800">${opts}</select>
        <div style="text-align:center;background:var(--card2);border-radius:14px;padding:.9rem;margin-bottom:.6rem">
          <div style="font-size:.72rem;color:var(--t3)">الفائدة الكلية · ${_mpLbl(key)}${arch?' (مؤرشفة)':''}</div>
          <div style="font-size:1.6rem;font-weight:900;color:${cl(v.total)}">${sg(v.total)} دج</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:.4rem;margin-bottom:.6rem">
          <div style="${box}"><div style="font-size:.66rem;color:var(--t3)">🥇 فائدة لاكاص</div><div style="font-size:.9rem;font-weight:900;color:${cl(v.lakas)}">${sg(v.lakas)}</div></div>
          <div style="${box}"><div style="font-size:.66rem;color:var(--t3)">🛍️ فائدة السلعة</div><div style="font-size:.9rem;font-weight:900;color:${cl(v.goods)}">${sg(v.goods)}</div></div>
          <div style="${box}"><div style="font-size:.66rem;color:var(--t3)">🧾 مصاريف الشهر</div><div style="font-size:.9rem;font-weight:900;color:#dc2626">${v.expenses?'−'+f0(v.expenses):'0'}</div></div>
        </div>
        <div style="background:var(--card2);border-radius:12px;padding:.6rem .7rem;margin-bottom:.6rem">
          <div style="font-size:.7rem;font-weight:800;margin-bottom:.3rem">تفصيل فائدة السلعة</div>${goodsHtml}
        </div>
        ${key===curKey?`<div style="font-size:.66rem;color:var(--t3);margin-bottom:.6rem">📊 القيمة الإجمالية لأصولك الآن: ${f0(net())} دج (مرجع فقط)</div>`:''}
        ${archList?`<div style="font-size:.7rem;font-weight:800;margin-bottom:.3rem">📚 الأرشيف الشهري</div>${archList}`:''}
        <div style="font-size:.62rem;color:var(--t3);line-height:1.7">الفائدة الكلية = فائدة لاكاص + فائدة السلعة − مصاريف الشهر. الأشهر المنقضية تُؤرشف تلقائياً.</div>
      </div></div>`;
    m.classList.add('active');
};
setTimeout(()=>{try{window._mpSyncArch();}catch(e){}},8000);

/* ── أدوات الأدمين في ورقة التصفية: ضبط رصيد + إعادة تسمية ── */
window._adminFixDebt=(c)=>{
    const _inp=prompt('نوع الرصيد؟ اكتب أحد: دينار / سلعة / ذهب 24');
    let type=(_inp||'').trim();
    if(type==='سلعة'||type==='ذهب 705')type='دولار';     /* اسم العرض → اسم التخزين */
    if(!type||!['دينار','دولار','ذهب 730','ذهب 24'].includes(type))return toast('نوع غير صحيح — استعمل: دينار / سلعة / ذهب 24','error');
    const t=type;
    const cur=debts.filter(x=>x.c===c&&x.type===t).reduce((s,x)=>s+(x.a||0),0);
    const v=prompt(`الرصيد الحالي لـ${c} (${t}) = ${fmt(cur,2)}\nأدخل القيمة الهدف (موجب = يسالك، سالب = تسالو):`);
    if(v===null)return;
    const target=parseFloat(String(v).replace(',','.'))||0;
    const nowStr=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
    emitEvent('DEBT_FIX',{c,type:t,target},{op:{c,t:'ضبط رصيد',m:t,a:target,_ts:Date.now(),dt:nowStr,fixFrom:cur}});
    toast('🔧 ضُبط الرصيد','info'); try{_renderSettleRows();renderDebts();}catch(e){}
};
window._adminRenameCust=(c)=>{
    const to=prompt(`الاسم الجديد لـ«${c}» (سيُدمج معه إن وُجد):`);
    if(!to||!to.trim()||to.trim()===c)return;
    if(!confirm(`إعادة تسمية «${c}» → «${to.trim()}» على كل الدفاتر رجعياً؟`))return;
    emitEvent('CUST_RENAME',{from:c,to:to.trim()},null);
    toast('✏️ أُعيدت التسمية','info'); try{closeModal('settleModal');renderDebts();}catch(e){}
};

/* ── «وش درت هذا الشهر»: مبيعات دبي الشهرية بأسعار الأرشيف ── */
window.showDubaiMonth=(mKey)=>{
    const keys=new Set(); dubaiInvoices.forEach(d=>{const k=_mKeyOf(d.dt);if(k)keys.add(k);});
    const months=[...keys].sort().reverse();
    if(!months.length)return toast('لا مبيعات دبي بعد','info');
    const M=mKey||months[0];
    const list=dubaiInvoices.filter(d=>_mKeyOf(d.dt)===M);
    let totW=0,totUsd=0,totVal=0;
    const rows=list.map(d=>{
        const w=Number(d.w)||0, usd=Number(d.usd)||0;
        const r=_dubaiPerGram(d)||{pr:0,approx:true};
        const eq=w/0.730, val=eq*(r.pr||0);
        totW+=w; totUsd+=usd; totVal+=val;
        return `<div style="padding:.5rem .2rem;border-bottom:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between">
                <b style="font-size:.82rem">🏢 ${d.c||d.o||'—'}</b>
                <span style="font-size:.68rem;color:var(--t3)">${d.dt||''}</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:.74rem;color:var(--t2);margin-top:.2rem">
                <span>${fmt(w,2)} غ · ${fmt(usd,2)} $</span>
                <span>⚖️ ${fmt(r.pr||0,0)} دج/غ${r.approx?'<span style="color:var(--t3)">*</span>':''}</span>
            </div>
            <div style="text-align:left;font-weight:900;color:#0f766e;font-size:.85rem">${fmt(val,0)} دج</div>
        </div>`;
    }).join('');
    const f0=n=>Math.round(n).toLocaleString('fr-FR');
    let m=document.getElementById('dubaiMonthModal');
    if(!m){m=document.createElement('div');m.id='dubaiMonthModal';m.className='modal-overlay';document.body.appendChild(m);}
    m.innerHTML=`<div class="modal-box" style="max-width:460px">
      <div class="modal-header"><h3 style="font-size:.95rem">🏙️ مبيعات دبي — الشهر</h3><button class="close-btn" onclick="closeModal('dubaiMonthModal')">✕</button></div>
      <div style="padding:.9rem;direction:rtl;text-align:right">
        <select onchange="showDubaiMonth(this.value)" style="width:100%;border:1px solid var(--border);border-radius:10px;padding:.5rem;font-family:inherit;background:var(--card2);color:var(--t);margin-bottom:.6rem">
          ${months.map(k=>`<option value="${k}" ${k===M?'selected':''}>${k.split('-')[1]} / ${k.split('-')[0]}</option>`).join('')}
        </select>
        <div class="infobox" style="margin-bottom:.55rem;font-size:.76rem">
            عدد: <b>${list.length}</b> · وزن: <b>${fmt(totW,2)} غ</b> · دولار: <b>${fmt(totUsd,2)} $</b><br>
            💰 القيمة بأسعار الأرشيف: <b style="color:#0f766e;font-size:.95rem">${f0(totVal)} دج</b>
        </div>
        <div style="max-height:48vh;overflow-y:auto">${rows||'<div style="text-align:center;color:var(--t3);padding:1rem">لا مبيعات هذا الشهر</div>'}</div>
        <div style="font-size:.64rem;color:var(--t3);margin-top:.5rem">⚖️ السعر بمعادلة الأرشيف (الشحن + الصرف المؤرَّخ + خصم المحلي). (*) تقريبي لنقص سعر الشحن/الذهب.</div>
      </div></div>`;
    m.classList.add('active');
};

/* ⌨️ التنقل بأسهم لوحة المفاتيح بين الحقول (الحاسوب) — خاصةً نافذتا شراء/بيع السلعة.
   الأسهم ↑↓ تنقل رأسياً، ←→ أفقياً · Enter ينتقل للحقل التالي.
   داخل شبكة السلعة: الأعمدة (صنف/وزن/عيار/أجرة) والأسطر تُعامَل كجدول. */
(function _arrowNav(){
    /* حقول قابلة للتنقل */
    const _isField=el=>el&&(el.tagName==='INPUT'||el.tagName==='SELECT')&&!el.disabled&&el.type!=='hidden'&&el.type!=='checkbox'&&el.offsetParent!==null;
    /* كل الحقول الظاهرة داخل حاوية معيّنة بترتيب الظهور */
    function _fieldsIn(container){
        return Array.from(container.querySelectorAll('input,select,textarea')).filter(_isField);
    }
    /* أقرب حاوية منطقية (نافذة/مودال) للحقل */
    function _scope(el){
        return el.closest('.modal, .modal-overlay, #dollarModal, .page, body')||document.body;
    }

    document.addEventListener('keydown',e=>{
        const el=document.activeElement;
        if(!_isField(el))return;
        const k=e.key;
        if(k!=='ArrowUp'&&k!=='ArrowDown'&&k!=='ArrowLeft'&&k!=='ArrowRight'&&k!=='Enter')return;
        /* 🔓 استثنِ حقول الدخول وتغيير كلمة المرور من التنقل بالأسهم */
        if(el.closest('#loginMainPanel, #loginOverlay, .login-box'))return;

        /* لا نعترض الأسهم داخل select مفتوح (يختار الخيارات)، ولا ←→ داخل input نصي فيه نص */
        if(el.tagName==='SELECT'&&(k==='ArrowUp'||k==='ArrowDown'))return;
        if((k==='ArrowLeft'||k==='ArrowRight')&&el.tagName==='INPUT'&&el.type!=='number'){
            /* اترك ←→ للتنقل داخل النص إلا إن كان الحقل فارغاً أو المؤشر في الطرف */
            const atEdge=(k==='ArrowRight'&&el.selectionStart===0)||(k==='ArrowLeft'&&el.selectionStart===el.value.length);
            if(el.value.length>0&&!atEdge)return;
        }

        /* 🛍️ شبكة السلعة: تنقل كجدول */
        const row=el.closest('.g-row');
        if(row){
            const cols=['g-n','g-w','g-k','g-p'];
            const cls=cols.find(c=>el.classList.contains(c));
            const box=row.parentElement;
            const rows=Array.from(box.querySelectorAll('.g-row'));
            const ri=rows.indexOf(row);
            const ci=cols.indexOf(cls);
            let tr=row,tc=ci;
            if(k==='ArrowLeft')tc=ci+1;          /* RTL: يسار = العمود التالي */
            else if(k==='ArrowRight')tc=ci-1;    /* RTL: يمين = العمود السابق */
            else if(k==='ArrowDown'||k==='Enter')tr=rows[ri+1]||rows[ri];
            else if(k==='ArrowUp')tr=rows[ri-1]||rows[ri];
            if(tc<0)tc=0; if(tc>cols.length-1)tc=cols.length-1;
            const target=tr&&tr.querySelector('.'+cols[tc]);
            if(target){ e.preventDefault(); target.focus(); if(target.select)try{target.select();}catch(_){} }
            return;
        }

        /* باقي الحقول: تنقل خطّي حسب ترتيب الظهور */
        const scope=_scope(el);
        const fields=_fieldsIn(scope);
        const idx=fields.indexOf(el);
        if(idx<0)return;
        let ni=idx;
        if(k==='ArrowDown'||k==='Enter')ni=idx+1;
        else if(k==='ArrowUp')ni=idx-1;
        else return; /* ←→ تُترك للنص */
        if(ni<0||ni>=fields.length)return;
        e.preventDefault();
        const nx=fields[ni];
        nx.focus();
        if(nx.select&&nx.tagName==='INPUT')try{nx.select();}catch(_){}
    },true);
})();

/* ═══════════ ⬅️ زر الرجوع في الهاتف ═══════════
   نافذة مفتوحة → تُقفل · صفحة غير الرئيسية → الرئيسية · في الرئيسية → «اضغط مرة أخرى للخروج» */
(function(){
    let _STATIC_IDS=new Set();
    const _snapIds=()=>{ _STATIC_IDS=new Set([...document.querySelectorAll('[id]')].map(e=>e.id)); };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_snapIds); else _snapIds();
    const _SKIP=new Set(['loginOverlay','serialOverlay','calLock','custPortalScreen','toast','toastWrap']);
    const _vis=(el)=>{ const cs=getComputedStyle(el);
        return cs.display!=='none'&&cs.visibility!=='hidden'&&parseFloat(cs.opacity||'1')>0.05; };
    function _topOverlay(){
        const vw=innerWidth, vh=innerHeight; let best=null, bz=-1, bi=-1, i=0;
        document.querySelectorAll('body *').forEach(el=>{
            i++;
            if(_SKIP.has(el.id))return;
            const isModal=el.classList.contains('modal-overlay');
            if(isModal){ if(!el.classList.contains('active'))return; }
            else{
                if(!el.id)return;
                const cs=getComputedStyle(el); if(cs.position!=='fixed')return;
                const r=el.getBoundingClientRect(); if(r.width<vw*0.8||r.height<vh*0.4)return;
            }
            if(!_vis(el))return;
            const z=parseInt(getComputedStyle(el).zIndex)||0;
            if(z>bz||(z===bz&&i>bi)){best=el;bz=z;bi=i;}
        });
        return best;
    }
    function _closeOverlay(el){
        if(el.classList.contains('modal-overlay')){
            if(el.id&&document.getElementById(el.id)===el){ try{closeModal(el.id);return;}catch(e){} }
            el.classList.remove('active'); return;
        }
        if(el.id==='logViewOverlay'&&window.closeLogView){ closeLogView(); return; }
        if(_STATIC_IDS.has(el.id)) el.style.display='none';
        else el.remove();
    }
    function _onHome(){
        if(window._userRole==='employee'){ const p=document.getElementById('page-empHome'); return !!(p&&p.classList.contains('active')); }
        const h=document.getElementById('page-home'); return !h||h.classList.contains('active');
    }
    const _onLogin=()=>{ const lo=document.getElementById('loginOverlay'); return !!(lo&&_vis(lo)&&!lo.classList.contains('fade-out')); };
    /* خطوة رجوع واحدة: true = عولجت (أُغلقت نافذة أو رجعنا للرئيسية) · false = نحن في الرئيسية */
    function _backStep(){
        const ov=_topOverlay();
        if(ov){ _closeOverlay(ov); return true; }
        const ball=document.getElementById('hdrCenterWrap');
        if(ball&&ball.classList.contains('open')){ ball.classList.remove('open'); return true; }
        if(!_onHome()){ try{ switchPage('home'); }catch(e){} try{scrollTo({top:0,behavior:'smooth'});}catch(e){} return true; }
        return false;
    }
    const _cap=window.Capacitor;
    const _App=_cap&&_cap.Plugins&&_cap.Plugins.App;
    const _native=!!(_App&&_cap.isNativePlatform&&_cap.isNativePlatform());
    if(_native){
        /* 📱 تطبيق APK: زر الرجوع يصل هنا مباشرة؛ ضغطتان في الرئيسية خلال ثانيتين → خروج فعلي */
        let _lastBack=0;
        _App.addListener('backButton',()=>{
            if(_onLogin()){ _App.exitApp(); return; }
            if(_backStep()){ _lastBack=0; return; }
            const now=Date.now();
            if(now-_lastBack<2000){ _App.exitApp(); return; }
            _lastBack=now;
            try{ toast('اضغط رجوع مرة أخرى للخروج','info'); }catch(e){}
        });
        return;
    }
    /* 🌐 المتصفح/PWA: حارس في سجل التصفح */
    let _exitTimer=null;
    const _push=()=>{ try{ history.pushState({gpBack:1},''); }catch(e){} };
    window.addEventListener('popstate',()=>{
        if(_onLogin()) return;   /* شاشة الدخول/التفعيل: اترك الرجوع يعمل طبيعياً */
        if(_backStep()){ _push(); return; }
        /* في الرئيسية: لا نعيد الحارس — ضغطة ثانية خلال ثانيتين تُغلق التطبيق */
        try{ toast('اضغط رجوع مرة أخرى للخروج','info'); }catch(e){}
        clearTimeout(_exitTimer);
        _exitTimer=setTimeout(_push,2000);
    });
    if(!(history.state&&history.state.gpBack)) _push();
})();

/* ═══ تحديث إجباري: إذا نُشرت نسخة أحدث يظهر إشعار لا يُغلق حتى يُحدَّث التطبيق ═══ */
(function(){
    const _verNum=v=>{const m=String(v||'').match(/\d+/);return m?+m[0]:0;};
    function _showForceUpdate(remote){
        if(document.getElementById('forceUpdateOv'))return;
        const ov=document.createElement('div');
        ov.id='forceUpdateOv';
        ov.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:Tajawal,sans-serif';
        ov.innerHTML=`<div style="background:#fff;color:#1a1a1a;border-radius:18px;padding:22px 18px;max-width:340px;width:100%;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.4)">
            <div style="font-size:38px">🆕</div>
            <div style="font-size:1.1rem;font-weight:900;margin:8px 0 6px">تحديث جديد متوفر</div>
            <div style="font-size:.85rem;color:#555;line-height:1.7">النسخة ${remote} صدرت. لازم تحدّث التطبيق باش يخدم.</div>
            <button id="forceUpdateBtn" style="margin-top:16px;width:100%;padding:12px;border:none;border-radius:12px;background:#d4af37;color:#1a1a1a;font:inherit;font-weight:900;font-size:1rem;cursor:pointer">⬇️ تحديث الآن</button>
        </div>`;
        document.body.appendChild(ov);
        document.getElementById('forceUpdateBtn').onclick=_doForceUpdate;
    }
    async function _doForceUpdate(){
        const btn=document.getElementById('forceUpdateBtn');
        if(btn){btn.disabled=true;btn.textContent='⏳ جارٍ التحديث…';}
        try{ if('serviceWorker' in navigator){ const regs=await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r=>r.unregister())); } }catch(e){}
        try{ if(window.caches){ const ks=await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k))); } }catch(e){}
        location.reload();
    }
    async function _checkForceUpdate(){
        try{
            const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});
            if(!r.ok)return;
            const j=await r.json(); const remote=String(j.version||'');
            if(_verNum(remote)>_verNum(window.APP_VERSION))_showForceUpdate(remote);
        }catch(e){}
    }
    window._checkForceUpdate=_checkForceUpdate;
    setTimeout(_checkForceUpdate,4000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)_checkForceUpdate();});
    setInterval(_checkForceUpdate,10*60*1000);
})();
