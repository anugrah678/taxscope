import React from 'react';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#171C24] text-[#D7D9D4]">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 rule-dark-b">
          <div>
            <div className="font-mono text-[16px] font-medium tracking-[0.22em] text-[#F5F3EE]">
              TAXSCOPE
            </div>
            <p className="mt-1 text-[10px] font-mono uppercase tracking-[0.24em] text-[#8E948E]">
              India Tax Revenue Intelligence Platform
            </p>
            <p className="mt-4 max-w-[440px] text-[13px] leading-relaxed text-[#9BA09B]">
              Analytical exploration of Indian GST collections using transparent statistical
              screening and out-of-sample evaluated forecasting.
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-7 gap-y-2 text-[12.5px] text-[#A7ACA6]" aria-label="Footer">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'revenue-analysis', label: 'Revenue Analysis' },
              { id: 'anomalies', label: 'Anomalies' },
              { id: 'forecast', label: 'Forecast' },
              { id: 'insights', label: 'Insights' },
              { id: 'data-sources', label: 'Sources & Export' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="hover:text-[#F5F3EE] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] font-mono text-[#8E948E]">
          <span>
            DEMO DATA · Illustrative synthetic dataset — not affiliated with MoF, GSTN, or RBI.
          </span>
          <span>Values in INR Crore · Fiscal year Apr–Mar</span>
        </div>
      </div>
    </footer>
  );
};
