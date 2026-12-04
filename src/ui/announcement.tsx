import { useEffect, useState } from "react";

type Props = {
  message: string;
  round: number;
};

type Said = {
  message: string;
  round: number;
};

const sayAfterMs = 100;

function Announcement({ message, round }: Props) {
  const [said, setSaid] = useState<Said | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setSaid({ message, round }), sayAfterMs);
    return () => clearTimeout(timer);
  }, [message, round]);

  return (
    <p data-slot="announcement" aria-live="polite" className="sr-only">
      {said?.round === round ? said.message : ""}
    </p>
  );
}

export { Announcement };
