import {findProtocol} from '../src/data/protocol-registry.js';
import {getLanguage,languageSwitchEnabled,setLanguage,translate} from '../src/i18n/index.js';
import {loadBank} from './bank.js';
import {AssessmentSession} from './session.js';
import {calculateResults} from './results.js';
const protocol=findProtocol(new URLSearchParams(location.search).get('protocol'));
const app=document.getElementById('app'), back=document.getElementById('back');
let bank, session, screen='start';
// RU: Отображает процент с одним знаком, решение о пороге остаётся по фактическому значению.
// EN: Shows one decimal place; pass/fail still uses the exact percentage.
function formatPercent(percent){
  const rounded=Math.round(percent*10)/10;
  return (Number.isInteger(rounded)?String(rounded):rounded.toFixed(1))+'%';
}
const words={
 uk:['До аудиторії','Розпочати тестування','Перевірити відповідь','Наступне питання','Результат','Повторити тест','Правильно','Неправильно','Матеріал українською','Питання','Рекомендований поріг','Питання обираються по одному. Оберіть відповідь і підтвердьте її.','Самоперевірка не передбачає видачі сертифіката.','Поріг досягнуто','Поріг не досягнуто','Помилки та повторення','Розділ протоколу','Тема лекції','Банк питань недоступний або некоректний.'],
 en:['Back to classroom','Start assessment','Check answer','Next question','Result','Retry','Correct','Incorrect','Test material is in Ukrainian','Question','Recommended threshold','Choose one answer and confirm it before continuing.','Self assessment does not provide a certificate.','Threshold reached','Threshold not reached','Errors and review','Protocol section','Lecture topic','Question bank unavailable or invalid.']
};
const feedbackWords={
 uk:{retry:'Вибрати іншу відповідь',first:'До результату зараховується перша відповідь.',your:'Пояснення до обраної відповіді',correct:'Правильна відповідь',sources:'Матеріали для повторення',pdf:'Відкрити PDF протоколу',lesson:'Відкрити навчальний матеріал',tab:'у новій вкладці'},
 en:{retry:'Choose another answer',first:'Your first answer counts toward the result.',your:'Explanation for your answer',correct:'Correct answer',sources:'Review materials',pdf:'Open protocol PDF',lesson:'Open learning material',tab:'in a new tab'}
};
const fw=()=>feedbackWords[getLanguage()];
const t=i=>words[getLanguage()][i];
function el(tag,txt,cls){let n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(label,fn,primary=false){let b=el('button',label,primary?'primary':'');b.type='button';b.onclick=fn;return b}
function para(parent,text){parent.append(el('p',text))}
// RU: Показывает источники без обещания перехода к конкретной странице.
// EN: Shows review sources without implying a deep link to a specific page.
function reference(parent,q){
 const section=el('div',undefined,'feedback-sources');
 section.append(el('strong',fw().sources),el('p',t(16)+': '+q.source.protocolSections.join(', ')+' · '+t(17)+': '+q.source.lectureTopic));
 const links=el('div',undefined,'source-links');
 for(const [label,url] of [[fw().pdf,protocol.document?.href],[fw().lesson,protocol.learning?.href]]){
  if(!url) continue;
  const a=el('a',label+' ↗');a.href='../'+url;a.target='_blank';a.rel='noopener noreferrer';
  a.setAttribute('aria-label',label+' ('+fw().tab+')');links.append(a);
 }
 if(links.childElementCount) section.append(links);
 parent.append(section);
}
// RU: Возвращает фокус к вопросу после смены состояния. EN: Focuses the question after a state change.
function focusQuestion(){const heading=app.querySelector('.question-title');if(heading){heading.tabIndex=-1;heading.focus()}}
// RU: Подгоняет ленту при смене ширины. EN: Fits the strip when its width changes.
const stripObserver=new ResizeObserver(([entry])=>{
 const nav=entry.target;
 if(!nav.isConnected)return;
 const track=nav.querySelector('.question-grid');
 nav.classList.toggle('overflow',track.scrollWidth>nav.clientWidth);
 const current=track.querySelector('[aria-current]');
 track.scrollLeft=current.offsetLeft+(current.offsetWidth-track.clientWidth)/2;
 track.onscroll();
});

// RU: Показывает первые проверенные ответы. EN: Displays the first scored answers.
function renderNavigator(){
 const uk=getLanguage()==='uk';
 const nav=el('nav',undefined,'question-nav');
 nav.setAttribute('aria-label',uk?'Навігація питаннями':'Question navigation');
 const track=el('div',undefined,'question-grid');
 for(const [index,q] of session.questions.entries()){
  const answer=session.answers.get(q.id);
  const state=answer===undefined?'empty':answer===q.correctOptionId?'right':'wrong';
  const item=btn('',()=>{session.goTo(index);render();focusQuestion()});
  item.className='question-step '+state;
  if(index===session.index)item.setAttribute('aria-current','step');
  const status=state==='empty'?(uk?'Без відповіді':'Unanswered'):t(state==='right'?6:7);
  item.title=t(9)+' '+(index+1)+' — '+status;
  item.setAttribute('aria-label',item.title);
  track.append(item);
 }
 // RU: Стрелки прокручивают только ленту. EN: Arrows scroll the strip only.
 function arrow(direction,label){
  const control=btn(direction<0?'‹':'›',()=>track.scrollBy(direction*track.clientWidth*0.8,0));
  control.className='strip-arrow';
  control.setAttribute('aria-label',label);
  return control;
 }
 const left=arrow(-1,uk?'Прокрутити вліво':'Scroll left');
 const right=arrow(1,uk?'Прокрутити вправо':'Scroll right');
 track.onscroll=()=>{
  left.disabled=track.scrollLeft<=1;
  right.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;
 };
 nav.append(left,track,right);
 app.append(nav);
 stripObserver.observe(nav);
}

function renderNavigationActions(){
 const uk=getLanguage()==='uk';
 const actions=el('div',undefined,'actions question-actions');
 function go(index){if(session.goTo(index)){render();focusQuestion()}}
 const previous=btn(uk?'Попереднє питання':'Previous question',()=>go(session.index-1));
 previous.disabled=session.index===0;
 const next=btn(uk?'Наступне питання':'Next question',()=>go(session.index+1));
 next.disabled=session.index===session.questions.length-1;
 const finish=btn(uk?'Завершити тестування':'Finish assessment',()=>{
  if(!session.complete)return;
  screen='result';render();app.querySelector('h1')?.focus();
 },true);
 finish.disabled=!session.complete;
 actions.append(previous,next,finish);
 if(!session.complete){
  const missing=session.questions.findIndex(q=>!session.answers.has(q.id));
  actions.append(btn(uk?'До першого пропущеного':'First unanswered',()=>go(missing)));
 }
 app.append(actions);
}

function render(){
 stripObserver.disconnect();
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
 para(intro,getLanguage()==='uk'?'Оберіть один із чотирьох варіантів і перевірте відповідь. Між питаннями можна переходити в довільному порядку. Після перевірки ви отримаєте пояснення.':'Choose one of four options and check your answer. You can move between questions in any order. Each checked answer includes an explanation.');
 let note=el('p',getLanguage()==='uk'?'Тест призначений для самоперевірки знань. Результат не підтверджує професійну кваліфікацію, не є допуском до робіт та не передбачає видачі сертифіката.':'This test is intended for self assessment.','intro-note');intro.append(note);app.append(intro);
 intro.append(btn(t(1),()=>{session.reset();screen='question';render()},true));return
 }
 if(screen==='result'){
 const r=calculateResults(bank,session.answers);
 const resultTitle=el('h1',t(4)+' · '+formatPercent(r.percent));resultTitle.tabIndex=-1;app.append(resultTitle);
 para(app,getLanguage()==='uk'?'Тест призначений для самоперевірки знань. Результат не підтверджує професійну кваліфікацію, не є допуском до робіт та не передбачає видачі сертифіката.':'This test is for self-assessment. The result does not confirm professional qualifications, authorise work or provide a certificate.');para(app,t(r.passed?13:14));
 para(app,t(6)+': '+r.correct+' · '+t(7)+': '+r.incorrect);
 for(const m of r.modules)para(app,m.title+' — '+m.correct+'/'+m.total);
 app.append(el('h2',t(15)));
 for(const q of r.errors){let a=el('article');a.append(el('h3',q.prompt));para(a,q.options.find(o=>o.id===q.correctOptionId).feedback);reference(a,q);app.append(a)}
 app.append(btn(t(5),()=>{session.reset();screen='question';render()},true));
 let home=el('a',t(0));home.href=back.href;app.append(' ',home);return
 }
 const q=session.current, confirmed=session.confirmed,selected=session.selected;
 app.append(el('p',t(9)+' '+(session.index+1)+' / '+session.questions.length,'question-count'));
 renderNavigator();
 app.append(el('h2',q.prompt,'question-title'));
 const submit=btn(t(2),()=>{session.confirm();render();app.querySelector('.answer-feedback')?.focus()},true);submit.disabled=session.selected===null;
 for(const o of q.options){
 let label=el('label',undefined,'option'+(confirmed?(o.id===q.correctOptionId?' correct':o.id===selected?' wrong':''):''));
 let input=el('input');input.type='radio';input.name='answer';input.value=o.id;input.disabled=confirmed;input.checked=(confirmed?selected:session.selected)===o.id;
 input.onchange=()=>{session.select(o.id);submit.disabled=false};label.append(input,el('span',o.text));app.append(label)
 }
 if(!confirmed){app.append(submit);if(session.answers.has(q.id))app.append(el('p',fw().first,'score-note'));renderNavigationActions();return}
 const isCorrect=selected===q.correctOptionId;
 const feedback=el('article',undefined,'answer-feedback '+(isCorrect?'is-correct':'is-incorrect'));
 feedback.tabIndex=-1;feedback.setAttribute('aria-label',t(isCorrect?6:7));
 feedback.append(el('h3',t(isCorrect?6:7),'feedback-heading'));
 const explanation=el('div',undefined,'feedback-explanation');
 if(!isCorrect) explanation.append(el('strong',fw().your));
 para(explanation,q.options.find(o=>o.id===selected).feedback);
 if(!isCorrect){
  const correct=q.options.find(o=>o.id===q.correctOptionId);
  const answer=el('div',undefined,'feedback-correct-answer');
  answer.append(el('strong',fw().correct),el('p',correct.text),el('p',correct.feedback));
  explanation.append(answer);
 }
 feedback.append(explanation);reference(feedback,q);app.append(feedback);
 const actions=el('div',undefined,'actions');
 actions.append(btn(fw().retry,()=>{session.retry();render();focusQuestion()}));
 app.append(actions,el('p',fw().first,'score-note'));
 renderNavigationActions();
}
if(languageSwitchEnabled) for(const lang of ['uk','en']){let b=btn(lang.toUpperCase(),()=>setLanguage(lang));document.getElementById('languages').append(b)}
window.addEventListener('academy:language',render);
try{if(!protocol?.assessment)throw Error();bank=await loadBank(protocol);session=new AssessmentSession(bank)}catch{}
render();
