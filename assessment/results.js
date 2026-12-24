// RU: Считает результат по ID ответов. EN: Calculates results using answer IDs.
export function calculateResults(bank, answers){
  const errors=bank.questions.filter(q=>answers.get(q.id)!==q.correctOptionId);
  const correct=bank.questions.length-errors.length;
  const percent=100*correct/bank.questions.length;
  return {correct,incorrect:errors.length,percent,passed:percent>=bank.settings.passingPercent,errors,
    modules:bank.modules.map(m=>{const qs=bank.questions.filter(q=>q.moduleId===m.id);return {...m,total:qs.length,correct:qs.filter(q=>answers.get(q.id)===q.correctOptionId).length}})};
}
