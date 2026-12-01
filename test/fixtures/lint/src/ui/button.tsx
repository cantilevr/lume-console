type Props = { children: string; className?: string; style?: { color: string } };

export function Button({ children, className, style }: Props) {
  return (
    <button className={className} style={style}>
      {children}
    </button>
  );
}
