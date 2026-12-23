import { useEffect, useState } from "react";

type Ask = () => Promise<boolean>;

export type Question = {
  leave: () => void;
  stay: () => void;
};

const unsavedForms = new Set<Ask>();

export async function confirmLeaving() {
  for (const ask of unsavedForms) {
    if (!(await ask())) return false;
  }
  return true;
}

export function useAskedToLeave(isChanged: boolean) {
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    if (!isChanged) return;

    const ask: Ask = () =>
      new Promise((resolve) => setQuestion(answering(resolve, () => setQuestion(null))));

    unsavedForms.add(ask);
    return () => {
      unsavedForms.delete(ask);
    };
  }, [isChanged]);

  return question;
}

function answering(resolve: (leaves: boolean) => void, close: () => void): Question {
  return {
    leave: () => {
      close();
      resolve(true);
    },
    stay: () => {
      close();
      resolve(false);
    },
  };
}
