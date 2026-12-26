import { Children, cloneElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

type Entry = { id: string; title: string; node: ReactElement<{ id?: string }> };

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Pulls each <section><h2> out of the page so a contents list can link to it. */
function sectionsOf(children: ReactNode): Entry[] {
  const out: Entry[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; id?: string }>(child) || child.type !== "section")
      return;
    let title = "";
    Children.forEach(child.props.children, (c) => {
      if (!title && isValidElement<{ children?: ReactNode }>(c) && c.type === "h2")
        title = textOf(c.props.children);
    });
    if (title) out.push({ id: slug(title), title, node: child });
  });
  return out;
}

/** Help, terms and privacy: a readable column, clear headings and, when long, a contents list. */
export function LegalPage({
  title,
  lead,
  updated,
  children,
}: {
  title: string;
  lead: string;
  updated?: string;
  children: ReactNode;
}): JSX.Element {
  const entries = sectionsOf(children);
  const showToc = entries.length >= 4;
  return (
    <PublicLayout>
      <Container className="pt-fl-xl pb-section">
        <header className="mb-fl-l max-w-measure space-y-3">
          <h1 className="t-h1 text-balance">{title}</h1>
          <p className="text-textMuted t-lead">{lead}</p>
          {updated ? <p className="text-textMuted text-sm">Last updated {updated}</p> : null}
        </header>
        <div className="gap-fl-xl grid items-start lg:grid-cols-[minmax(calc(12*var(--u)),calc(16*var(--u)))_minmax(0,var(--measure))]">
          {showToc ? (
            <nav
              aria-label="On this page"
              className="top-[calc(var(--header-h)+calc(1.5*var(--u)))] order-last lg:sticky lg:order-first"
            >
              <p className="mb-2 text-sm font-semibold">On this page</p>
              <ul className="border-border space-y-1 border-l">
                {entries.map((e) => (
                  <li key={e.id}>
                    <a
                      href={`#${e.id}`}
                      className="text-textMuted hover:text-text -ml-px block border-l-2 border-transparent py-1 pl-4 hover:border-current"
                    >
                      {e.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="legal space-y-fl-l [&_h2]:text-text [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:py-0.5 [&_p]:mt-3 [&_section]:scroll-mt-[calc(var(--header-h)+calc(1.5*var(--u)))]">
            {showToc ? entries.map((e) => cloneElement(e.node, { key: e.id, id: e.id })) : children}
          </div>
        </div>
      </Container>
    </PublicLayout>
  );
}
