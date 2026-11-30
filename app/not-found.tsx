import NotFoundView from "@/components/NotFoundView";
import SiteShell from "@/components/SiteShell";

/**
 * Berkas ini harus tetap di akar `app/`: hanya `app/not-found.tsx` yang dipakai
 * Next untuk URL yang tidak cocok dengan rute mana pun. Karena letaknya di atas
 * grup (site), layout grup itu tidak ikut dirender, jadi kerangkanya dipasang
 * sendiri lewat SiteShell supaya halaman 404 tetap punya navbar dan footer.
 * notFound() dari halaman di dalam (site) memakai app/(site)/not-found.tsx.
 */
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundView />
    </SiteShell>
  );
}
