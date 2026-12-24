import {findProtocol} from '../src/data/protocol-registry.js';
import {getLanguage,setLanguage,translate} from '../src/i18n/index.js';
import {loadBank} from './bank.js';
import {AssessmentSession} from './session.js';
import {calculateResults} from './results.js';
const protocol=findProtocol(new URLSearchParams(location.search).get('protocol'));
const app=document.getElementById('app'), back=document.getElementById('back');
let bank, session, screen='start';
const words={
 uk:['До аудиторії','Розпочати тестування','Перевірити відповідь','Наступне питання','Результат','Повторити тест','Правильно','Неправильно','Матеріал українською','Питання','Рекомендований поріг','Питання обираються по одному. Оберіть відповідь і підтвердьте її.','Самоперевірка не передбачає видачі сертифіката.','Поріг досягнуто','Поріг не досягнуто','Помилки та повторення','Розділ протоколу','Тема лекції','Банк питань недоступний або некоректний.'],
 en:['Back to classroom','Start assessment','Check answer','Next question','Result','Retry','Correct','Incorrect','Test material is in Ukrainian','Question','Recommended threshold','Choose one answer and confirm it before continuing.','Self assessment does not provide a certificate.','Threshold reached','Threshold not reached','Errors and review','Protocol section','Lecture topic','Question bank unavailable or invalid.']
};
const t=i=>words[getLanguage()][i];
function el(tag,txt,cls){let n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(label,fn,primary=false){let b=el('button',label,primary?'primary':'');b.type='button';b.onclick=fn;return b}
function para(parent,text){parent.append(el('p',text))}
function reference(parent,q){
 let p=el('p',t(16)+': '+q.source.protocolSections.join(', ')+' · '+t(17)+': '+q.source.lectureTopic);
 for(const [label,url] of [[t(16),protocol.document?.href],[t(17),protocol.learning?.href]]){
  if(url){let a=el('a',label);a.href='../'+url;p.append(' ',a)}
 }parent.append(p)
}
function render(){
 app.replaceChildren();back.textContent='← '+t(0);back.href='../corridor.html?protocol='+encodeURIComponent(protocol?.id??'');
 if(!bank){para(app,t(18));return}
 if(screen==='start'){
 const intro=el('div',undefined,'assessment-intro');
 intro.append(el('div',translate('classroom.protocol')+' №'+protocol.order,'intro-kicker'),el('h1',t(4)==='Result'?'Knowledge assessment':'Перевірка знань'));
 para(intro,protocol.title[getLanguage()]);
 const stats=el('div',undefined,'intro-stats');
 const labels=getLanguage()==='uk'?['Запитань','Рекомендований результат','Час проходження','Без ліміту']:['Questions','Recommended result','Time limit','Unlimited'];
 for(const [i,value] of [String(bank.questions.length),bank.settings.passingPercent+'%',labels[3]].entries()){
  let cell=el('div',undefined,'intro-stat');let icon=el('span',undefined,'stat-icon');icon.setAttribute('aria-hidden','true');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',['M8 4h8v3h3v14H5V7h3z M9 12h6 M9 16h6','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 3'][i]);svg.append(path);icon.append(svg);
  cell.append(icon,el('strong',value),el('small',labels[i]));stats.append(cell)
 }
 intro.append(stats,el('h2',getLanguage()==='uk'?'Як проходить тестування?':'How does the assessment work?','intro-heading'));
 para(intro,getLanguage()==='uk'?'Відповідайте на запитання послідовно, обираючи один із чотирьох варіантів відповіді. Після кожної відповіді ви отримаєте пояснення, яке допоможе закріпити знання.':'Answer each question by choosing one of four options. After each answer, you will receive an explanation.');
 let note=el('p',getLanguage()==='uk'?'Тест призначений для самоперевірки знань.':'This test is intended for self assessment.','intro-note');intro.append(note);app.append(intro);
 intro.append(btn(t(1),()=>{session.reset();screen='question';render()},true));return
 }
 if(screen==='result'){
 const r=calculateResults(bank,session.answers);
 app.append(el('h1',t(4)+' · '+r.percent+'%'));para(app,t(r.passed?13:14));
 para(app,t(6)+': '+r.correct+' · '+t(7)+': '+r.incorrect);
 for(const m of r.modules)para(app,m.title+' — '+m.correct+'/'+m.total);
 app.append(el('h2',t(15)));
 for(const q of r.errors){let a=el('article');a.append(el('h3',q.prompt));para(a,q.options.find(o=>o.id===q.correctOptionId).feedback);reference(a,q);app.append(a)}
 app.append(btn(t(5),()=>{session.reset();screen='question';render()},true));
 let home=el('a',t(0));home.href=back.href;app.append(' ',home);return
 }
 const q=session.current, confirmed=session.answers.has(q.id),selected=session.answers.get(q.id);
 app.append(el('p',t(9)+' '+(session.index+1)+' / '+bank.questions.length));
 let progress=el('progress');progress.max=bank.questions.length;progress.value=session.index+1;app.append(progress,el('h2',q.prompt));
 const submit=btn(t(2),()=>{session.confirm();render()},true);submit.disabled=session.selected===null;
 for(const o of q.options){
 let label=el('label',undefined,'option'+(confirmed?(o.id===q.correctOptionId?' correct':o.id===selected?' wrong':''):''));
 let input=el('input');input.type='radio';input.name='answer';input.value=o.id;input.disabled=confirmed;input.checked=(confirmed?selected:session.selected)===o.id;
 input.onchange=()=>{session.select(o.id);submit.disabled=false};label.append(input,el('span',o.text));app.append(label)
 }
 if(!confirmed){app.append(submit);return}
 const feedback=el('article');feedback.append(el('h3',t(selected===q.correctOptionId?6:7)));
 para(feedback,q.options.find(o=>o.id===selected).feedback);
 if(selected!==q.correctOptionId)para(feedback,q.options.find(o=>o.id===q.correctOptionId).feedback);
 reference(feedback,q);app.append(feedback,btn(t(3),()=>{if(!session.next())screen='result';render()},true))
}
for(const lang of ['uk','en']){let b=btn(lang.toUpperCase(),()=>setLanguage(lang));document.getElementById('languages').append(b)}
window.addEventListener('academy:language',render);
try{if(!protocol?.assessment)throw Error();bank=await loadBank(protocol);session=new AssessmentSession(bank)}catch{}
render();
