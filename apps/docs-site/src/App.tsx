import { useEffect, useMemo } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BrowserRouter, Link, useLocation } from 'react-router';
import { Layout } from './components/Layout';
import { AlertDemo } from './components/AlertDemo';
import { Toc } from './components/Toc';
import { articleHref, headings, parser, remarkHeadingIds } from './documents.mjs';
import { pages } from './pages';

function Article({ page }: { page: (typeof pages)[number] }) {
  const sections = useMemo(() =>
    headings(parser.parse(page.markdown)).filter(section => section.depth === 2), [page]);
  const showToc = page.path !== '/demo' && sections.length > 0;
  return (
    <div className={showToc ? 'grid gap-10 xl:grid-cols-[minmax(0,1fr)_13rem]' : ''}>
      <div className="min-w-0">
        <article className={page.path === '/' ? 'markdown overview' : 'markdown'}>
          <Markdown remarkPlugins={[remarkGfm, remarkHeadingIds]} components={{
            h1: ({ children, id }) => page.path === '/' ? (
              <header className="flex items-center justify-between gap-8 border-b border-line pb-6">
                <h1 id={id}>{children}</h1>
                <img src="/picture/logo-lockup-480.png" alt="" width={168} height={168}
                  className="hidden h-40 w-40 shrink-0 lg:block" />
              </header>
            ) : <h1 id={id}>{children}</h1>,
            a: ({ href = '', children, title }) => {
              const to = articleHref(page.file, href);
              return to.startsWith('/') && !to.startsWith('//')
                ? <Link to={to} title={title}>{children}</Link>
                : <a href={to} title={title}>{children}</a>;
            },
            table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
          }}>{page.markdown}</Markdown>
        </article>
        {page.path === '/demo' && <div className="mt-8"><AlertDemo /></div>}
      </div>
      {showToc && <aside className="hidden xl:block"><div className="sticky top-24 max-h-[80vh] overflow-auto">
        <Toc label="On this page" sections={sections} />
      </div></aside>}
    </div>
  );
}

function Shell() {
  const { pathname, hash } = useLocation();
  const page = pages.find(p => p.path === (pathname.replace(/\/$/, '') || '/'));
  useEffect(() => {
    document.title = (page?.title ?? 'Page not found') + ' · BananaOnCall';
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    try {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    } catch {
      // A malformed fragment in a shared URL still opens the article.
    }
  }, [page, hash]);

  return <Layout>{page ? <Article key={page.file} page={page} /> : (
    <div className="markdown"><h1>Page not found</h1><Link to="/">Back to documentation</Link></div>
  )}</Layout>;
}

export function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}
