import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export function PublicHeader() {
  const user = useAuthStore((s) => s.user);

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-[#292524]/80 dark:border-stone-700 bg-[#FAFAF5]/95 dark:bg-[#1A1816]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <Link
          to="/"
          className="font-hand text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0E8] whitespace-nowrap shrink-0"
        >
          InterviewIQ
        </Link>

        <nav className="hidden md:flex items-center gap-7 font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300">
          <a
            href="/#how-it-works"
            className="pencil-link hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            How it works
          </a>
          <a
            href="/#features"
            className="pencil-link hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </a>
          <a
            href="/#roles"
            className="pencil-link hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Roles
          </a>
          <a
            href="/#faq"
            className="pencil-link hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        <div className="shrink-0">
          <Link
            to={user ? '/dashboard' : '/signup'}
            style={{ borderRadius: '10px 4px 9px 5px / 5px 9px 4px 10px' }}
            className="inline-flex items-center justify-center border-2 border-[#1C1917] dark:border-stone-200 bg-[#C2410C] dark:bg-orange-600 px-4 py-1.5 text-sm font-medium text-[#FFFDF9] shadow-[3px_3px_0px_#1C1917] dark:shadow-[3px_3px_0px_rgba(0,0,0,0.65)] hover:bg-[#9A3412] hover-wobble transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open notebook' : 'Start practicing →'}
          </Link>
        </div>
      </div>
    </header>
  );
}
