import React from 'react';
import type { AnalyticalInsight } from '../types/tax';

interface InsightsSectionProps {
  insights: AnalyticalInsight[];
}

const TONE_ACCENT: Record<AnalyticalInsight['tone'], string> = {
  positive: 'text-[#176B50]',
  warning: 'text-[#D77A43]',
  neutral: 'text-[#315CF5]',
};

export const InsightsSection: React.FC<InsightsSectionProps> = ({ insights }) => {
  return (
    <section id="insights" className="bg-[#ECE9E1]/55 rule-b scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-18 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 rule-b">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
              05 — Analytical Brief
            </span>
            <h2 className="font-editorial mt-2 text-[clamp(2.2rem,3.8vw,3.4rem)] font-normal tracking-[-0.02em] leading-[1.06] text-[#202522]">
              What the numbers reveal.
            </h2>
          </div>
          <p className="text-[12.5px] font-mono text-[#5C5E57]">
            Computed dynamically from active filters
          </p>
        </div>

        <div className="divide-y divide-[#202522]/14">
          {insights.map((insight, idx) => (
            <article
              key={insight.id}
              className="py-8 lg:py-9 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-baseline"
            >
              <div className="md:col-span-2 flex items-baseline gap-3">
                <span className="font-mono text-[12px] text-[#85877F] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C5E57]">
                  {insight.category}
                </span>
              </div>

              <div className="md:col-span-7">
                <h3 className="font-editorial text-[clamp(1.35rem,2vw,1.75rem)] font-normal leading-[1.2] text-[#202522]">
                  {insight.headline}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#5C5E57]">
                  {insight.explanation}
                </p>
                <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#85877F]">
                  Period: {insight.period}
                </p>
              </div>

              <div className="md:col-span-3 md:text-right">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#85877F]">
                  {insight.metricLabel}
                </span>
                <span
                  className={`font-editorial mt-1 block text-[2.2rem] leading-none tabular-nums ${
                    TONE_ACCENT[insight.tone]
                  }`}
                >
                  {insight.metricValue}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
