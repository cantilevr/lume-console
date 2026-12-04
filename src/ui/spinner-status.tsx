import { Spinner } from "@/ui/spinner";

type Props = {
  label: string;
  isShown: boolean;
};

function SpinnerStatus({ label, isShown }: Props) {
  return (
    <div role="status" className="flex min-h-5 items-center justify-center gap-3 py-4 text-sm">
      {isShown && (
        <>
          <Spinner aria-hidden="true" />
          {label}
        </>
      )}
    </div>
  );
}

export { SpinnerStatus };
