// RU: Создаёт новый порядок без изменения банка. EN: Shuffles copies without changing the bank.
function shuffled(items, enabled){
  const copy=[...items];
  if(enabled) for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
}
// RU: Управляет подтверждением и переходами. EN: Controls submission and progression.
export class AssessmentSession {
  constructor(bank){this.bank=bank;this.reset()}
  reset(){
    this.questions=shuffled(this.bank.questions,this.bank.settings.shuffleQuestions).map(q=>({...q,options:shuffled(q.options,this.bank.settings.shuffleOptions)}));
    this.answers=new Map();this.index=0;this.selected=null;this.confirmed=false;
  }
  get current(){return this.questions[this.index]}
  // RU: Выбирает ответ до подтверждения. EN: Selects an answer before confirmation.
  select(id){if(!this.confirmed&&this.current.options.some(o=>o.id===id)) this.selected=id}
  // RU: Сохраняет первый ответ для результата. EN: Records the first answer for scoring.
  confirm(){
    if(this.selected===null||this.confirmed) return;
    if(!this.answers.has(this.current.id)) this.answers.set(this.current.id,this.selected);
    this.confirmed=true;
  }
  // RU: Разрешает новую попытку без изменения первого результата. EN: Allows another attempt without changing the first score.
  retry(){if(!this.confirmed) return;this.selected=null;this.confirmed=false}
  next(){if(!this.confirmed) return false;this.index++;this.selected=null;this.confirmed=false;return this.index<this.questions.length}
}
