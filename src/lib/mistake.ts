// Offer a hypothesis only when the submitted value matches a specific wrong operation.
export function mistake(prompt: string, raw: string, correct: number) {
  const s = prompt.replace(/−/g, "-").replace(/\s/g, "");
  const input = raw.trim().replace(",", ".").replace("−", "-");
  if (!/^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(input)) return;
  const [n,d=1] = input.split("/").map(Number);
  const v = n/d;
  const matches = (x:number) => Number.isFinite(v) && Math.abs(x-v)<1e-5;
  if (matches(correct)) return;
  const eq = s.match(/(\d+)\(x-(\d+)\)=(\d*)x/);
  if (eq && matches(Number(eq[2])/(Number(eq[1])-Number(eq[3]||1))))
    return {ru:"Проверь раскрытие скобок. На коэффициент нужно умножить оба слагаемых.",kk:"Жақшаны тексер. Екі қосылғышты да коэффициентке көбейт.",en:"Check distribution. Multiply both terms by the coefficient."};
  const f = s.match(/(\d+)\/(\d+)\+(\d+)\/(\d+)/);
  if (f && matches((+f[1]+ +f[3])/(+f[2]+ +f[4])))
    return {ru:"Возможно, ты сложил знаменатели. Сначала найди общий знаменатель.",kk:"Бөлімдерді қосқан сияқтысың. Алдымен ортақ бөлімді тап.",en:"Did you add the denominators? Find a common denominator first."};
  if (matches(-correct) && /[-+]/.test(s))
    return {ru:"Проверь знак результата.",kk:"Нәтиженің таңбасын тексер.",en:"Check the sign of your result."};
}
