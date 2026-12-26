import { useState } from "react";
import { tr, type Task } from "../data/graph";
import { seenKeys } from "../data/gen";
import { useT } from "../i18n";
import { getState } from "../lib/store";
import { transfer } from "../lib/transfer";
import { mistake } from "../lib/mistake";
import { TaskCard } from "./TaskCard";

export function Transfer({ source }: {source: Task}) {
  const { lang } = useT();
  const [task] = useState(() => transfer(source, seenKeys(getState().answers.map(a => a.taskId)), Math.floor(Math.random()*900000)));
  const [result, setResult] = useState<boolean>();
  const [raw, setRaw] = useState("");
  if (!task) return null;
  const hint = task.kind === "num" && mistake(tr(task.text, lang), raw, task.answer);
  return <details className="panel flat">
    <summary style={{cursor:"pointer"}}>{{ru:"Применить навык в другой задаче",kk:"Дағдыны басқа есепте қолдану",en:"Apply the skill to a different problem"}[lang]}</summary>
    <p className="small">{{ru:"Без подсказок, вне оценки. Что общего с предыдущей задачей?",kk:"Көмексіз, бағасыз. Алдыңғы есеппен қандай ұқсастық бар?",en:"Unassisted and ungraded. What carries over from the last problem?"}[lang]}</p>
    <TaskCard task={task} onResult={(ok,value)=>{setResult(ok);setRaw(value);}} />
    {result === false && <div role="status">
      <p>{hint ? hint[lang] : tr(task.hints[0],lang)}</p>
      <details><summary>{{ru:"Сверить ход решения",kk:"Шешімді тексеру",en:"Compare reasoning"}[lang]}</summary>
        <p>{tr(task.explanation,lang)}</p>
      </details>
    </div>}
  </details>;
}
