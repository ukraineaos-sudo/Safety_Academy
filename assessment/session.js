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
    this.answers=new Map();
    this.states=new Map();
    this.index=0;
  }
  get current(){return this.questions[this.index]}
  get selected(){return this.states.get(this.current.id)?.selected??null}
  get confirmed(){return this.states.get(this.current.id)?.confirmed??false}
  get complete(){return this.answers.size===this.questions.length}
  // RU: Переходит к вопросу, сохраняя его состояние. EN: Opens a question without losing its state.
  goTo(index){
    if(!Number.isInteger(index)||index<0||index>=this.questions.length) return false;
    this.index=index;return true;
  }
  // RU: Выбирает вариант до проверки. EN: Selects an option before checking.
  select(id){
    if(!this.confirmed&&this.current.options.some(o=>o.id===id)) this.states.set(this.current.id,{selected:id,confirmed:false});
  }
  // RU: Первый проверенный ответ определяет результат. EN: The first checked answer determines the score.
  confirm(){
    if(this.selected===null||this.confirmed) return;
    if(!this.answers.has(this.current.id)) this.answers.set(this.current.id,this.selected);
    this.states.set(this.current.id,{selected:this.selected,confirmed:true});
  }
  // RU: Повторный просмотр не меняет первый результат. EN: Practice retries do not change the first score.
  retry(){if(this.confirmed) this.states.delete(this.current.id)}
}
