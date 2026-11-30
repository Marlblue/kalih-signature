/**
 * Gerbang audit dependensi yang sempit, dijalankan di CI dan deploy:
 *
 *   pnpm cek:audit
 *
 * `pnpm audit` polos tidak bisa jadi gerbang: advisory baru terus datang dari pohon Sanity
 * Studio/CLI yang cuma jalan saat build, dan perbaikannya menunggu rilis induknya. Yang
 * diperiksa di sini hanya paket yang ikut melayani pengunjung (render server atau terkirim
 * ke browser di halaman biasa).
 */
import { exec } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

/**
 * Paket yang ada di jalur permintaan pengunjung. Daftar tetap, bukan diturunkan dari
 * `dependencies`: `sanity` dan `@sanity/vision` ada di sana tapi cuma dimuat di /studio.
 *
 * isomorphic-dompurify sengaja tidak di sini: jalurnya
 * `sanity > @sanity/cli > @sanity/cli-build > ...`, perkakas build CLI. Jalur itu bisa
 * berubah, jadi cek `pnpm why isomorphic-dompurify` kalau ada advisory baru untuknya.
 */
export const RUNTIME_PACKAGES = new Set([
  "next",
  "react",
  "react-dom",
  // Mengoptimalkan tiap gambar di sisi server.
  "sharp",
  // Ketiganya dipanggil saat render halaman artikel dan kartu-kartunya.
  "next-sanity",
  "@portabletext/react",
  "@sanity/image-url",
]);

/**
 * Segmen jalur yang menandai advisory-nya di luar jalur pengunjung walaupun akarnya paket
 * runtime: `next-sanity` menarik seluruh pohon Studio/CLI lewat `next-sanity > sanity > ...`.
 */
export const OFF_REQUEST_PATH = new Set(["sanity", "@sanity/vision"]);

type Finding = { paths?: string[] };

export type Advisory = {
  module_name?: string;
  severity?: string;
  title?: string;
  url?: string;
  findings?: Finding[];
};

type AuditReport = {
  advisories?: Record<string, Advisory>;
};

// `exec`, bukan `execFile`: di Windows `pnpm` berkas .cmd yang butuh shell, dan execFile
// dengan shell memicu DEP0190. Perintahnya tetap, jadi tidak ada yang perlu di-escape.
const run = promisify(exec);

/** `pnpm audit` keluar bukan nol kalau ada advisory; yang menentukan stdout-nya JSON atau bukan. */
async function auditJson(): Promise<AuditReport | null> {
  try {
    const { stdout } = await run("pnpm audit --json", { maxBuffer: 32 * 1024 * 1024 });
    return JSON.parse(stdout) as AuditReport;
  } catch (error) {
    const stdout = (error as { stdout?: string }).stdout ?? "";
    try {
      return JSON.parse(stdout) as AuditReport;
    } catch {
      return null;
    }
  }
}

/**
 * Apakah advisory ini menyentuh paket yang melayani pengunjung. Yang dicek jalurnya, bukan
 * cuma nama paketnya: advisory `nanoid` lewat ".>next>postcss>nanoid" harus tertangkap karena
 * akarnya (segmen sesudah ".") paket runtime. Jalur yang lewat OFF_REQUEST_PATH dibuang.
 * `module_name` tetap dicocokkan sebagai cadangan kalau bentuk `findings` berubah.
 */
export function touchesRequestPath(advisory: Advisory): boolean {
  if (advisory.module_name !== undefined && RUNTIME_PACKAGES.has(advisory.module_name)) {
    return true;
  }

  return (advisory.findings ?? [])
    .flatMap((finding) => finding.paths ?? [])
    .some((path) => {
      const segments = path.split(">");
      const root = segments[1];
      return (
        root !== undefined &&
        RUNTIME_PACKAGES.has(root) &&
        !segments.some((segment) => OFF_REQUEST_PATH.has(segment))
      );
    });
}

// Dibungkus fungsi: tsx mengompilasi berkas ini ke CommonJS, yang tidak punya top-level await.
async function main(): Promise<number> {
  const report = await auditJson();

  if (report === null) {
    // Registry tidak terjangkau atau keluarannya berubah bentuk: jangan tahan PR karena itu.
    console.warn("PERINGATAN: keluaran `pnpm audit --json` tidak bisa diurai, gerbang dilewati.");
    return 0;
  }

  const advisories = Object.values(report.advisories ?? {});
  const blocking = advisories.filter(touchesRequestPath);

  if (blocking.length === 0) {
    console.log(
      `OK: ${advisories.length} advisory ditemukan, tidak ada yang menyentuh paket di jalur permintaan pengunjung.`
    );
    return 0;
  }

  console.error(`GAGAL: ${blocking.length} advisory menyentuh paket yang melayani pengunjung.\n`);
  for (const advisory of blocking) {
    console.error(
      `  [${advisory.severity ?? "?"}] ${advisory.module_name}: ${advisory.title ?? "-"}`
    );
    if (advisory.url) console.error(`    ${advisory.url}`);
  }
  console.error(
    "\nIni bukan advisory dari pohon Sanity Studio/CLI yang biasa dilewati. " +
      "Naikkan versinya, atau kalau memang tidak berlaku untuk repo ini, " +
      "catat alasannya dan keluarkan paketnya dari RUNTIME_PACKAGES di berkas ini."
  );
  return 1;
}

// Cuma saat dipanggil langsung, supaya scripts/audit-runtime-deps.test.ts bisa mengimpor
// touchesRequestPath tanpa menembak registry. `import.meta.main` tidak dipakai seperti di
// sdbi dan nawwaf_friends: di bawah tsx nilainya undefined, jadi gerbangnya tidak akan
// pernah jalan.
const dipanggilLangsung =
  process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (dipanggilLangsung) {
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error("Gerbang audit gagal dijalankan:", error);
      process.exit(1);
    }
  );
}
