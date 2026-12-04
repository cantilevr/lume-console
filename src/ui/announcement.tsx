import { useEffect, useState } from "react";

type Props = {
  message: string;
};

function Announcement({ message }: Props) {
  const [said, setSaid] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSaid(message));
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <p data-slot="announcement" aria-live="polite" className="sr-only">
      {said}
    </p>
  );
}

export { Announcement };
