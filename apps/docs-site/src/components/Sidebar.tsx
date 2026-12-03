import { NavLink } from 'react-router';
import { navigation } from '../pages';
import { repo } from '../documents.mjs';
import { FEEDBACK_URL } from '../links';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Contents">
      <div className="eyebrow mb-4 text-soft">Contents</div>
      <ul className="space-y-px">
        {navigation.map((r) => (
          <li key={r.path}>
            <NavLink
              to={r.path}
              end={r.path === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `block border-l-2 py-[6px] pl-3 text-sm transition-colors ${
                  isActive
                    ? 'border-banana font-medium text-text'
                    : 'border-transparent text-soft hover:text-text'
                }`
              }
            >
              {r.title}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
        <a
          href="/archive/design-v0.1"
          className="block text-soft transition-colors hover:text-text"
        >
          Design v0.1 ↗
        </a>
        <a
          href={repo}
          target="_blank"
          rel="noreferrer"
          className="block text-soft transition-colors hover:text-text"
        >
          Source ↗
        </a>
      </div>

      <div className="mt-6 border-t border-line pt-6">
        <a
          href={FEEDBACK_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-block border border-strong px-3 py-2 font-mono text-[.6875rem] tracking-[.08em] uppercase transition-colors hover:bg-wash"
        >
          Feedback ↗
        </a>
      </div>
    </nav>
  );
}
