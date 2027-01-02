'use client';

import React, { useMemo, useState } from 'react';

import { type AffiliateDailyTrendPoint } from '../types';

interface PartnerTrendsChartProps {
  trends: AffiliateDailyTrendPoint[];
  showEarningsTable?: boolean;
  accentHex?: string;
}

export function PartnerTrendsChart({
  trends,
  showEarningsTable = false,
  accentHex = '#d4a238',
}: PartnerTrendsChartProps) {
  const [range, setRange] = useState<7 | 30>(7);

  const slice = useMemo(() => trends.slice(-range), [range, trends]);

  const maxVisitors = useMemo(
    () => Math.max(4, ...slice.map((d) => d.visitors)),
    [slice],
  );
  const maxOrders = useMemo(
    () => Math.max(2, ...slice.map((d) => d.orders)),
    [slice],
  );

  const totalVisitors = useMemo(
    () => slice.reduce((sum, d) => sum + d.visitors, 0),
    [slice],
  );
  const totalOrders = useMemo(
    () => slice.reduce((sum, d) => sum + d.orders, 0),
    [slice],
  );

  const earningRows = useMemo(
    () => [...slice].reverse().filter((d) => d.orders > 0 || d.earnings > 0 || d.visitors > 0),
    [slice],
  );

  // SVG chart dimensions
  const W = 640;
  const H = 190;
  const PAD_X = 16;
  const PAD_Y = 20;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;

  const getX = (i: number) =>
    slice.length <= 1 ? W / 2 : PAD_X + (i / (slice.length - 1)) * innerW;

  const getVisitorY = (v: number) => PAD_Y + innerH - (v / maxVisitors) * innerH;
  const getOrderY = (o: number) => PAD_Y + innerH - (o / maxOrders) * innerH;

  const visitorLine = slice
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getVisitorY(d.visitors).toFixed(1)}`)
    .join(' ');

  const visitorArea = slice.length
    ? `${visitorLine} L ${getX(slice.length - 1).toFixed(1)} ${(PAD_Y + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(PAD_Y + innerH).toFixed(1)} Z`
    : '';

  const orderLine = slice
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getOrderY(d.orders).toFixed(1)}`)
    .join(' ');

  const formatShortDate = (iso: string) => {
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  };

  return (
    <div className="space-y-4">
      {/* Visitors & Orders Trends Graph */}
      <section className="bg-background border-border rounded-border space-y-4 border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
              Visitors & Orders Trend
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentHex }}
                />
                {totalVisitors.toLocaleString('en-IN')} Visitors
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <span className="bg-foreground h-2 w-2 rounded-full" />
                {totalOrders.toLocaleString('en-IN')} Orders
              </span>
            </div>
          </div>

          <div className="bg-background-muted/40 border-border rounded-border flex items-center gap-1 border p-1">
            {([7, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => {
                  setRange(days);
                }}
                className={`rounded-border px-3 py-1 text-[9px] font-black tracking-widest uppercase transition-all ${
                  range === days ? 'bg-foreground text-background' : 'opacity-45'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-hidden">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full sm:h-48" aria-label="Visitors and Orders Trend">
            <defs>
              <linearGradient id="ff-visitor-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
                <stop offset="100%" stopColor={accentHex} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Subtle horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = PAD_Y + innerH * ratio;
              return (
                <line
                  key={ratio}
                  x1={PAD_X}
                  x2={W - PAD_X}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="4 4"
                />
              );
            })}

            {visitorArea && <path d={visitorArea} fill="url(#ff-visitor-area)" />}
            {visitorLine && (
              <path
                d={visitorLine}
                fill="none"
                stroke={accentHex}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {orderLine && (
              <path
                d={orderLine}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.85"
                strokeWidth="2"
                strokeDasharray={slice.length > 14 ? undefined : '0'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data dots for 7D view */}
            {slice.length <= 10 &&
              slice.map((d, i) => (
                <g key={d.date}>
                  <circle cx={getX(i)} cy={getVisitorY(d.visitors)} r="3.5" fill="#d4a238" />
                  {d.orders > 0 && (
                    <circle cx={getX(i)} cy={getOrderY(d.orders)} r="3" fill="currentColor" />
                  )}
                </g>
              ))}
          </svg>

          {/* X-axis dates */}
          <div className="flex items-center justify-between px-2 font-mono text-[9px] opacity-40">
            <span>{slice[0] ? formatShortDate(slice[0].date) : ''}</span>
            <span>
              {slice[Math.floor(slice.length / 2)]
                ? formatShortDate(slice[Math.floor(slice.length / 2)].date)
                : ''}
            </span>
            <span>{slice[slice.length - 1] ? formatShortDate(slice[slice.length - 1].date) : ''}</span>
          </div>
        </div>
      </section>

      {/* Separate Daily Earnings Table (shown on Wallet page when enabled) */}
      {showEarningsTable && (
      <section className="bg-background border-border rounded-border overflow-hidden border">
        <div className="border-border bg-background-muted/20 flex items-center justify-between gap-2 border-b px-3.5 py-3 sm:px-5">
          <h3 className="text-[9px] font-black tracking-[0.22em] uppercase opacity-60 sm:tracking-[0.28em]">
            Daily Earnings ({range}D)
          </h3>
          <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums">
            Total: ₹
            {slice
              .reduce((sum, d) => sum + d.earnings, 0)
              .toLocaleString('en-IN')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-border/60 border-b text-[9px] font-black tracking-[0.18em] uppercase opacity-45">
              <tr>
                <th className="px-3.5 py-2.5 sm:px-5">Date</th>
                <th className="px-2.5 py-2.5 text-right sm:px-5">Visitors</th>
                <th className="px-2.5 py-2.5 text-right sm:px-5">Orders</th>
                <th className="px-3.5 py-2.5 text-right sm:px-5">Earnings</th>
              </tr>
            </thead>
            <tbody className="divide-border/40 divide-y">
              {earningRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-[11px] opacity-45">
                    No activity recorded in the last {range} days yet.
                  </td>
                </tr>
              ) : (
                earningRows.map((row) => (
                  <tr key={row.date} className="hover:bg-foreground/[0.02]">
                    <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap sm:px-5">
                      {new Date(`${row.date}T00:00:00Z`).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums sm:px-5">
                      {row.visitors}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums sm:px-5">
                      {row.orders}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-black whitespace-nowrap tabular-nums italic sm:px-5">
                      ₹{row.earnings.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  );
}
