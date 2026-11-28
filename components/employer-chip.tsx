// An employer's monogram: the first letter of the name on the employer's tint (1 to 6). It's decorative, because the
// name is always written beside it or in the same row.
export function Monogram({ name, tint }: { name: string; tint: number }) {
  return (
    <span className={`dm-mono dm-mono-${tint}`} aria-hidden="true">
      {[...name.trim()][0]}
    </span>
  );
}
