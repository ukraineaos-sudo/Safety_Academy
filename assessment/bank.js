// RU: Проверяет структуру банка перед запуском. EN: Validates a question bank before use.
export function validateBank(b, id) {
  const fail=()=>{throw new Error('Invalid question bank')};
  const str=v=>typeof v==='string' && v.trim().length>0;
  if(b?.schemaVersion!==1 || b.protocolId!==id || !str(b.title) || !Array.isArray(b.modules) || !Array.isArray(b.questions)) fail();
  const s=b.settings;
  if(!s || !Number.isInteger(s.passingPercent) || s.passingPercent<0 || s.passingPercent>100 || !Number.isInteger(s.questionCount) || s.questionCount!==b.questions.length || !s.questionCount || s.pointsPerCorrectAnswer!==1) fail();
  const modules=new Set(), ids=new Set();
  for(const m of b.modules){if(!str(m.id)||!str(m.title)||modules.has(m.id)) fail(); modules.add(m.id)}
  for(const q of b.questions){
    if(!str(q.id)||ids.has(q.id)||!modules.has(q.moduleId)||q.type!=='single_select'||!str(q.prompt)||!Array.isArray(q.options)||q.options.length!==4||!str(q.source?.lectureTopic)||!Array.isArray(q.source?.protocolSections)||!q.source.protocolSections.length) fail();
    ids.add(q.id);
    const options=new Set();
    for(const o of q.options){if(!str(o.id)||options.has(o.id)||!str(o.text)||!str(o.feedback)) fail(); options.add(o.id)}
    if(!options.has(q.correctOptionId)) fail();
  }
  return b;
}
// RU: Загружает банк только по адресу из реестра. EN: Loads the bank from the registry.
export async function loadBank(protocol){
  const response=await fetch('../'+protocol.assessment.bank);
  if(!response.ok) throw new Error('Bank unavailable');
  return validateBank(await response.json(),protocol.id);
}
