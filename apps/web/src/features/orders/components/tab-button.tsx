import React from 'react';

interface TabButtonProps {
  isActive: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}

export function TabButton({ isActive, label, count, onClick }: TabButtonProps) {
  return (
    <div className="group relative min-w-fit flex-1">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 ${
          isActive
            ? 'border-black/80 dark:border-white/80'
            : 'border-border group-hover:border-foreground/50'
        }`}
      />
      <button
        type="button"
        onClick={onClick}
        className={`relative z-10 flex w-full -skew-x-[12deg] cursor-pointer items-stretch justify-between overflow-hidden border whitespace-nowrap transition-all active:scale-[0.98] ${
          isActive
            ? 'border-zinc-800 bg-black text-white shadow-lg dark:border-zinc-300 dark:bg-white dark:text-black'
            : 'border-border bg-background text-foreground-subtle hover:border-foreground/50 hover:text-foreground'
        }`}
      >
        <span className="flex flex-1 skew-x-[12deg] items-center justify-center px-4 py-2.5 text-xs font-black tracking-widest uppercase sm:px-6 sm:text-sm">
          {label}
        </span>
        {count !== undefined && (
          <span
            className={`flex shrink-0 items-center justify-center self-stretch px-3 text-[11px] font-black transition-colors sm:px-3.5 ${
              isActive
                ? 'bg-white text-black dark:bg-black dark:text-white'
                : 'bg-background-muted text-foreground-subtle border-border border-l group-hover:text-foreground'
            }`}
          >
            <span className="skew-x-[12deg] tabular-nums">{count}</span>
          </span>
        )}
      </button>
    </div>
  );
}
