/** One key or a sequence of keys ('G', 'T'), drawn as key caps. Screen readers hear the keys joined by 'rồi'. */
export function Kbd({ keys, className = '' }: { keys: string[]; className?: string }) {
  return <span className={`kbd-group ${className}`.trim()}>
    {keys.map((key, index) => <kbd key={`${index}-${key}`} className="kbd">{key}</kbd>)}
  </span>
}
