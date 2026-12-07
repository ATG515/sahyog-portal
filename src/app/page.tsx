import { PublicPage } from "@/components/layout/public-page";
import { Landing } from "@/components/public/landing";

export default function Home() {
  return (
    <PublicPage active="home">
      <Landing />
    </PublicPage>
  );
}
