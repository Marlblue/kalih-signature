import Image from "next/image";
import Link from "next/link";
import { MENU_RAMADHAN, PILIHAN_BERBUKA } from "@/lib/ramadhan";

/**
 * Lebar tiap kelompok di layar lebar, dan lebar tiap foto di dalamnya. Ukurannya sengaja
 * berbeda jauh: ini meja yang penuh, bukan deretan kartu yang sama besar.
 */
const SUSUNAN = [
  { kelas: "md:col-span-4", foto: ["w-[58%] sm:w-[36%] md:w-[74%]"] },
  { kelas: "md:col-span-8", foto: ["w-[82%] sm:w-[52%]", "w-full sm:-ml-[4%] sm:w-[52%]"] },
  { kelas: "md:col-span-7", foto: ["w-full"] },
  { kelas: "md:col-span-5", foto: ["w-[80%] sm:w-[52%] md:w-[66%]", "w-[74%] self-end sm:w-[46%] sm:self-auto md:-mt-6 md:ml-auto md:w-[60%]"] },
];

export default function MenuBerbuka() {
  return (
    <section id="menu" className="relative scroll-mt-16 overflow-hidden pb-20 pt-10 sm:pb-28">
      <div className="mx-auto max-w-container-max px-gutter">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 className="max-w-3xl font-display text-5xl font-bold leading-none tracking-tight text-krem text-balance sm:text-6xl lg:text-7xl">
            {MENU_RAMADHAN.length > 0 ? "Menu Ramadhan" : "Yang enak buat berbuka"}
          </h2>
          <Link
            href="/menu"
            className="rounded-full border border-krem/40 px-7 py-3.5 font-bold text-krem transition-colors hover:border-white hover:bg-white/10"
          >
            Lihat Semua Menu
          </Link>
        </div>
        {MENU_RAMADHAN.length > 0 ? (
          <ul className="mt-14 grid gap-x-16 md:grid-cols-2">
            {MENU_RAMADHAN.map((menu) => (
              <li key={menu.nama} className="border-t border-krem/20 py-5">
                <span className="font-display text-2xl font-bold text-krem">{menu.nama}</span>
                {menu.keterangan && <span className="block text-krem/80">{menu.keterangan}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-14 grid gap-x-12 gap-y-20 sm:mt-20 md:grid-cols-12 md:gap-x-8 md:gap-y-24 lg:gap-x-12">
            {PILIHAN_BERBUKA.map(({ judul, menu, foto }, i) => {
              const lainnya = menu.filter((nama) => !foto.some((f) => f.nama.includes(nama)));
              return (
                <div key={judul} data-reveal className={`relative flex flex-col justify-end ${SUSUNAN[i].kelas}`}>
                  {/* Cahaya lampu yang jatuh di meja. */}
                  <div className="absolute -inset-x-10 -top-10 bottom-16 bg-radial from-lampu/22 to-transparent to-70%" />
                  <div className="relative flex flex-col sm:flex-row sm:items-end md:flex-wrap">
                    {foto.map((f, j) => (
                      <figure key={f.src} className={SUSUNAN[i].foto[j]}>
                        <Image
                          src={f.src}
                          alt=""
                          width={f.lebar}
                          height={f.tinggi}
                          // Berlatar transparan: lihat jebakan `unoptimized` di CLAUDE.md.
                          unoptimized
                          className="h-auto w-full drop-shadow-[0_26px_22px_rgb(0_0_0/0.55)]"
                        />
                        <figcaption className="relative mt-4 flex justify-around gap-4 text-center font-display text-xl font-bold leading-tight text-krem sm:text-2xl">
                          {f.nama.map((nama) => (
                            <span key={nama}>{nama}</span>
                          ))}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="relative mt-7 border-t border-krem/20 pt-4">
                    <h3 className="font-display text-xl font-bold text-white">{judul}</h3>
                    {lainnya.length > 0 && <p className="mt-1 text-krem/85">Ada juga {lainnya.join(", ")}.</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
