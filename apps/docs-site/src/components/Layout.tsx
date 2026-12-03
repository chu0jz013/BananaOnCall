import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';
import { FEEDBACK_URL } from '../links';

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-6 py-3 lg:px-10">
          <Link
            to="/"
            className="font-display flex items-center gap-2.5 text-lg font-bold tracking-[-0.01em]"
          >
            <img src="/picture/logo-mark-64.png" alt="" width={32} height={32} className="h-8 w-8" />
            <span>
              Banana<span className="text-banana">OnCall</span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle toLight="Switch to light" toDark="Switch to dark" />
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? 'Close contents' : 'Open contents'}
              className="border border-line px-2 py-1 font-mono text-xs text-soft lg:hidden"
            >
              ☰
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-line px-6 py-5 lg:hidden">
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-12 px-6 lg:px-10">
        <div className="hidden w-56 shrink-0 py-14 lg:block">
          <div className="sticky top-24">
            <Sidebar />
          </div>
        </div>

        <main className="min-w-0 flex-1 py-14">{children}</main>
      </div>

      <footer className="mt-16 border-t border-line">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-baseline gap-x-8 gap-y-2 px-6 py-8 lg:px-10">
          {/* self-center: the row is items-baseline and an image has no useful baseline. */}
          <span className="font-display flex items-center gap-2 self-center text-base font-bold">
            <img
              src="/picture/logo-mark-64.png"
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px]"
            />
            BananaOnCall
          </span>
          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-soft underline decoration-banana decoration-2 underline-offset-4 transition-colors hover:text-text"
          >
            Feedback ↗
          </a>
          <span className="ml-auto font-mono text-xs text-soft">Apache-2.0</span>
        </div>
      </footer>
    </div>
  );
}
