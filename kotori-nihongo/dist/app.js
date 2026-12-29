'use strict';
const $=id=>document.getElementById(id), main=$('main'),dlg=$('modal');
const levels=[5,4,3,2,1],lvName=['拓展','高阶','进阶','中级','基础','入门'];
const tabs={home:['House','学习首页'],dict:['BookA','日中辞书'],grammar:['BookOpen','语法讲堂'],words:['Layers','单词本'],kana:['Grid2X2','五十音']};
const enc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,f=0)=>'<svg aria-hidden="true" class="i '+(f?'filled':'')+'" viewBox="0 0 24 24">'+(icons[n]||'')+'</svg>';
const btn=(a,t,i='',c='btn')=>'<button type="button" data-a="'+enc(a)+'" class="'+c+'">'+(i?ic(i,i==='Play'):'')+t+'</button>';
const ico=(a,i,t,c='')=>'<button type="button" data-a="'+enc(a)+'" class="icon '+c+'" title="'+enc(t)+'" aria-label="'+enc(t)+'">'+ic(i)+'</button>';
const speakBtn=(t,label='朗读',cl='')=>ico('say:'+t,'Volume2',label,cl);
const jp=t=>'<span lang="ja">'+enc(t)+'</span>';
const plain=t=>t.replace(/\{([^}|]+)\|([^}]+)\}/g,'$1').replace(/[【】]/g,'');
const ruby=t=>'<span lang="ja">'+enc(t).replace(/\{([^}|]+)\|([^}]+)\}/g,(_,a,b)=>s.fu?'<ruby>'+a+'<rt>'+b+'</rt></ruby>':a)+'</span>';
const pad=i=>('0'+i).slice(-2);
const today=(off=0)=>{let n=new Date();n.setDate(n.getDate()+off);return n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate())};
const when=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const count=n=>n.toLocaleString('en-US');
const shuffle=x=>{const a=x.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pct=(a,b)=>Math.min(100,Math.max(0,100*a/(b||1)));
const meter=(a,b)=>'<div class="track"><i style="width:'+pct(a,b)+'%"></i></div>';
const tag=(l,t='')=>'<span class="tag n'+l+'">'+(l?'N'+l:'拓展')+(t?' '+t:'')+'</span>';
const K='kotori.study.1',fresh=()=>({version:1,l:5,goal:10,fu:true,rom:true,speed:0.9,w:{},g:{},fav:{},log:{},wrong:{},recent:[],kana:{},draft:null});
let s=fresh(),persist=true;
try{s=Object.assign(s,JSON.parse(localStorage.getItem(K)||'{}'))}catch{persist=false}
let W=[],G=[],L=[],D=[],T=[],page='home',filter='all',q='',size=32,mode=0,sub=0,deck=null,test=null,toastTimer,backFn=null,activeAudio,modalHandler=null;
const save=()=>{try{localStorage.setItem(K,JSON.stringify(s));persist=true}catch{persist=false;toast('暂时无法保存到本机，请在设置里导出进度。')}};
function stat(l=s.l){return s.log[today()]?.[l]||[0,0,0,0,0]}
function mark(i,l=s.l){let d=s.log[today()]??={};l=l||s.l;let a=d[l]??=[0,0,0,0,0];a[i]++;save();tools()}
function streak(){let k=s.log[today()]?0:1,v=0;while(s.log[today(-k++)])v++;return v}
function toast(msg){let e=$('notice');if(dlg.open&&!dlg.contains(e))dlg.appendChild(e);if(!dlg.open&&dlg.contains(e))document.body.appendChild(e);e.textContent=msg;e.className='on';clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.className='',2300)}
function show(t,body='',close=null,width=''){
  if(dlg.contains($('notice')))document.body.appendChild($('notice'));
  $('notice').className='';modalHandler=close;dlg.className=width;
  dlg.innerHTML='<div class="mhead between"><h2>'+t+'</h2>'+ico('close','X','关闭')+'</div><div class="inside">'+body+'</div>';
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;document.body.classList.add('locked');
}
function dismiss(refresh=true){if(dlg.contains($('notice')))document.body.appendChild($('notice'));if(dlg.open)dlg.close();modalHandler=null;document.body.classList.remove('locked');if(refresh)render()}
function close(){stopAudio();if(modalHandler){const fn=modalHandler;modalHandler=null;fn()}else dismiss()}
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
dlg.addEventListener('click',e=>{if(e.target===dlg){let b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
function stopAudio(){if('speechSynthesis'in window){if(activeAudio)activeAudio.onerror=null;window.speechSynthesis.cancel()}}
function say(txt){
  let err=()=>toast('未能播放，请在设备的文字转语音设置中添加日语语音。');
  if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window))return err();
  try{stopAudio();let u=activeAudio=new SpeechSynthesisUtterance(plain(txt));u.lang='ja-JP';u.rate=s.speed;let vs=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ja'));let v=vs.find(v=>v.localService)||vs[0];if(v)u.voice=v;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))err()};speechSynthesis.speak(u)}catch{err()}
}
if('speechSynthesis' in window)try{speechSynthesis.getVoices()}catch{}
const bookmark=(key,c='')=>ico('fav:'+key,'Bookmark',s.fav[key]?'取消收藏':'收藏',c+(s.fav[key]?' saved':''));
function favorite(k){if(s.fav[k])delete s.fav[k];else s.fav[k]=Date.now();save();document.querySelectorAll('[data-a="fav:'+k+'"]').forEach(n=>{n.outerHTML=bookmark(k)});toast(s.fav[k]?'已加入收藏':'已取消收藏');if(!dlg.open&&filter==='saved')listing()}
const nav=()=>{$('nav').innerHTML=Object.entries(tabs).map(([key,[icon,title]])=>'<a href="#'+key+'" '+(page===key?'class="active" aria-current="page"':'')+'>'+ic(icon)+'<span>'+title+'</span></a>').join('');tools()};
function tools(){$('tools').innerHTML='<button class="streak" data-a="stats" aria-label="查看学习记录"><svg class="flame" viewBox="0 0 24 26"><path d="M7.6 3c6 2 6 7 8 6 1.6-1 1.8-3 1.8-3C25 14 22 24 12 24 4 24 .7 17.6 3.4 12c1 1.4 1.5 1.5 2 1.5C4 7 9 7 7.6 3" fill="#f49447"/><path d="M11 11c3 3 6 5 5 9-.5 2-2.6 3-4.5 3-3.5 0-5-4-3-6.5 1-1.3 2.5-3 2.5-5.5" fill="#ffcf70"/></svg>'+streak()+' 天</button>'+ico('settings','Settings','学习设置')}
function segments(items,sel,act,cls='seg'){return '<div class="'+cls+'">'+items.map(([i,t])=>'<button data-a="'+act+':'+i+'" aria-pressed="'+(sel==i)+'" class="'+(sel==i?'on':'')+'">'+t+'</button>').join('')+'</div>'}
function levelbar(){return segments(levels.map(i=>[i,'N'+i]),s.l,'level')}
function title(t,info='',right=levelbar()){return '<div class="titlerow"><div class="flex"><h1>'+t+'</h1>'+(info?'<div class="todaydate">'+info+'</div>':'')+'</div>'+right+'</div>'}
function go(k){if(dlg.open)dismiss(false);if(location.hash!=='#'+k)location.hash=k;else route()}
function route(){let key=location.hash.slice(1);page=Object.hasOwn(tabs,key)?key:'home';if(dlg.open)dismiss(false);filter=pendingFilter||'all';pendingFilter='';q='';size=32;sub=0;stopAudio();window.scrollTo(0,0);render()}
const done=(l=s.l)=>L[l].filter(w=>s.w[w.i]).length;
const learned=(l=s.l)=>D[l].filter(g=>s.g[g.i]?.yes).length;
const due=(l=s.l)=>W.filter(w=>(!l||l===w.l)&&s.w[w.i]?.due<=Date.now()).sort((a,b)=>s.w[a.i].due-s.w[b.i].due);
const nextGrammar=()=>D[s.l].find(g=>!s.g[g.i]?.yes)||D[s.l][0];
const freeNew=(l=s.l)=>L[l].filter(w=>!s.w[w.i]);
function render(){
 if(!W.length)return;nav();document.title=tabs[page][1]+' · 小鸟日语';
 main.innerHTML=(persist?'':'<p class="note red mt">浏览器未开放储存，请在离开前导出进度。</p>')+({home,dict,words,grammar,kana})[page]();
 if(['words','grammar','dict'].includes(page))listing();
}
const sentenceBank=[
['{明日|あした}は{明日|あした}の{風|かぜ}が{吹|ふ}く。','明天自有明天的风。','明日'],
['{少|すこ}しずつ、{前|まえ}に{進|すす}もう。','一点一点，向前走吧。','少し'],
['{桜|さくら}の{花|はな}が{咲|さ}きました。','樱花开了。','桜'],
['{好|す}きこそ{物|もの}の{上手|じょうず}なれ。','热爱是最好的老师。','好き'],
['{急|いそ}がば{回|まわ}れ。','欲速则不达。','急ぐ'],
['{今日|きょう}もいい{天気|てんき}ですね。','今天天气也很好呢。','天気'],
['{千里|せんり}の{道|みち}も{一歩|いっぽ}から。','千里之行，始于足下。','道'],
['{夢|ゆめ}を{言葉|ことば}にしてみよう。','试着把梦想说出来吧。','夢'],
['{春|はる}はもうすぐそこです。','春天就在眼前。','春'],
['{風|かぜ}が{気持|きも}ちいいですね。','风吹得好舒服啊。','風'],
['{笑|わら}う{門|かど}には{福|ふく}{来|きた}る。','爱笑的人家福气多。','笑う'],
['{継続|けいぞく}は{力|ちから}なり。','坚持就是力量。','継続'],
['{今日|きょう}の{空|そら}は{青|あお}い。','今天的天空很蓝。','空'],
['{焦|あせ}らず、{自分|じぶん}のペースで。','别着急，按自己的节奏来。','自分'],
['{雨|あめ}のち{晴|は}れ。','雨后天晴。','雨'],
['{七転|ななころ}び{八起|やお}き。','跌倒七次，再站起来八次。','起きる'],
['{日々|ひび}の{努力|どりょく}が{実|みの}る。','日积月累的努力终会开花结果。','努力'],
['{海|うみ}まで{歩|ある}きませんか。','要不要一起走到海边？','海'],
['{出会|であ}いを{大切|たいせつ}に。','珍惜每一次相遇。','大切'],
['{旅|たび}は{道連|みちづ}れ、{世|よ}は{情|なさ}け。','旅途靠伙伴，处世靠人情。','旅'],
['{案|あん}ずるより{産|う}むが{易|やす}し。','事情做起来常比想象中容易。','心配'],
['{知|し}らない{町|まち}を{歩|ある}きたい。','想去陌生的小镇走一走。','町'],
['{好|す}きな{本|ほん}を{読|よ}もう。','读一本喜欢的书吧。','本'],
['{新|あたら}しい{一日|いちにち}が{始|はじ}まる。','新的一天开始了。','始まる']
];
let si=Math.abs(Math.floor((Date.parse(today())-Date.parse('2026-12-29'))/864e5)+6)%sentenceBank.length;
function sentence(){let [ja,cn,w]=sentenceBank[si];return '<div class="top between"><h2 class="flex">'+ic('Quote',1)+'每日一句</h2>'+ico('swap','RefreshCw','换一句')+'</div><div class="quote">'+ruby(ja)+'</div><p>'+cn+'</p><div class="bottom">'+speakBtn(ja,'朗读句子')+bookmark('s'+si)+ico('lookup:'+w,'BookOpen','查词 · '+w)+'</div>'}
function progress(l=s.l){return '<div class="grid3 stats">'+[[done(l),L[l].length,'已学单词'],[learned(l),D[l].length,'已学语法'],[L[l].filter(w=>s.w[w.i]?.box>=3).length,L[l].length,'熟记单词']].map(([a,b,n])=>'<div class="stat"><div class="between"><span class="note">'+n+'</span><div><b>'+count(a)+'</b><span class="note"> / '+count(b)+'</span></div></div>'+meter(a,b)+'</div>').join('')+'</div>'}
function home(){
 let l=s.l, a=stat(),g=nextGrammar(),n=due().length,un=freeNew().length,goal=Math.min(a[0]+un,s.goal),newDone=a[0]>=goal;
 let tasks=[['Layers','单词背诵',a[0]>goal?'已学 '+a[0]+' 个新词':a[0]+' / '+goal+' 个新词','study',newDone,newDone?'加练':'去背词'],['BookOpen','语法讲解',a[1]?'已学 '+a[1]+' 条语法':jp(g.title),'lesson:'+g.i,a[1]>0,a[1]?'继续学':'去学习'],['PencilLine','随堂测验',Math.min(a[2],5)+' / 5 题','quiz:mixed',a[2]>=5,a[2]>=5?'再测一次':'去测验']];
 if(n||a[3])tasks.push(['History','到期复习',n?n+' 个单词待复习':'已复习 '+a[3]+' 次','review',!n,n?'去复习':'再练习']);
 let num=tasks.filter(t=>t[4]).length,day=new Date(),complete=learned()===D[l].length;
 let h=g.n===1?['','瞬间的动作','一有结果就通知','趁现在行动','描述身边的人','初次见面'][l]:g.mean.replace(/（[^）]*）/g,'').split(/[，；、]/)[0]||g.title;
 if(h.length>13)h=g.title;
 let tok=g.n===1?['','〜が早いか','〜次第','〜うちに','名詞を修飾する','はじめまして'][l]:g.title;
 return title('今日学习',(day.getMonth()+1)+'月'+day.getDate()+'日 &nbsp; 星期'+'日一二三四五六'[day.getDay()])+
 '<section class="hero"><div class="herotext"><div class="eyebrow">'+tag(l,lvName[l])+'<span>'+(complete?'本级语法已学完':'第 '+pad(g.n)+' 课 &nbsp;/&nbsp; 共 '+D[l].length+' 课')+'</span></div><h2 class="'+(h.length>7?'long':'')+'">'+enc(complete?'温故知新':h)+'</h2><p class="subtitle" lang="ja">'+enc(complete?'復習しましょう':tok)+'</p><div class="actions">'+btn(complete?'quiz:grammar':'lesson:'+g.i,complete?'复习语法':g.n>1?'继续学习':'开始学习','Play')+btn('goto:grammar','课程目录','List','link')+'</div></div></section>'+
 '<div class="dash"><section class="panel"><div class="top between"><h2>今日任务</h2><div class="flex"><span class="count">'+num+' / '+tasks.length+'</span>'+meter(num,tasks.length)+'</div></div>'+
 tasks.map(([i,t,d,b,ok,txt],idx)=>'<div class="task"><div class="square sq'+idx+'">'+ic(i)+'</div><div class="spacer"><h3>'+t+(ok?' '+ic('CircleCheck'):'')+'</h3><p class="note">'+d+'</p></div>'+btn(b,txt,'','subbtn small')+'</div>').join('')+'</section><section id="daily" class="panel daily">'+sentence()+'</section></div>'+
 '<section class="panel dashend"><div class="between"><h2>N'+l+' 学习进度</h2>'+btn('stats','学习记录','ChartColumn','link')+'</div>'+progress()+'</section>'
}
const hira=t=>t.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s　'’・.〜～~…－-]/g,'');
const syllables=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や ゆ よ','らりるれろ','わ   を','ん    ','がぎぐげご','ざじずぜぞ','だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'];
const roman='a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya _ yu _ yo ra ri ru re ro wa _ _ _ wo n _ _ _ _ ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po'.split(' ');
const kanaGroups=[[],[],[]],kr={},kata=t=>t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
syllables.forEach((r,k)=>{[...r].forEach((c,i)=>{const ro=roman[k*5+i];if(c!==' ')kr[c]=ro;kanaGroups[k<11?0:1].push(c===' '?null:[c,kata(c),ro])})});
[...'きしちにひみりぎじびぴ'].forEach((p,i)=>{[...'ゃゅょ'].forEach((c,j)=>{const ro='ky sh ch ny hy my ry gy j by py'.split(' ')[i]+'auo'[j];kr[p+c]=ro;kanaGroups[2].push([p+c,kata(p+c),ro])})});
Object.assign(kr,{ぁ:'a',ぃ:'i',ぅ:'u',ぇ:'e',ぉ:'o',ゔ:'vu',ふぁ:'fa',ふぇ:'fe',ふぃ:'fi',ふぉ:'fo',てぃ:'ti',でぃ:'di',うぃ:'wi',うぇ:'we',うぉ:'wo',ちぇ:'che',しぇ:'she',じぇ:'je',つぁ:'tsa',でゅ:'dyu',ゔぁ:'va',ゔぃ:'vi',ゔぇ:'ve',ゔぉ:'vo',とぅ:'tu',どぅ:'du',ふゅ:'fyu',ぢゃ:'ja',ぢゅ:'ju',ぢょ:'jo',ぃぇ:'ye'});
function romaji(x){let r=hira(x),out='',gem=false;for(let n=0;n<r.length;n++){const a=r[n];if(a==='っ'){gem=true;continue}let p=kr[r.slice(n,n+2)];if(p)n++;else p=a==='ー'?out.slice(-1):kr[a]||a;if(gem&&p)out+=p.startsWith('ch')?'t':p[0];gem=false;out+=p}return out}
const readW=w=>w.w==='は'&&w.p==='助词'?'わ':w.w==='へ'&&w.p==='助词'?'え':w.w==='を'?'お':w.r;
const normRom=r=>r.replaceAll('ō','ou').replaceAll('ū','uu').replaceAll('ā','aa').replaceAll('ī','ii').replaceAll('ē','ee').replaceAll('ou','o').replace(/([aeiou])\1/g,'$1');
const biz='見積書 納期 見積り 発注 受注 注文書 取引先 仕入先 仕入れ 調達 購買 納品 請求書 支払い 単価 値引き 工数 外注 業務委託 検収 稟議 支払条件 在庫 仕様書 値上げ 税抜き 税込み 契約書 締め切り お世話になっております 取り急ぎ 恐れ入ります'.split(' ');
let byTerm=new Map();
function init(words,gram){
 W=words.map(([l,w,r,z,p,ro,ja,tr,aka],i)=>{
  const obj={l,w,r,z,p,ro:ro||romaji(r),ja,tr,aka,i};if(p==='助词'&&['は','へ','を'].includes(w))obj.ro=romaji(readW(obj));
  obj.keys=[w,r,...aka,obj.ro].map(hira);obj.zh=hira(z);obj.rm=normRom(hira(obj.ro));
  for(let a of [w,...aka])if(!byTerm.has(a))byTerm.set(a,obj);
  return obj
 });
 let ns=[0,0,0,0,0,0];
 G=gram.map(([l,title,mean,form,body,ja,cn,other,why],i)=>({i,l,n:++ns[l],title,mean,form,body,ja,cn,other,why,answer:ja.match(/【(.+?)】/)[1],keys:hira(title+' '+mean+' '+form+' '+plain(ja))}));
 for(const l of levels){L[l]=W.filter(w=>w.l===l);D[l]=G.filter(g=>g.l===l)}
 T=biz.map(w=>byTerm.get(w)).filter(Boolean);
 window.onhashchange=route;route()
}
function findWords(txt,src){
 const k=hira(txt);if(!k)return src;
 const cols=[[],[],[],[],[],[],[],[]],nr=normRom(k),eng=/^[a-zāūēōī]+$/.test(k);
 let verb=[];
 if(k.match(/(?:ました|ませんでした|ません|ましょう|ます|ています|ている|たい|ない|った|って|た|て|かった|くない|でした|です)$/)){
 let a=k.replace(/(?:ませんでした|ました|ません|ましょう|ます|たい|ない|ています|ている|た|て|かった|くない|でした|です)$/,'');
 const end='いきぎしちにびみりわかがさたなばまら',idx=end.indexOf(a.slice(-1));
 verb=[a,a+'る',a+'い',a.replace(/し$/,'する'),a.replace(/き$/,'くる'),a.replace(/来$/,'来る')];
 if(idx>=0)verb.push(a.slice(0,-1)+'うくぐすつぬぶむるうくぐすつぬぶむる'[idx]);
 if(a.endsWith('っ'))verb.push(...[...'うるつく'].map(e=>a.slice(0,-1)+e))
 }
 for(let w of src){let keys=w.keys,score=keys[0]===k?0:keys.includes(k)?1:w.zh===k?2:eng&&w.rm===nr?2:verb.length&&keys.some(u=>verb.includes(u))?3:w.zh.split(/[；，、（。]/).includes(k)?4:keys.some(u=>u.startsWith(k))?5:w.zh.startsWith(k)?5:keys.some(u=>u.includes(k))?6:w.zh.includes(k)?7:-1;
 if(score>=0)cols[score].push(w)}
 return cols.flat()
}
function searchBar(ph){return '<div class="search">'+ic('Search')+'<input id="query" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="搜索" placeholder="'+ph+'" value="'+enc(q)+'">'+ico('clear','X','清空搜索',q?'':'hide')+'</div>'}
function wordRow(w,extra=false){
 let p=s.w[w.i],info=p?(p.due<=Date.now()?'待复习':p.box>=3?'已熟记':'学习中'):'未学';
 return '<div class="word"><button class="entry txt" data-a="word:'+w.i+'"><span class="wtop"><b lang="ja">'+enc(w.w)+'</b> '+tag(w.l)+'</span><span class="note" lang="ja">'+enc(w.r)+'</span><span class="meaning">'+enc(w.z)+'</span>'+(extra?'<span class="tiny">'+info+'</span>':'')+'</button>'+speakBtn(readW(w)) +bookmark('w'+w.i)+'</div>'
}
function dict(){return title('日中辞书','收录 '+count(W.length)+' 个词条','')+
 '<div class="panel">'+searchBar('日语、假名、罗马音或中文释义')+'<div class="mt8" id="list"></div></div>'}
function chips(arr,act,selected){return segments(arr,selected,act,'chiprow')}
function listHead(name,arr){return '<div class="between listhead"><h3>'+name+'</h3><span class="note">'+count(arr.length)+' 条</span></div>'}
const empty=(msg,t='',a='')=>'<div class="empty"><img src="bird.svg" alt=""><p>'+msg+'</p>'+(t?btn(a,t,'','subbtn small'):'')+'</div>';
function listWords(arr,study=false){return arr.slice(0,size).map(w=>wordRow(w,study)).join('')+more(arr)}
function more(arr){return size<arr.length?'<div class="center mt">'+btn('more','加载更多（剩余 '+count(arr.length-size)+'）','','subbtn small')+'</div>':''}
function grammar(){
 const l=s.l,a=learned();
 return title('语法讲堂','',levelbar())+'<div class="panel"><div class="between mb"><div><h2>N'+l+' '+lvName[l]+'课程</h2><p class="note mt8">已学 '+a+' / '+D[l].length+' 课</p></div>'+btn('quiz:grammar','语法测验','PencilLine','subbtn small')+'</div>'+meter(a,D[l].length)+'<div class="mt">'+searchBar('搜索句型、用法或例句')+'</div><div id="list"></div></div>'
}
function words(){let n=due(0).length;return title('单词本','',levelbar())+
 '<div class="panel mb"><div class="between wraprow"><div><h2>N'+s.l+' '+lvName[s.l]+'词汇</h2><p class="note mt8">已学 '+done()+' / '+count(L[s.l].length)+' 词 · 全部级别有 '+n+' 词到期</p></div><div class="actions">'+btn('study','背新词','Layers','btn small')+btn('allrev','复习'+(n?' '+n:''),'History','subbtn small')+btn('quiz:words','测验','PencilLine','subbtn small')+'</div></div><div class="mt">'+meter(done(),L[s.l].length)+'</div></div>'+
 '<section class="panel">'+searchBar('在当前词表中搜索')+'<div id="list"></div></section>'}
function wordList(){
 let data=filter==='saved'?W.filter(w=>s.fav['w'+w.i]).sort((a,b)=>s.fav['w'+b.i]-s.fav['w'+a.i]):filter==='biz'?T:filter==='wrong'?W.filter(w=>s.wrong['w'+w.i]||s.w[w.i]?.box===0):filter==='due'?due(0):filter==='known'?L[s.l].filter(w=>s.w[w.i]):filter==='new'?freeNew():L[s.l];
 return findWords(q,data)
}
function grammarList(){
 let k=hira(q),arr=filter==='saved'?G.filter(g=>s.fav['g'+g.i]):filter==='wrong'?G.filter(g=>s.wrong['g'+g.i]):filter==='known'?D[s.l].filter(g=>s.g[g.i]?.yes):filter==='new'?D[s.l].filter(g=>!s.g[g.i]?.yes):D[s.l];
 return k?arr.filter(g=>g.keys.includes(k)):arr
}
function listing(){
 let e=$('list');if(!e)return;let txt='';
 if(page==='dict'){
  if(!q.trim()){
    const prompts=['こんにちは','桜','食べる','勉強','猫','ありがとう','見積書','木漏れ日'];
    txt='<div class="chiprow mb"><span class="note">试试</span>'+prompts.map(w=>btn('query:'+w,jp(w),'','chip')).join('')+'</div>';
    if(s.recent.length)txt+='<div class="between mt"><h3>最近查过</h3>'+btn('clearRec','清空','','link')+'</div><div class="chiprow mb">'+s.recent.map(i=>btn('word:'+i,jp(W[i].w),'','chip')).join('')+'</div>';
    let rec=[...L[s.l].slice(0,5),...T.slice(0,2)];txt+='<h3 class="mt">推荐词条</h3>'+rec.map(w=>wordRow(w)).join('')
  }else{
   let arr=findWords(q,W),ms=G.filter(g=>hira(g.title).includes(hira(q))).slice(0,4);
   txt+=listHead('查询结果',arr);
   if(ms.length)txt+='<div class="chiprow"><span class="tiny">相关语法</span>'+ms.map(g=>btn('lesson:'+g.i,jp(g.title),'','chip')).join('')+'</div>';
   txt+=arr.length?listWords(arr):empty('词库里没有这个词，试试词典形、假名或更短的词。','清空搜索','clear')
  }
 }else if(page==='grammar'){
   let arr=grammarList();
   txt=chips([['all','全部课程'],['new','未学'],['known','已学'],['saved','全部收藏'],['wrong','错题']], 'filter',filter)+
   (arr.length?'<div class="grid2 lessons">'+arr.slice(0,size).map(g=>'<div class="lesson"><button class="txt" data-a="lesson:'+g.i+'"><div class="flex">'+tag(g.l)+'<span class="tiny">第 '+pad(g.n)+' 课</span>'+(s.g[g.i]?.yes?'<span class="tiny green">'+ic('Check')+' 已学</span>':'')+'</div><h3 lang="ja">'+enc(g.title)+'</h3><p class="note">'+enc(g.mean)+'</p></button>'+bookmark('g'+g.i)+'</div>').join('')+'</div>'+more(arr):empty(q?'没有找到相关语法。':filter==='wrong'?'暂无语法错题，去试试小测验吧。':'这里还没有记录。','查看全部','unfilter'))
 }else{
   let arr=wordList();
   txt=chips([['all','N'+s.l+' 词表'],['new','未学'],['known','已学'],['due','到期'],['saved','全部收藏'],['wrong','错词'],['biz','职场采购']], 'filter',filter);
   if(arr.length)txt+='<div class="between listhead"><span class="note">'+count(arr.length)+' 个单词</span><div class="flex">'+btn('studylist','背这组','Play','link')+btn('quiz:list','测这组','PencilLine','link')+'</div></div>'+listWords(arr,true);
   else txt+=empty(q?'没有找到相关单词。':filter==='saved'?'在词条旁点书签，就会收藏到这里。':filter==='due'?'暂时没有到期的单词。':filter==='wrong'?'暂时没有错词。':'当前列表为空。','查看词表','unfilter')
 }
 e.innerHTML=txt;document.querySelector('[data-a="clear"]')?.classList.toggle('hide',!q)
}
function expr(w){return !w.ja?'':'<div class="box example mt"><div class="between"><span class="note">例句</span>'+speakBtn(w.ja,'朗读例句')+'</div><p class="jaex">'+ruby(w.ja)+'</p>'+(typeof w.tr==='string'&&w.tr?'<p class="note mt8">'+enc(w.tr)+'</p>':typeof w.tr==='number'&&w.tr?'<a class="tiny green" rel="noopener noreferrer" target="_blank" href="https://tatoeba.org/sentences/show/'+w.tr+'">Tatoeba #'+w.tr+' · 查看原句</a>':'')+'</div>'}
const readLine=w=>'<div class="reading">'+jp(w.r)+(s.rom?' <span> '+enc(w.ro)+'</span>':'')+'</div>';
function wordDetail(w,ret=null){
  s.recent=[w.i,...s.recent.filter(i=>i!==w.i)].slice(0,10);save();
  let a=s.w[w.i],gl=G.filter(g=>lessonWords[g.i].includes(w.i)).slice(0,3);
  show('词条详情','<div class="between"><div class="flex">'+tag(w.l)+'<span class="note">'+enc(w.p)+'</span></div><div class="flex">'+speakBtn(readW(w))+bookmark('w'+w.i)+'</div></div><div class="bigword" lang="ja">'+enc(w.w)+'</div>'+readLine(w)+'<p class="definition">'+enc(w.z)+'</p>'+(w.aka.length?'<p class="note">其他写法　'+jp(w.aka.join('、'))+'</p>':'')+expr(w)+
 (gl.length&&!ret?'<div class="chiprow"><span class="note">相关语法</span>'+gl.map(g=>btn('fromword:'+g.i+','+w.i,jp(g.title),'','chip')).join('')+'</div>':'')+
 (a?'<p class="note mt">已背 '+a.n+' 次 · '+(a.due>Date.now()?'下次复习 '+when(a.due):'已到复习时间')+'</p>':'')+
 '<div class="actions mt">'+(ret?btn('close','返回','','subbtn'):'')+btn('single:'+w.i,a?'再背一遍':'开始背诵','Layers')+'</div>',ret)
}
const lessonWords=[[0,5],[16,458],[19,112],[2,22],[638,7,0],[26,0,478],[26,0,215],[25,30,36,140],[278,35,468],[629,43,0],[30,215,509,108],[19,1192,482],[33,462,226,678],[380,286,386],[677,628,36,7722,484],[632,37,7614,127],[0,595,375,40],[336,7696,571],[277,603,204],[19,11,43],[277,51,42],[58,259,204],[246,6,50],[17,9924,43],[97,593,587],[112,3,577,109,45],[18,363,11,43],[10978,225,49],[577,10710,41,1071],[73,549],[2284,9167,43],[57,3,1061,43],[36,48],[613,466,12442,231],[663,656,471,380,36,48],[25,534,575],[33,102,545],[33,653,1132],[672,231,52,41],[16,1428,571],[424,379],[19,3,611,308],[16,87,107],[17,1192,491,239,463],[634,416,121,462,53],[363,58,456],[645,256,40],[215,680,36,118],[19,0,571,36],[12557,462,543,709],[17,44,575],[340,925,776,1226],[16,458,603,127],[554,317,363,44],[17,620,75,987,721,1138],[375,46,380,77],[19,463,1107,49],[17,15,348,109,45,43],[9977,266,676,219],[10047,791,282],[458,36,48,109,45],[246,12558,361],[0,530,321],[18,561,143,48],[1514,277,305],[854,471,2262],[12,3413,161,2374,9801,337],[84,653,571],[614,458,611,43,709],[1226,440,275,721],[9167,43,617,12559],[489,1044,241,571],[57,175,504],[481,131,327,1586,378],[16,2509,302],[17,458,11,44],[17,613,239,860,463],[6823,385,791,210],[17,1226,3624,2523],[4383,58,670,446],[7964,564,56,982],[541,3,2658],[663,530,321,168],[2,402,1120],[93,76,1329,49],[1329,416,48],[19,1095,41],[6,50,1075],[652,4079,1735,620,75],[1223,17,697,75],[13,55,2],[17,1226,204,74,385],[0,2,787],[2,1,402,49],[595,337,6,50],[73,1904,47],[2095,3842,42],[3993,94,1568],[82,3878,3301],[603,656,204],[615,206,39,4046],[1226,1901,2563,495,291],[805,277,623,305],[7735,46,847,1206,1196],[170,12442,231],[495,120,463],[383,225,302],[677,48,1193,194],[2906,233,41],[10003,1085,362,758,49],[211,10785,2218],[1045,10972,1034,285],[57,204,620,1180],[1514,1134,497,356],[471,933,4527,15,8910],[11467,5914,7853,6265,2348,2471],[554,1090,925],[11592,316,305,212],[1992,2719,2642],[2112,12194,237],[6,143,152,48],[426,475,327,206],[632,4498,450,37,44],[10482,7857,111,4509],[284,1223,440,697,75],[4096,645,257,1034],[2,723,1009,385],[12560,1025,1575,1085],[3332,619,985,2609,724,5505],[538,3,163,575],[554,515,1428],[678,506,40],[233,0,1340],[656,719,981],[627,663],[121,11386,12561],[256,538,258],[1010,7964,944],[1752,2173,501],[12,1826,12562,1217],[10706,84,1614,12563,880],[4567,12233,2435,2135],[2398,1740,1338,11441],[3815,819,723],[1096,10167,5449,722],[380,226,8362,1000,2694],[7856,1568,12089],[987,1138,17,87],[1173,2500],[1836,3834,2212,1691],[1504,11382,2617,1808,1088],[12564,1339,2726],[5819,5028,3394,777,3006],[1081,6712,5055,1347],[12125,1570,571,212],[7177,9737,2772,533],[3784,6884,3714],[2262,2160,3677,3011],[12006,4619,6840,749],[722,1900,3004,9225,880],[635,282,911,524],[5180,9305,5009,2432],[1478,1567,2261,12565],[10811,4308,12566,1226,2024],[1930,5562,837,740,3956],[1752,4796,9581,1034],[713,3941,6893],[1340,160,12120],[246,1,2435,722],[10811,9388,2253,5853,1470],[1438,925,58,996],[708,554,996,720],[57,250,1994,241],[1619,1470,9496,12233],[1044,1187,1339],[651,42,1782,6506,1970],[17,3003,113],[9801,6552,4513,12567,769,2473],[3003,2030,12568],[7874,1562,2537,887],[9925,172,7530],[121,604,747,2267],[215,1044,1209,547],[595,12569,623,2518],[2313,1708,1178,2359],[241,942,571],[1943,2485,12293],[3759,1021,2322],[806,7856,1092,1988],[2086,4869,102,6362],[2035,708,47],[2036,71,738,2687],[2129,2344,2513,103],[2106,2719,5066,8212],[12,1944,183],[12570,17,12233,996],[1056,534,2786],[2538,45,931],[9977,988,676,2779],[716,471,616,3800,46],[2173,1339,1562],[12571,1149,857,2622,183],[3629,6268,291,1062,4989,3647],[663,212,215,194,92,206],[9977,1152,1230,2927,4136],[6721,6193,1509,2451,3467],[10811,440,1979,1173,3006],[11244,4554,2093,12572,3850],[960,9737,342,1857,571],[5020,1808,361,893],[251,337,9234,10437,168],[12573,12574,2060,6791,12179,9665],[5689,2556,6893,2374,3246],[9977,1187,1930,5354],[5552,6721,1062,3905],[2596,1617,12575,1625],[6212,242,288],[1517,12576,385,754],[855,1511,15,1075],[1126,1081,203],[164,2526,58,981],[7857,5761,1109,4281,777,3542],[2313,1806,1091,12577,6616],[38,3143,1425,3779],[37,206,327,1441],[9612,12527,5819,7871],[119,77,1144,2772,2238],[109,12578,12579],[7860,2274,2392,754],[1806,413,2261,12580],[258,1205,663,635,514],[7833,623,1793,1324,2401],[613,12581,664,1770],[84,655,174,502,12582],[211,992,51,42,630],[2896,121,5341,12583,1114],[1783,5122,2093,11702,841],[312,94,12584,1707],[602,10436,2947,1383],[2858,219,12442,4010,2830],[877,2100,1688,2774,1682],[12585,6004,1852,5108,3818],[11467,12586,4792],[9506,4796,2556,7869,1424],[1582,3362,3337,1518,1706,12587],[3800,3893,1021,1669,46],[1575,2087,3624,710],[10341,262,1783,146,12588],[5203,6612,2212,7091],[479,12589,12590],[11828,678,1432,1056,1843],[9977,2684],[2617,726,1179,233,12591],[645,635,613,12592],[3881,12593,718],[1193,48,12578,128,952],[37,571,542],[530,4513,613,1710],[211,650,1021,46],[1437,1923,1226,446],[11592,5985,12502,325,1113],[12594,3806,3384,2629],[6409,3003,981],[6672,2550,2724,644,1379],[6644,4070,1567,7113,10921],[236,3759,9189,1366]];
const annotated={"0":["{私|わたし}は{留学生|りゅうがくせい}","です","。"],"1":["{今日|きょう}は{休|やす}み","じゃありません","。"],"2":["{昨日|きのう}は{日曜日|にちようび}","でした","。"],"3":["「{田中|たなか}さんは{先生|せんせい}です","か","。」「はい、そうです。」"],"4":["{姉|あね}は{会社員|かいしゃいん}です。{私|わたし}","も","{会社員|かいしゃいん}です。"],"5":["これは{私|わたし}","の","{辞書|じしょ}です。"],"6":["","これ","は{私|わたし}のかばんです。"],"7":["すみません、","この","{本|ほん}はいくらですか。"],"8":["「トイレは","どこ","ですか。」「あそこです。」"],"9":["「だれが{行|い}きますか。」「{私|わたし}","が","{行|い}きます。」"],"10":["このかばんはあまり","{重|おも}くない","です。"],"11":["{昨日|きのう}の{試験|しけん}は","{難|むずか}しかった","です。"],"12":["ここはとても","{静|しず}かな","{町|まち}です。"],"13":["この{部屋|へや}は","{広|ひろ}くて","、{明|あか}るいです。"],"14":["{机|つくえ}の{上|うえ}に{本|ほん}が{二冊|にさつ}","あります","。"],"15":["{庭|にわ}に{猫|ねこ}が{一匹|いっぴき}","います","。"],"16":["{私|わたし}は{日本|にほん}の{音楽|おんがく}","が","{好|す}きです。"],"17":["{切手|きって}を{五|ご}","{枚|まい}","{買|か}います。"],"18":["{毎朝|まいあさ}、{六時|ろくじ}に{家|いえ}を","{出|で}ます","。"],"19":["{昨日|きのう}は{学校|がっこう}へ","{行|い}きませんでした","。"],"20":["{毎朝|まいあさ}、{水|みず}","を","{飲|の}みます。"],"21":["{電車|でんしゃ}は{午前|ごぜん}{九時|くじ}","に","{出|で}ます。"],"22":["{私|わたし}は{図書館|としょかん}","で","{日本語|にほんご}を{勉強|べんきょう}します。"],"23":["{明日|あした}、{大阪|おおさか}","へ","{行|い}きます。"],"24":["{授業|じゅぎょう}は{九時|くじ}","から","{十二時|じゅうにじ}までです。"],"25":["{日曜日|にちようび}に{友達|ともだち}","と","{一緒|いっしょ}に{映画|えいが}を{見|み}ます。"],"26":["{毎日|まいにち}、バス","で","{学校|がっこう}に{行|い}きます。"],"27":["{私|わたし}は{母|はは}","に","{手紙|てがみ}を{書|か}きました。"],"28":["「{一緒|いっしょ}に{昼|ひる}ご{飯|はん}を{食|た}べ","ませんか","。」「ええ、ぜひ。」"],"29":["「{少|すこ}し{休|やす}みませんか。」「ええ、{休|やす}み","ましょう","。」"],"30":["いつか{京都|きょうと}に","{行|い}きたい","です。"],"31":["{駅|えき}まで{友達|ともだち}を","{迎|むか}えに","{行|い}きます。"],"32":["この{本|ほん}を","{読|よ}んで","ください。"],"33":["{朝|あさ}{六時|ろくじ}に","{起|お}きて","、{顔|かお}を{洗|あら}いました。"],"34":["{弟|おとうと}は{今|いま}、{自分|じぶん}の{部屋|へや}で{本|ほん}を","{読|よ}んでいます","。"],"35":["すみません、もう{一度|いちど}","{言|い}って","ください。"],"36":["ここで{写真|しゃしん}を","{撮|と}っても","いいですか。"],"37":["ここに{車|くるま}を","{止|と}めては","いけません。"],"38":["{手|て}を","{洗|あら}ってから","、ご{飯|はん}を{食|た}べましょう。"],"39":["{今日|きょう}は{何|なに}も","{買|か}わない","。"],"40":["ここでたばこを","{吸|す}わないで","ください。"],"41":["{昨日|きのう}、{友達|ともだち}と{海|うみ}で","{泳|およ}いだ","。"],"42":["{今日|きょう}は{天気|てんき}が","いい","。"],"43":["{明日|あした}は{試験|しけん}です","から","、{今晩|こんばん}は{早|はや}く{寝|ね}ます。"],"44":["この{店|みせ}は{小|ちい}さいです","が","、{料理|りょうり}はとてもおいしいです。"],"45":["バス","より","{電車|でんしゃ}のほうが{速|はや}いです。"],"46":["{一年|いちねん}の{中|なか}で{春|はる}が","いちばん","{好|す}きです。"],"47":["かばんの{中|なか}に{本|ほん}","や","ノートなどがあります。"],"48":["これは{昨日|きのう}{私|わたし}が","{買|か}った","{本|ほん}です。"],"49":["このアプリはとても","{便利|べんり}だ","と{思|おも}います。"],"50":["{山田|やまだ}さんは、{明日|あした}は{来|こ}られない","と","{言|い}っていました。"],"51":["「どうして{急|いそ}ぐんですか。」「もうすぐ{会議|かいぎ}","なんです","。」"],"52":["{今日|きょう}は{休|やす}み","なので","、{家|いえ}にいます。"],"53":["{一時間|いちじかん}も{待|ま}った","のに","、バスは{来|き}ませんでした。"],"54":["{明日|あした}、{雨|あめ}が","{降|ふ}っても","、{試合|しあい}は{予定|よてい}どおり{行|おこな}います。"],"55":["{音楽|おんがく}を","{聞|き}きながら","、{部屋|へや}を{掃除|そうじ}します。"],"56":["{昨日|きのう}、","{寝|ね}る{前|まえ}に","{日記|にっき}を{書|か}きました。"],"57":["{明日|あした}は{仕事|しごと}が","{終|お}わった{後|あと}で","、{映画|えいが}を{見|み}に{行|い}きます。"],"58":["","{子|こ}どものとき","、よく{川|かわ}で{遊|あそ}びました。"],"59":["{富士山|ふじさん}に{一度|いちど}","{登|のぼ}ったことが","あります。"],"60":["{休|やす}みの{日|ひ}は{本|ほん}を","{読|よ}んだり","、{映画|えいが}を{見|み}たりします。"],"61":["この{図書館|としょかん}では、{電子書籍|でんししょせき}を","{借|か}りることが","できます。"],"62":["{私|わたし}は{自転車|じてんしゃ}に","{乗|の}れます","。"],"63":["{毎日|まいにち}{練習|れんしゅう}して、{漢字|かんじ}が","{読|よ}めるように","なりました。"],"64":["{健康|けんこう}のために、{毎朝|まいあさ}{歩|ある}く","ようにしています","。"],"65":["よく{考|かんが}えて、{自分|じぶん}で{留学|りゅうがく}する","ことにしました","。"],"66":["{会社|かいしゃ}の{方針|ほうしん}で、{来月|らいげつ}から{全員|ぜんいん}が{在宅|ざいたく}で{働|はたら}く","ことになりました","。"],"67":["{今年|ことし}は{車|くるま}を","{買|か}わないつもり","です。"],"68":["{次|つぎ}の{休|やす}みは、{海|うみ}に","{行|い}こう","と{思|おも}います。"],"69":["{会議|かいぎ}は{午後|ごご}{三時|さんじ}に","{始|はじ}まる{予定|よてい}","です。"],"70":["「{京都|きょうと}に{行|い}きたいです。」「{京都|きょうと}","なら","、{秋|あき}がおすすめです。」"],"71":["もっと{値段|ねだん}が","{安|やす}ければ","、{買|か}いたいです。"],"72":["{駅|えき}に","{着|つ}いたら","、{電話|でんわ}してください。"],"73":["このボタンを{押|お}す","と","、ドアが{自動|じどう}で{開|あ}きます。"],"74":["{今日中|きょうじゅう}にこの{書類|しょるい}を","{出|だ}さなければ","なりません。"],"75":["{明日|あした}は{休|やす}みですから、{学校|がっこう}へ","{来|こ}なくても","いいです。"],"76":["{明日|あした}は{朝|あさ}が{早|はや}いから、{今夜|こんや}は{早|はや}く","{寝|ね}た","ほうがいいですよ。"],"77":["サイズが{分|わ}からないので、{一度|いちど}","{着|き}てみても","いいですか。"],"78":["{明日|あした}の{会議|かいぎ}のために、{今|いま}のうちに{資料|しりょう}を","{印刷|いんさつ}しておきます","。"],"79":["うっかり{電車|でんしゃ}に{傘|かさ}を","{忘|わす}れてしまいました","。"],"80":["お{客|きゃく}さんのために、テーブルに{花|はな}が","{飾|かざ}ってあります","。"],"81":["{私|わたし}が{困|こま}っていたとき、{友達|ともだち}が{私|わたし}を","{助|たす}けてくれました","。"],"82":["{私|わたし}は{弟|おとうと}に{自転車|じてんしゃ}の{乗|の}り{方|かた}を","{教|おし}えてあげました","。"],"83":["{私|わたし}は{先生|せんせい}に{作文|さくぶん}を","{直|なお}してもらいました","。"],"84":["このペンは{軽|かる}くて、{字|じ}が","{書|か}きやすい","です。"],"85":["{字|じ}が{小|ちい}さすぎて、","{読|よ}みにくい","です。"],"86":["{昨日|きのう}はケーキを","{食|た}べすぎました","。"],"87":["これからも{日本語|にほんご}の{勉強|べんきょう}を","{続|つづ}けていきます","。"],"88":["{空|そら}が{真|ま}っ{暗|くら}です。{今|いま}にも{雨|あめ}が","{降|ふ}りそうです","。"],"89":["{天気予報|てんきよほう}によると、{明日|あした}は{雪|ゆき}が","{降|ふ}るそうです","。"],"90":["あの{人|ひと}は{新|あたら}しい{先生|せんせい}","かもしれません","。"],"91":["{明日|あした}の{会議|かいぎ}に{出|で}られる","かどうか","、まだ{分|わ}かりません。"],"92":["{私|わたし}は{先生|せんせい}に","{褒|ほ}められました","。"],"93":["{先生|せんせい}は{学生|がくせい}に{作文|さくぶん}を","{書|か}かせました","。"],"94":["{日本|にほん}で","{働|はたら}くために","、{日本語|にほんご}を{勉強|べんきょう}しています。"],"95":["すみません、もう{少|すこ}しゆっくり","{話|はな}していただけませんか","。"]};
let lessonNow=null;
function lesson(g,ret=null,exMode=false,answer=null){
 const ja=plain(g.ja),parts=annotated[g.i]||g.ja.split(/[【】]/),keys=lessonWords[g.i].map(i=>W[i]),correct=answer===g.answer;
 lessonNow={g,ret};
 let header='<div class="between"><div class="flex">'+tag(g.l)+'<span class="note">第 '+pad(g.n)+' 课</span></div>'+bookmark('g'+g.i)+'</div>';
 let b=header+'<h2 class="point" lang="ja">'+enc(g.title)+'</h2><p class="green">'+enc(g.mean)+'</p>';
 if(!exMode){
 b+='<div class="box mt"><b class="label">接续</b><p class="mt8">'+enc(g.form)+'</p></div><h3 class="mt mb8">用法讲解</h3><p class="detail">'+enc(g.body)+'</p><div class="box example mt"><div class="between"><b class="label">例句</b>'+speakBtn(ja)+'</div><p class="jaex" lang="ja">'+ruby(parts[0])+'<mark>'+ruby(parts[1])+'</mark>'+ruby(parts[2])+'</p><p class="note mt8">'+enc(g.cn)+'</p></div>';
 if(keys.length)b+='<div class="chiprow"><span class="tiny">例句查词</span>'+keys.map(w=>btn('inword:'+w.i,jp(w.w),'','chip')).join('')+'</div>';
 b+='<div class="actions mt">'+btn('try','做一道练习','PencilLine')+(s.g[g.i]?.yes?btn('next','下一课','','subbtn'):'')+'</div>'
 }else{
 b=header+'<h2 class="mt">选择正确的表达</h2><p class="jaex mt" lang="ja">'+ruby(parts[0])+'<mark>'+(answer?enc(g.answer):'　　　')+'</mark>'+ruby(parts[2])+'</p><p class="note mt8">'+enc(g.cn)+'</p>';
 if(answer===null)b+=options(shuffle([g.answer,...g.other.split('|')]),'lanswer')+btn('reread','回看讲解','BookOpen','link mt');
 else{
  b+=feedback(correct,answer,g.answer,g.why)+(correct?'<div class="actions mt">'+btn('next',g.n===D[g.l].length?'本级课程目录':'下一课','BookOpen')+btn('close','完成','','subbtn')+'</div>':'<div class="actions mt">'+btn('try','再试一次','RotateCcw')+btn('reread','回看讲解','','subbtn')+'</div>')
 }
 }
 show(exMode?'随堂练习':'语法讲解',b,ret,'wide')
}
function recordG(g,ok){const key='g'+g.i;let known=s.g[g.i]?.yes;if(ok){s.g[g.i]={yes:true,day:today()};delete s.wrong[key];if(!known)mark(1,g.l)}else s.wrong[key]=true;save()}
const dayms=864e5;
function reviewSet(all=false){let list=due(all?0:s.l);return list.length?list:W.filter(w=>(all||s.l===w.l)&&s.w[w.i]).sort((a,b)=>s.w[a.i].due-s.w[b.i].due)}
function study(){
 if(s.draft&&s.draft.l===s.l&&s.draft.day===today()&&s.draft.ids.length){deck={...s.draft,ids:s.draft.ids.slice()};card();return}
 let a=freeNew(),plan=s.goal-stat()[0];
 if(!a.length)return startDeck(reviewSet(),'巩固练习');
 startDeck(a.slice(0,plan>0?plan:s.goal),plan>0?'新词学习':'加练新词',true)
}
function startDeck(list,label,mainDeck=false,ret=null,lim=s.goal){
 if(!list.length)return show('复习计划',empty('还没有学过的单词。先从一组新词开始吧。','开始背词','study'));
 const ids=list.slice(0,lim).map(w=>w.i);
 deck={ids,label,total:ids.length,completed:0,again:0,good:0,seen:[],l:s.l,day:today(),mainDeck};backFn=ret;checkpoint();card();
}
function checkpoint(){if(deck.mainDeck){s.draft=deck.ids.length?{...deck}:null;save()}}
const gapText=(n)=>n<dayms?'10 分钟':n/dayms+' 天';
function interval(w,k){
 const stage=s.w[w.i]?.box||0,box=k===0?0:k===1?Math.max(1,stage-1):Math.min(7,stage+1);
 let wait=k===0?6e5:k===1?dayms:[1,2,4,8,16,30,60,120][box]*dayms;return {box,wait}
}
function card(open=false){
 const d=deck;if(!d.ids.length){
 show('本组完成','<div class="success"><img src="sparrow.webp" alt=""><h2>这一组学完了！</h2><p class="note mt8">已练 '+d.completed+' 个词 · 重学 '+d.again+' 次</p><p class="note mt8">复习时间已根据你的回答安排好。</p></div><div class="center wraprow">'+btn('deckquiz','测测这组','PencilLine')+btn('close','完成','','subbtn')+'</div>',backFn);return
 }
 const w=W[d.ids[0]],a=s.w[w.i];
 const prog='<div class="between mb"><span class="note">'+d.completed+' / '+d.total+' 已完成</span><div class="flex">'+tag(w.l)+bookmark('w'+w.i)+'</div></div>'+meter(d.completed,d.total);
 let b=prog+'<div class="cardword tc"><div class="center"><h2 class="bigword" lang="ja">'+enc(w.w)+'</h2>'+speakBtn(readW(w))+'</div>'+(open?readLine(w):'<span class="note">'+(a?'回想一下它的读音和意思':'先试着读一读，想想它的意思')+'</span>')+'</div>';
 if(!open)b+='<div class="reveal">'+btn('flip','查看答案','Eye','btn fit')+'</div>';
 else{
 b+='<div class="tc"><span class="note">'+enc(w.p)+'</span><p class="definition">'+enc(w.z)+'</p></div>'+expr(w)+'<div class="rates">'+['忘了','有点模糊','记住了'].map((t,k)=>'<button data-a="rate:'+k+'" class="rate r'+k+'"><b>'+t+'</b><span>'+(k===0&&d.ids.length>1&&!d['re'+w.i]?'本组再练':gapText(interval(w,k).wait)+'后')+'</span></button>').join('')+'</div><div class="tiny tc mt8">按记忆程度选择，系统会安排下次复习。</div>'
 }
 show(d.label,b,backFn,'cards')
}
function rate(k){
 let d=deck,w=W[d.ids.shift()],prev=s.w[w.i],iv=interval(w,k),t=Date.now();
 let l=w.l||s.l;
 s.w[w.i]={n:(prev?.n||0)+1,box:iv.box,due:t+iv.wait,f:prev?.f||today(),at:t};
 if(!d.seen.includes(w.i))d.seen.push(w.i);
 if(k===0){s.wrong['w'+w.i]=true;d.again++;if(d.ids.length&&!d['re'+w.i]){d['re'+w.i]=true;d.ids.splice(Math.min(3,d.ids.length),0,w.i)}else d.completed++}
 else{d.completed++;if(k===2){delete s.wrong['w'+w.i];d.good++}}
 checkpoint();if(prev&&prev.due>t)save();else mark(prev?3:0,l);card()
}
function options(labels,act){return '<div class="choices">'+labels.map((a,i)=>'<button class="answer" data-a="'+act+':'+enc(a)+'"><span>'+String.fromCharCode(i+65)+'</span><span>'+enc(a)+'</span></button>').join('')+'</div>'}
function feedback(ok,answer,correct,why){return '<div class="feedback '+(ok?'':'bad')+'"><h3>'+ic(ok?'CircleCheck':'CircleX')+' '+(ok?'回答正确！':'再想一想')+'</h3>'+(ok?'':'<p class="mt8">你的选择　'+enc(answer)+'</p>')+'<p class="mt8">正确答案　<strong>'+enc(correct)+'</strong></p><p class="mt8">'+enc(why)+'</p></div>'}
function wordQuestion(w,type){
 let target=type===2?'r':type===1?'w':'z',answer=type===1?w.w:target==='r'?w.r:w.z,src=type===2?L[w.l].filter(v=>v.w!==v.r):L[w.l]||W.slice(0,1000);
 const a=[answer],parts=new Set(w.z.split(/[、；，]/));
 for(const v of shuffle(src)){
  let z=v[target];
  if(v.w===w.w||v.r===w.r||a.includes(z)||v.z.split(/[、；，]/).some(t=>parts.has(t)))continue;
  a.push(z);if(a.length===4)break
 }
 return {id:'w'+w.i,title:['选出对应的中文意思','选择对应的日语单词','选择正确的读音'][type],p:type===1?w.z:w.w,answer,options:shuffle(a),info:w.w+'（'+w.r+'） · '+w.z,audio:readW(w),level:w.l}
}
function gQuestion(g){
 return{id:'g'+g.i,title:'选择合适的语法',p:g.ja.replace(/【.+?】/,'（　　）'),cn:g.cn,answer:g.answer,options:shuffle([g.answer,...g.other.split('|')]),info:g.why+'　'+plain(g.ja),audio:plain(g.ja),level:g.l}
}
function quiz(mode,list=null){
 let gl=D[s.l],wl=L[s.l],a=[],prior=wl.filter(w=>s.w[w.i]),len=5,kanaMode=mode==='kana';
 if(kanaMode){
 let group=kanaGroups[sub].filter(Boolean);
 let letter=window.kanaStyle===1?1:0;len=10;
 let set=shuffle(group).slice(0,len);
 for(let x of set){let opt=shuffle([...new Set(group.map(y=>y[2]).filter(z=>z!==x[2]))]).slice(0,3);
 a.push({id:'k'+x[0],title:'选出假名的罗马音',p:x[letter],answer:x[2],options:shuffle([x[2],...opt]),info:x.join('　·　'),audio:x[0]})}
 }else if(mode==='grammar'){
 const pool=page==='grammar'?grammarList():gl;
 if(!pool.length)return toast('当前没有可测验的语法');
 a=shuffle(pool).slice(0,len).map(gQuestion)
 }else{
 if(mode==='mixed'){
 const g=shuffle(gl.filter(g=>s.g[g.i]?.yes))[0]||gl[0];a.push(gQuestion(g))
 }
 let pool=list||(mode==='list'?wordList():null);
 if(!pool){pool=[...shuffle(prior),...shuffle(wl.filter(w=>!s.w[w.i]).slice(0,Math.max(10,s.goal)))]}
 else pool=shuffle(pool);
 for(let w of pool.slice(0,len-a.length)){
 let type=a.length%3;if(type===2&&(w.r===w.w||!L[w.l]||/[a-z]/i.test(w.w)))type=0;
 a.push(wordQuestion(w,type))
 }
 }
 if(!a.length)return toast('还没有可以测验的内容。');
 test={items:shuffle(a),index:0,score:0,errors:[],mode,kanaMode,answered:false};quizPage()
}
function quizPage(chosen=null){
 let t=test,z=t.items[t.index];
 if(!z){show('测验结果','<div class="success"><img src="sparrow.webp" alt=""><h2>答对 '+t.score+' / '+t.items.length+' 题</h2><p class="note mt8">'+(t.errors.length?'再练一遍没记牢的内容吧。':'这一组全部答对了。')+'</p></div><div class="center wraprow">'+(t.errors.length?btn('retry','重练错题','RotateCcw'):'')+btn('close','完成','','subbtn')+'</div>');return}
 const ok=chosen===z.answer;
 let b=meter(t.index+(chosen!==null),t.items.length)+'<div class="tc qprompt"><div class="note">'+z.title+'</div><h2 lang="'+(z.title.includes('日语单词')?'zh':'ja')+'">'+enc(chosen?z.p.replace('（　　）',z.answer):z.p)+'</h2>'+(z.cn?'<p class="note">'+enc(z.cn)+'</p>':'')+'</div>';
 if(chosen===null){t.answered=false;b+=options(z.options,'answer')}
 else{b+=feedback(ok,chosen,z.answer,z.info)+'<div class="between mt">'+speakBtn(z.audio)+btn('advance',t.index+1===t.items.length?'查看结果':'下一题','','btn')+'</div>'}
 show((t.kanaMode?'假名练习':'随堂测验')+'　<small>'+(t.index+1)+' / '+t.items.length+'</small>',b)
}
function checkAnswer(str){
 let t=test;if(t.answered)return;t.answered=true;
 let z=t.items[t.index],ok=z.answer===str;
 if(ok){t.score++;delete s.wrong[z.id]}else{t.errors.push(z);s.wrong[z.id]=true}
 if(z.id[0]==='k'){if(ok)s.kana[z.id.slice(1)]=true;else delete s.kana[z.id.slice(1)]}
 mark(t.kanaMode?4:2);quizPage(str)
}
window.kanaStyle=0;
function kana(){
 let style=window.kanaStyle,group=kanaGroups[sub],n=group.filter(x=>x&&s.kana[x[0]]).length;
 return title('五十音','点按假名听发音',btn('quiz:kana','假名练习','PencilLine','btn small'))+
 '<section class="panel"><div class="between wraprow">'+segments([[0,'平假名'],[1,'片假名']],style,'script')+segments([[0,'清音'],[1,'浊音与半浊音'],[2,'拗音']],sub,'sub','chiprow')+'</div>'+
 '<div class="flex mt8 mb"><span class="note">练习答对 '+n+' / '+group.filter(Boolean).length+' 个</span><div class="spacer">'+meter(n,group.filter(Boolean).length)+'</div></div>'+
 '<div class="kgrid '+(sub===2?'tri':'')+'">'+group.map(x=>x?'<button class="kc '+(s.kana[x[0]]?'pass':'')+'" data-a="say:'+x[0]+'"><b lang="ja">'+x[style]+'</b><span>'+x[2]+'</span><span class="alt" lang="ja">'+x[1-style]+'</span></button>':'<div></div>').join('')+'</div>'+
 '<div class="box mt"><b>'+['先从元音开始','留意右上角的符号','小假名和前一个音合读'][sub]+'</b><p class="mt8">'+['先横着读「あ、い、う、え、お」，再读各行的辅音加元音。を 作助词时读 o，は 和 へ 作助词时分别读 wa、e。ん 单独占一拍。','加两点「゛」表示浊音，如「か → が」。は 行加小圈「゜」变成半浊音，如「は → ぱ」。じ 和 ぢ 读音相同，ず 和 づ 也一样。','「きゃ」读 kya，只有一拍。「きや」读 ki-ya，是两拍。注意 や、ゆ、よ 的大小。'][sub]+'</p></div><div class="box mt"><b>促音和长音</b><p class="mt8">小「っ」表示停一拍，如「きって」里的 tt。长音多占一拍，如「おばさん」（阿姨）和「おばあさん」（奶奶）。片假名常用「ー」来延长声音。</p><div class="actions mt8">'+['きって','おばさん','おばあさん','コーヒー'].map(x=>btn('say:'+x,x,'Volume2','subbtn small')).join('')+'</div></div></section>'
}
function settings(){
 show('学习设置','<div class="between"><h3>学习级别</h3>'+levelbar()+'</div><div class="setting"><b>每天的新词目标</b>'+segments([5,10,15,20,30].map(n=>[n,n]),s.goal,'goal')+'</div><div class="setting"><b>朗读速度</b>'+segments([0.7,0.9,1,1.2].map(n=>[n,n+'×']),s.speed,'speed')+'</div><p class="note">朗读使用设备的日语语音。'+btn('say:こんにちは','试听','Volume2','link')+'</p>'+[['fu','显示可用的假名注音'],['rom','单词显示罗马音']].map(([k,t])=>'<div class="between mb8"><span>'+t+'</span><button role="switch" aria-label="'+t+'" aria-checked="'+s[k]+'" class="switch '+(s[k]?'on':'')+'" data-a="set:'+k+'"><i></i></button></div>').join('')+
 '<div class="divider"></div><h3>学习记录与备份</h3><p class="note mt8">记录保存在当前浏览器。更换设备、清除浏览器数据前，请先导出备份，再在新设备上导入。</p><div class="actions mt8">'+btn('export','导出进度','Download','subbtn small')+btn('import','导入进度','Upload','subbtn small')+'</div><div class="divider"></div><details><summary>学习方法与资料来源</summary><div class="note stack mt8"><p>从五十音开始，按课学习语法，并每天学习一组新词。在词卡背面评估记忆，忘记的词会提前复现。连续选择“记住了”三次进入熟记。答错的测验可在对应的错词、错题列表重练。</p><p>日中辞书共 '+count(W.length)+' 条，其中 '+count(W.filter(w=>w.l).length)+' 条分级词汇。各级词汇、语法为备考参考，非官方大纲。词条以学习常用义为主，多音多义须结合上下文。</p><p>词库取自 <a href="https://github.com/evanclan/OpenJLPT" target="_blank" rel="noopener">OpenJLPT</a>（含 Jonathan Waller、EDRDG 的 JMdict、KANJIDIC2 及 Tatoeba 例句），中文释义部分来自 <a target="_blank" rel="noopener" href="https://github.com/lxl66566/Japanese-Chinese-thesaurus">lxl66566</a>。经过筛选、转写、补译、增补例句及重排。来自 Tatoeba 的例句已标原句编号，遵循 CC BY 2.0 FR。整合词库遵循 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>。</p><div class="actions"><a href="NOTICE.txt" target="_blank" rel="noopener">资料声明</a><a href="words.json" download>获取整合词库</a><a href="lucide-license.txt" target="_blank" rel="noopener">Lucide 图标许可</a></div></div></details><div class="mt">'+btn('close','完成','','btn fit')+'</div>',null,'wide')
}
function stats(){
 let sent=sentenceBank.map((x,i)=>[x,i]).filter(([x,i])=>s.fav['s'+i]);
 let dayText='日一二三四五六';
 show('学习记录','<div class="grid3 tc">'+[[streak(),'连续学习'],[Object.keys(s.log).length,'累计天数'],[Object.keys(s.w).length,'已背单词']].map(([n,t])=>'<div><h2>'+count(n)+'</h2><span class="note">'+t+'</span></div>').join('')+'</div><div class="week">'+Array.from({length:7},(_,i)=>{let d=today(i-6);return '<div><span class="tiny">'+(i===6?'今天':dayText[new Date(d+'T12:00:00').getDay()])+'</span><div class="circle '+(s.log[d]?'yes':'')+'">'+(s.log[d]?ic('Check'):Number(d.slice(-2)))+'</div></div>'}).join('')+'</div><div class="divider"></div>'+
 '<h3>各级进度</h3>'+levels.map(l=>'<div class="between mt"><b>'+tag(l)+'</b><div class="spacer"><div class="between tiny mb8"><span>单词 '+done(l)+' / '+L[l].length+'</span><span>语法 '+learned(l)+' / '+D[l].length+'</span></div>'+meter(done(l)+learned(l),L[l].length+D[l].length)+'</div></div>').join('')+
 '<div class="divider"></div><div class="actions">'+btn('saved:words','收藏单词','Bookmark','subbtn small')+btn('saved:grammar','收藏语法','BookOpen','subbtn small')+'</div><h3 class="mt mb8">收藏的每日一句</h3>'+(sent.length?sent.map(([[j,c],i])=>'<div class="between box mb8"><div>'+ruby(j)+'<p class="note mt8">'+enc(c)+'</p></div><div class="flex g4">'+speakBtn(j)+bookmark('s'+i)+'</div></div>').join(''):'<p class="note">在首页点书签，就能把喜欢的句子留在这里。</p>'),null,'wide')
}
function download(){
 let url=URL.createObjectURL(new Blob([JSON.stringify({...s,app:'kotori-v1'})],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='kotori-'+today()+'.json';dlg.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
let imported;
$('load').onchange=async ev=>{
 let f=ev.target.files[0];if(!f)return;ev.target.value='';
 try{
 if(f.size>6e6)throw 1;
 let v=JSON.parse(await f.text()),ok=(x)=>!!x&&Object.getPrototypeOf(x)===Object.prototype,validInt=x=>Number.isInteger(x)&&x>=0;
 if(v.app!=='kotori-v1'||v.version!==1||!levels.includes(v.l)||![5,10,15,20,30].includes(v.goal)||![0.7,0.9,1,1.2].includes(v.speed)||typeof v.rom!=='boolean'||typeof v.fu!=='boolean'||!['w','g','log','wrong','kana','fav'].every(k=>ok(v[k]))||!Array.isArray(v.recent)||v.recent.some(n=>!validInt(n)||!W[n]))throw 2;
 for(const [id,j] of Object.entries(v.w))if(!/^\d+$/.test(id)||!W[id]||!ok(j)||![j.n,j.box,j.due,j.at].every(validInt)||j.box>7)throw 3;
 for(let [d,r] of Object.entries(v.log))if(!/^\d{4}-\d\d-\d\d$/.test(d)||!ok(r)||Object.entries(r).some(([l,j])=>!levels.includes(+l)||!Array.isArray(j)||j.length!==5||!j.every(validInt)))throw 4;
 for(let [i,g] of Object.entries(v.g))if(!/^\d+$/.test(i)||!G[i]||!ok(g)||g.yes!==true)throw 5;
 for(let key of Object.keys(v.fav))if(!/^[gws]\d+$/.test(key)||!validInt(v.fav[key]))throw 6;
 imported=Object.assign(fresh(),Object.fromEntries(Object.keys(fresh()).map(k=>[k,v[k]])),{draft:null});
 show('导入进度','<p>备份里有 '+Object.keys(v.w).length+' 个学过的单词、'+Object.keys(v.g).length+' 条已学语法。导入将替换当前浏览器中的学习记录。</p><div class="actions mt">'+btn('restore','确认导入')+btn('settings','取消','','subbtn')+'</div>',settings)
 }catch{toast('无法识别此文件。请选择从小鸟日语导出的 JSON 备份。')}
};
let pendingFilter='',searchTimer;
document.addEventListener('input',e=>{if(e.target.id==='query'){q=e.target.value;size=32;clearTimeout(searchTimer);searchTimer=setTimeout(listing,85)}});
document.addEventListener('keydown',e=>{if(e.target.id==='query'&&e.key==='Enter'&&!e.isComposing){clearTimeout(searchTimer);listing();e.target.blur()}
 if(dlg.open&&e.key===' '&&!/INPUT|BUTTON|SUMMARY/.test(e.target.tagName)){const f=dlg.querySelector('[data-a="flip"]');if(f){e.preventDefault();f.click()}}});
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-a]');if(!a)return;
 let [k,...rest]=a.dataset.a.split(':'),v=rest.join(':'),n=Number(v);
 const resetList=()=>{q='';size=32;if($('query'))$('query').value='';listing()};
 switch(k){
 case'goto':go(v);break;
 case'level':s.l=n;filter='all';size=32;q='';save();if(dlg.open)settings();else render();break;
 case'goal':case'speed':s[k]=n;save();settings();break;
 case'set':s[v]=!s[v];save();settings();break;
 case'close':close();break;
 case'export':download();break;
 case'import':$('load').click();break;
 case'restore':s=imported;save();dismiss();toast('进度已导入');break;
 case'settings':settings();break;
 case'stats':stats();break;
 case'saved':pendingFilter='saved';go(v);break;
 case'swap':si=(si+1)%sentenceBank.length;$('daily').innerHTML=sentence();break;
 case'say':say(v);break;
 case'fav':favorite(v);break;
 case'word':wordDetail(W[n]);break;
 case'lookup':{let w=byTerm.get(v)||findWords(v,W)[0];if(w)wordDetail(w);else go('dict');break}
 case'clearRec':s.recent=[];save();listing();break;
 case'clear':resetList();$('query').focus();break;
 case'query':q=v;$('query').value=q;size=32;listing();break;
 case'filter':filter=v;resetList();break;
 case'unfilter':filter='all';resetList();break;
 case'more':size+=40;listing();break;
 case'lesson':lesson(G[n]);break;
 case'fromword':{let [gi,wi]=v.split(',');lesson(G[gi],()=>wordDetail(W[wi]));break}
 case'inword':{let {g,ret}=lessonNow;wordDetail(W[n],()=>lesson(g,ret));break}
 case'try':lesson(lessonNow.g,lessonNow.ret,true);break;
 case'reread':lesson(lessonNow.g,lessonNow.ret);break;
 case'lanswer':{let {g,ret}=lessonNow;recordG(g,v===g.answer);mark(2,g.l);lesson(g,ret,true,v);break}
 case'next':{let g=lessonNow.g,gg=D[g.l][g.n];if(gg)lesson(gg);else{s.l=g.l;save();go('grammar')}break}
 case'study':backFn=null;study();break;
 case'studylist':{let pool=wordList();let lst=filter==='due'?pool:filter==='wrong'?shuffle(pool):pool.filter(w=>!s.w[w.i]).concat(shuffle(pool.filter(w=>s.w[w.i])));startDeck(lst,filter==='biz'?'职场采购':'词表练习');break}
 case'single':{let ret=modalHandler;startDeck([W[n]],'单词背诵',false,ret);break}
 case'allrev':case'review':startDeck(reviewSet(k==='allrev'),'单词复习');break;
 case'flip':card(true);break;
 case'rate':rate(n);break;
 case'deckquiz':quiz('words',deck.seen.map(j=>W[j]));break;
 case'quiz':quiz(v);break;
 case'answer':checkAnswer(v);break;
 case'advance':test.index++;quizPage();break;
 case'retry':test={...test,index:0,score:0,items:shuffle(test.errors),errors:[],answered:false};quizPage();break;
 case'script':window.kanaStyle=n;render();break;
 case'sub':sub=n;render();break;
 case'boot':location.reload();break
 }
});
let lastDay=today();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&W.length&&!dlg.open){if(lastDay!==today()){lastDay=today();si=(si+1)%sentenceBank.length}if(page==='home')render()}});
setInterval(()=>{if(W.length&&!dlg.open&&page==='home'&&!document.hidden)render()},60000);
Promise.all(['words','grammar'].map(f=>fetch(f+'.json').then(r=>{if(!r.ok)throw Error(f);return r.json()}))).then(data=>init(...data)).catch(e=>{console.error(e);main.innerHTML=empty('学习资料载入失败，请重新加载。','重新加载','boot')});
