// Offer a hypothesis only when the submitted value matches a specific wrong operation.
export function mistake(prompt: string, raw: string, correct: number) {
  const s = prompt.replace(/−/g, "-").replace(/\s/g, "");
  const input = raw.trim().replace(",", ".").replace("−", "-");
  if (!/^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(input)) return;
  const [n,d=1] = input.split("/").map(Number);
  const v = n/d;
  const matches = (x:number) => Number.isFinite(v) && Math.abs(x-v)<1e-5;
  if (matches(correct)) return;
  const discount = s.match(/(\d+)₸[^\d]{0,32}(\d+)%/);
  if (discount && /скидк|жеңілдік|discount/i.test(s)) {
    const amount = +discount[1] * +discount[2] / 100;
    if (Math.abs(correct - (+discount[1] - amount)) < 1e-5 && matches(amount))
      return {ru:"Похоже, ты нашёл размер скидки. Какую сумму нужно заплатить после неё?",kk:"Жеңілдік сомасын тапқан сияқтысың. Қанша төлеу керек?",en:"That looks like the discount. How much is left to pay?"};
  }
  const mean = s.match(/(\d+),(\d+),(\d+),(\d+)/);
  if (mean && /среднее|орташа|mean/i.test(s)) {
    const sum = mean.slice(1).reduce((a,x)=>a+Number(x),0);
    if (matches(sum) && sum === 4 * correct)
      return {ru:"Это сумма. На сколько дней нужно её разделить?",kk:"Бұл қосынды. Оны неше күнге бөлу керек?",en:"That is the total. How many days should you divide by?"};
  }
  const eq = s.match(/(\d+)\(x-(\d+)\)=(\d*)x/);
  if (eq && matches(Number(eq[2])/(Number(eq[1])-Number(eq[3]||1))))
    return {ru:"Проверь раскрытие скобок. На коэффициент нужно умножить оба слагаемых.",kk:"Жақшаны тексер. Екі қосылғышты да коэффициентке көбейт.",en:"Check distribution. Multiply both terms by the coefficient."};
  const f = s.match(/(\d+)\/(\d+)\+(\d+)\/(\d+)/);
  if (f && matches((+f[1]+ +f[3])/(+f[2]+ +f[4])))
    return {ru:"Возможно, ты сложил знаменатели. Сначала найди общий знаменатель.",kk:"Бөлімдерді қосқан сияқтысың. Алдымен ортақ бөлімді тап.",en:"Did you add the denominators? Find a common denominator first."};
  if (matches(-correct) && /[-+]/.test(s))
    return {ru:"Проверь знак результата.",kk:"Нәтиженің таңбасын тексер.",en:"Check the sign of your result."};
}
