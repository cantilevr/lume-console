import { useState } from "react";
import { AskForLink } from "@/features/identity/components/ask-for-link";
import { CheckEmail, type Sent } from "@/features/identity/components/check-email";

type Props = {
  isEnded: boolean;
};

export function SignInPage({ isEnded }: Props) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);

  function onOtherEmail(sent: Sent) {
    setEmail(sent.email);
    setSent(null);
  }

  if (sent) return <CheckEmail sent={sent} onOtherEmail={() => onOtherEmail(sent)} />;
  return (
    <AskForLink email={email} isEnded={isEnded} focusesEmail={email !== ""} onSent={setSent} />
  );
}
