import { HomeView } from "@/components/home/HomeView";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const revalidate = 120;

export default function HomePage(): JSX.Element {
  return (
    <PublicLayout>
      <HomeView />
    </PublicLayout>
  );
}
