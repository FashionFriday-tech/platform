import React from 'react';

interface ProfileSectionProps {
  title: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  badge?: React.ReactNode;
}

export const ProfileSection = ({ title, icon: Icon, children, badge }: ProfileSectionProps) => (
  <section className="bg-background-elevated border-border overflow-hidden rounded-border border shadow-sm">
    <div className="bg-background-muted border-border flex items-center justify-between gap-2 border-b px-6 py-4">
      <div className="flex items-center gap-2.5">
        {Icon && <Icon size={18} className="text-foreground" />}
        <h3 className="text-foreground text-sm font-black tracking-wider uppercase">{title}</h3>
      </div>
      {badge && (
        <div className="text-foreground border-foreground/20 flex -skew-x-[12deg] items-center rounded-border border px-3 py-1 text-[10px] font-bold tracking-widest uppercase">
          <span className="flex skew-x-[12deg] items-center gap-1">{badge}</span>
        </div>
      )}
    </div>
    <div className="p-6">{children}</div>
  </section>
);
