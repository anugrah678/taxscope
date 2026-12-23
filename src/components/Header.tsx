import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'revenue-analysis', label: 'Revenue Analysis' },
  { id: 'anomalies', label: 'Anomalies' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'insights', label: 'Insights' },
];

export const Header: React.FC<HeaderProps> = ({ activeSection, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled
          ? 'bg-[#F5F3EE]/95 backdrop-blur-sm border-b border-[#202522]/14'
          : 'bg-[#F5F3EE] border-b border-[#202522]/10'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="group flex flex-col items-start text-left focus-visible:outline-offset-4 cursor-pointer"
          aria-label="TAXSCOPE home"
        >
          <span className="font-mono text-[15px] font-medium tracking-[0.22em] text-[#202522] leading-none">
            TAXSCOPE
          </span>
          <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.24em] text-[#85877F] leading-none">
            Revenue Intelligence
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-8" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-2 text-[13px] tracking-[0.01em] transition-colors cursor-pointer ${
                  isActive ? 'text-[#202522] font-medium' : 'text-[#5C5E57] hover:text-[#202522]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 -bottom-[17px] h-[1.5px] bg-[#315CF5] transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Right status pill + mobile trigger */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => handleLinkClick('data-sources')}
            className="hidden sm:inline-flex items-center gap-2 border border-[#D77A43]/40 bg-[#D77A43]/8 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-[#9A4E1F] transition-colors hover:bg-[#D77A43]/14 cursor-pointer"
            title="Illustrative demo dataset — click to inspect data sources and limitations"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D77A43]" aria-hidden="true" />
            Demo Data
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center border border-[#202522]/15 text-[#202522] lg:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#202522]/12 bg-[#F5F3EE] px-5 py-4 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`flex items-center justify-between border-b border-[#202522]/10 py-3 text-left text-[15px] cursor-pointer ${
                    isActive ? 'font-medium text-[#315CF5]' : 'text-[#202522]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#315CF5]" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLinkClick('data-sources')}
              className="mt-4 inline-flex w-fit items-center gap-2 border border-[#D77A43]/40 bg-[#D77A43]/10 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#9A4E1F] cursor-pointer"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#D77A43]" aria-hidden="true" />
              Demo Data · View Sources
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
