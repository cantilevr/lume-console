import * as React from "react";

type Props = {
  count: string;
  children: React.ReactNode;
  failure?: React.ReactNode;
  more?: React.ReactNode;
};

function PagedList({ count, children, failure, more }: Props) {
  return (
    <div data-slot="paged-list" className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{count}</p>
      {children}
      {failure}
      {more && <div className="flex justify-center">{more}</div>}
    </div>
  );
}

export { PagedList };
