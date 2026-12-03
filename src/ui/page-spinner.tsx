import { Spinner } from "@/ui/spinner";

function PageSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner className="size-6" />
    </div>
  );
}

export { PageSpinner };
