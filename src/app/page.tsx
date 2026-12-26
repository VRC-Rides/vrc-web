import { HomeView } from "@/components/home/HomeView";
import { PublicLayout } from "@/components/layout/PublicLayout";

// Rendered per request; the API answers are cached for 120 seconds in serverGet. A page cached
// whole would keep a failed render, such as the one made at build time when the API is not reachable.
export const dynamic = "force-dynamic";

export default function HomePage(): JSX.Element {
  return (
    <PublicLayout clearBadge={false}>
      <HomeView />
    </PublicLayout>
  );
}
