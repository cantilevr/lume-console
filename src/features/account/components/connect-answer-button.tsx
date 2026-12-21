import type { ConnectAnswer } from "@/features/account/model/connect";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";

type Props = {
  answer: ConnectAnswer;
  sending: ConnectAnswer | null;
  variant?: "default" | "outline";
  onClick: () => void;
  children: React.ReactNode;
};

export function ConnectAnswerButton({ answer, sending, variant, onClick, children }: Props) {
  const isPending = sending === answer;
  const showsSpinner = useDelayedPending(isPending);
  return (
    <Button
      variant={variant}
      isPending={isPending}
      showsSpinner={showsSpinner}
      disabled={sending !== null}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
