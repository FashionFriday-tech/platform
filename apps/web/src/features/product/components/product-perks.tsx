import { CreditCardIcon, RefreshCcwIcon, ShieldCheckIcon, TruckIcon } from '@ff/ui';

export default function ProductPerks({ isCodAvailable = false }: { isCodAvailable?: boolean }) {
  const perks = [
    { icon: <TruckIcon size={18} />, title: '2–7 Working Days', desc: 'After 24–48h dispatch' },
    {
      icon: <RefreshCcwIcon size={18} />,
      title: 'Damaged Return Only',
      desc: '7-day window • T&C apply',
    },
    isCodAvailable
      ? {
          icon: <CreditCardIcon size={18} />,
          title: 'COD Eligible',
          desc: '₹200 non-refundable fee',
        }
      : {
          icon: <CreditCardIcon size={18} />,
          title: 'Prepaid Only',
          desc: 'Free shipping • UPI/Cards',
        },
    {
      icon: <ShieldCheckIcon size={18} />,
      title: 'Quality Checked',
      desc: 'Inspected before dispatch',
    },
  ];

  return (
    <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {perks.map((perk, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-[1.5rem] border border-[var(--border-default)] bg-[var(--surface-muted)] p-5"
        >
          <div className="shrink-0 text-[var(--brand-primary)]">{perk.icon}</div>
          <div>
            <h4 className="mb-1 text-[10px] leading-none font-black tracking-widest uppercase">
              {perk.title}
            </h4>
            <p className="text-[10px] text-[var(--text-secondary)]">{perk.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
