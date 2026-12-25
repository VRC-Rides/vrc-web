/* eslint-disable @next/next/no-img-element -- small static thumbnails */
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { type DemoPhotoCredits, SITE_PHOTOS } from "@/lib/photoCredits";
import { serverGet } from "@/lib/server-api";

export const metadata = {
  title: "Photo credits",
  description:
    "Who took the photographs used on VRC Rides, where they come from and their licences.",
};

function Credit({
  author,
  sourceUrl,
  licence,
  licenceUrl,
  changes,
  source = "Wikimedia Commons",
}: {
  author: string;
  sourceUrl: string;
  licence: string;
  licenceUrl: string;
  changes: string;
  source?: string;
}): JSX.Element {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-base">
      <dt className="text-textMuted">Author</dt>
      <dd>{author}</dd>
      <dt className="text-textMuted">Source</dt>
      <dd className="break-words">
        <a href={sourceUrl} className="link" rel="noopener noreferrer">
          {source}
        </a>
      </dd>
      <dt className="text-textMuted">Licence</dt>
      <dd>
        <a href={licenceUrl} className="link" rel="noopener noreferrer license">
          {licence}
        </a>
      </dd>
      <dt className="text-textMuted">Changes</dt>
      <dd>{changes}</dd>
    </dl>
  );
}

export default async function PhotoCreditsPage(): Promise<JSX.Element> {
  const demo = (await serverGet<DemoPhotoCredits>("/api/photo-credits/", 300))?.demo ?? [];
  return (
    <PublicLayout>
      <Container className="pt-fl-xl pb-section">
        <header className="mb-fl-l max-w-measure space-y-3">
          <h1 className="t-h1">Photo credits</h1>
          <p className="text-textMuted t-lead">
            The photographs on this site are used under licences that allow commercial use. Here is
            who took each one, where it comes from, its licence and what we changed.
          </p>
        </header>

        <section aria-labelledby="site-photos" className="space-y-5">
          <h2 id="site-photos" className="t-h2">
            Site photos
          </h2>
          <ul className="grid-cards">
            {SITE_PHOTOS.map((p) => (
              <li key={p.file} className="bg-surface border-border rounded-xl border p-4">
                <img
                  src={p.file}
                  alt={p.subject}
                  loading="lazy"
                  className="bg-muted mb-4 aspect-[2/1] w-full rounded-lg object-cover"
                />
                <h3 className="t-card">{p.subject}</h3>
                <p className="text-textMuted mb-3 text-sm">Used on: {p.usedOn}</p>
                <Credit
                  author={p.author}
                  sourceUrl={p.sourceUrl}
                  licence={p.licence}
                  licenceUrl={p.licenceUrl}
                  changes={p.changes}
                  source={p.source}
                />
              </li>
            ))}
          </ul>
        </section>

        {demo.length ? (
          <section aria-labelledby="demo-photos" className="mt-fl-xl space-y-5">
            <div className="max-w-measure space-y-2">
              <h2 id="demo-photos" className="t-h2">
                Demo car photos
              </h2>
              <p className="text-textMuted">
                This test site shows demo cars so you can try it out. Their photos are of real cars
                of the same year and model, credited below. Demo cars never appear on the live site.
              </p>
            </div>
            <div className="space-y-6">
              {demo.map((car) => (
                <div key={car.car}>
                  <h3 className="t-h3 mb-3">{car.car}</h3>
                  <ul className="grid-cards">
                    {car.photos.map((p) => (
                      <li key={p.number} className="bg-surface border-border rounded-xl border p-4">
                        <p className="mb-2 font-semibold">Photo {p.number}</p>
                        <Credit
                          author={p.author}
                          sourceUrl={p.source_url}
                          licence={p.licence}
                          licenceUrl={p.licence_url}
                          changes={p.changes}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </PublicLayout>
  );
}
