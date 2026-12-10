// SkillBridge mark: a suspension-bridge arch (connecting skills and people) with a spark node above it.
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="SkillBridge logo">
      <rect width="32" height="32" rx="8" fill="#171717" />
      <path d="M7 21C7 12.5 25 12.5 25 21" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M11 16.4V21M16 14.9V21M21 16.4V21" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
      <path d="M5 21H27" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 25H23" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".35" />
      <circle cx="16" cy="8.6" r="2.2" fill="#f59e0b" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-neutral-900">
      <LogoMark />
      <span>
        Skill<span className="text-neutral-500">Bridge</span>
      </span>
    </span>
  );
}
