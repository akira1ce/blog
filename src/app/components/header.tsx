import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import GlobalSearch from './global-search';

const Header = () => {
  const links = [
    { label: 'About', href: '/about' },
    { label: 'Posts', href: '/posts' },
    { label: 'Categories', href: '/categories' },
    { label: 'Bookmarks', href: '/bookmarks' },
  ];
  return (
    <header className="surface-border bg-main/80 sticky top-0 z-10 border-b backdrop-blur-md">
      <div className="mx-auto grid min-h-14 max-w-4xl grid-cols-[1fr_auto] items-center gap-y-1 px-6 py-2 sm:flex sm:justify-between sm:py-0 md:px-8">
        <div className="contents sm:flex sm:items-center sm:gap-1">
          <Link
            href="/"
            className="text-fore mr-4 text-lg font-semibold tracking-tight transition-opacity duration-200 hover:opacity-70"
          >
            Akira1ce
          </Link>
          <nav className="col-span-2 row-start-2 flex flex-wrap items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-fore/60 hover:text-fore px-1.5 py-1.5 text-sm transition-colors duration-200 sm:px-2.5"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="col-start-2 row-start-1 flex items-center gap-2">
          <GlobalSearch />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};

export default Header;
