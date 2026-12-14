import { ArrowUpRight } from 'lucide-react';

interface LiveProjectButtonProps {
  onClick?: () => void;
  className?: string;
}

export function LiveProjectButton({ onClick, className = '' }: LiveProjectButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-2 rounded-full border-2 border-[#D7E2EA] px-5 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-sm md:text-base font-medium uppercase tracking-wider text-[#D7E2EA] transition-all duration-300 hover:bg-[#D7E2EA] hover:text-[#0C0C0C] cursor-pointer select-none ${className}`}
    >
      <span>Live Project</span>
      <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </button>
  );
}
