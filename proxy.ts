import { NextResponse, type NextRequest } from "next/server";

const CANONICAL_HOST = "kalihcoffee.com";

// www.kalihcoffee.com menjawab sama persis dengan domain telanjang, jadi tiap halaman
// terindeks dua kali. Dialihkan di proxy, bukan di redirects() next.config: halaman
// prerender seperti beranda disajikan langsung dari cache rute dan tidak pernah melewati
// aturan redirect (pola yang sama di sdbi).
export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0];
  if (host !== `www.${CANONICAL_HOST}`) return NextResponse.next();

  const url = new URL(request.url);
  url.protocol = "https:";
  url.host = CANONICAL_HOST;
  url.port = "";
  return NextResponse.redirect(url, 308);
}

export const config = {
  // Aset statis tidak membawa peringkat, jadi tidak perlu diperiksa host-nya satu per satu.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
