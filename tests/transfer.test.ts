import {it, expect} from "vitest";
import {genTask,taskKey} from "../src/data/gen";
import {TOPICS} from "../src/data/graph";
import {transfer} from "../src/lib/transfer";
import {mistake} from "../src/lib/mistake";
it("offers unseen work on the same topic",()=>{
  for(const t of TOPICS){
    const a=genTask(t.id,0,13);
    const seen=new Set([taskKey(a),taskKey(genTask(t.id,1,42))]);
    const next=transfer(a,seen,42)!;
    expect(next.topicId).toBe(t.id);
    expect(seen.has(taskKey(next))).toBe(false);
  }
});
it("distinguishes intermediate answers from the requested value",()=>{
  expect(mistake("Цена 500 ₸. Скидка 20%", "100",400)?.ru).toContain("скидки");
  expect(mistake("Среднее: 1, 2, 3, 6", "12",3)?.ru).toContain("сумма");
  expect(mistake("Среднее: 1, 2, 3, 6", "3",3)).toBeUndefined();
});
