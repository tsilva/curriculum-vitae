export function CornerBrackets() {
  return (
    <>
      <span aria-hidden="true" className="absolute top-2 left-2 text-cyan/30 font-[family-name:var(--font-mono)] text-xs select-none">&#x250C;&#x2500;</span>
      <span aria-hidden="true" className="absolute top-2 right-2 text-cyan/30 font-[family-name:var(--font-mono)] text-xs select-none">&#x2500;&#x2510;</span>
      <span aria-hidden="true" className="absolute bottom-2 left-2 text-cyan/30 font-[family-name:var(--font-mono)] text-xs select-none">&#x2514;&#x2500;</span>
      <span aria-hidden="true" className="absolute bottom-2 right-2 text-cyan/30 font-[family-name:var(--font-mono)] text-xs select-none">&#x2500;&#x2518;</span>
    </>
  );
}
