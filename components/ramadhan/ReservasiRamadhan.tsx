"use client";

import { useState } from "react";
import HoneypotField from "@/components/ui/HoneypotField";
import NameField from "@/components/ui/NameField";
import PhoneField from "@/components/ui/PhoneField";
import WhatsAppFollowUp from "@/components/ui/WhatsAppFollowUp";
import { NIGHT_INPUT, NIGHT_LABEL } from "@/components/ui/formStyles";
import { useWhatsAppForm } from "@/lib/forms/useWhatsAppForm";
import { PAKET_RAMADHAN, TEMPAT_BELUM_TAHU, TEMPAT_RAMADHAN } from "@/lib/ramadhan";
import KartuTempat from "./KartuTempat";

const LEGEND = "font-display text-2xl font-bold tracking-tight text-krem sm:text-3xl";

const PIL =
  "border border-krem/45 text-krem outline-offset-3 outline-white transition-colors hover:border-krem/80 peer-checked:border-white peer-checked:bg-white peer-checked:text-primary peer-focus-visible:outline-2";

/**
 * `form` yang menunjuk id yang tidak ada melepaskan radionya dari form ini. Tanpa `name` tombol
 * panah tidak berpindah antar pilihan, sedangkan dengan `name` saja pilihannya ikut terkirim
 * sebagai field baru, padahal isinya sudah ada di `details`.
 */
const LEPAS_DARI_FORM = "rmd-tidak-dikirim";

type Props = { tanggalMin: string; tanggalMax: string };

/**
 * Reservasi buka bersama. Dikirim sebagai jenis form "event" dengan eventType tetap, jadi masuk
 * tab Event yang sudah ada tanpa menyentuh pesan-form.gs; pilihan paket, tempat, dan jumlah orang
 * dirangkai ke field `details`.
 *
 * Tempatnya dipilih lewat fotonya, bukan lewat dropdown: "tempat apa saja yang ada" dan "saya mau
 * di mana" adalah pertanyaan yang sama.
 */
export default function ReservasiRamadhan({ tanggalMin, tanggalMax }: Props) {
  const [paket, setPaket] = useState(PAKET_RAMADHAN[0].nama);
  const [tempat, setTempat] = useState(TEMPAT_RAMADHAN[0].nama);
  const [orang, setOrang] = useState("");
  const [catatan, setCatatan] = useState("");

  const rincian = [
    `Paket: ${paket}`,
    `Tempat: ${tempat}`,
    `Jumlah orang: ${orang}`,
    ...(catatan.trim() ? [`Catatan: ${catatan.trim()}`] : []),
  ];

  const { status, waUrl, popupBlocked, handleSubmit } = useWhatsAppForm("event", "event", (formData) => [
    "Halo Kalih Signature, saya mau reservasi buka bersama Ramadhan.",
    "",
    `*Nama:* ${formData.get("name")}`,
    `*No. WhatsApp:* ${formData.get("phone")}`,
    `*Tanggal:* ${formData.get("date")}`,
    ...rincian.map((baris) => baris.replace(/^([^:]+:)/, "*$1*")),
  ]);

  if (status === "loading") {
    return <p className="py-16 text-center text-krem/85">Menyimpan reservasi Anda…</p>;
  }
  if (status !== "idle") {
    return (
      <div className="rounded-3xl bg-krem px-6 py-8">
        <WhatsAppFollowUp
          saved={status === "saved"}
          waUrl={waUrl}
          popupBlocked={popupBlocked}
          savedMessage="Permintaan reservasi Anda sudah kami terima."
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <HoneypotField />
      <input type="hidden" name="eventType" value="Buka Bersama Ramadhan" />
      <input type="hidden" name="details" value={rincian.join("\n")} />

      <fieldset id="tempat" className="min-w-0 scroll-mt-24">
        <legend className={LEGEND}>Mau berbuka di mana?</legend>
        <div className="mt-6 flex flex-col gap-3 md:h-[30rem] md:flex-row lg:h-[34rem]">
          {TEMPAT_RAMADHAN.map((pilihan) => {
            const dipilih = tempat === pilihan.nama;
            return (
              <label
                key={pilihan.nama}
                className={`group relative block min-w-0 cursor-pointer overflow-hidden rounded-3xl transition-[flex-grow,height] duration-500 ease-(--ease-settle) motion-reduce:transition-none md:h-auto md:basis-0 ${dipilih ? "h-80 md:grow-[2.8]" : "h-24 md:grow"}`}
              >
                {/* Selebar kartunya, bukan sr-only: yang tersembunyi di luar layar membuat halaman
                    melompat saat difokus. */}
                <input
                  type="radio"
                  name="rmd-tempat"
                  form={LEPAS_DARI_FORM}
                  checked={dipilih}
                  onChange={() => setTempat(pilihan.nama)}
                  className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                <KartuTempat tempat={pilihan} nyala={dipilih} />
                <span className="pointer-events-none absolute inset-0 rounded-3xl border border-krem/20 peer-checked:border-4 peer-checked:border-white peer-focus-visible:border-4 peer-focus-visible:shadow-[inset_0_0_0_3px_var(--color-malam),inset_0_0_0_6px_#fff]" />
              </label>
            );
          })}
        </div>
        <label className="relative mt-4 inline-block cursor-pointer">
          <input
            type="radio"
            name="rmd-tempat"
            form={LEPAS_DARI_FORM}
            checked={tempat === TEMPAT_BELUM_TAHU}
            onChange={() => setTempat(TEMPAT_BELUM_TAHU)}
            className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />
          <span className={`block rounded-full px-6 py-3 font-bold ${PIL}`}>{TEMPAT_BELUM_TAHU}</span>
        </label>
      </fieldset>

      <div className="mt-12 rounded-3xl bg-malam-naik sm:mt-16 lg:grid lg:grid-cols-[5fr_7fr]">
        <fieldset className="min-w-0 p-6 sm:p-10 lg:border-r lg:border-krem/15">
          <legend className={`float-left mb-6 w-full ${LEGEND}`}>Datang dengan siapa?</legend>
          <div className="clear-both space-y-3">
            {PAKET_RAMADHAN.map((pilihan) => (
              <label key={pilihan.nama} className="relative block cursor-pointer">
                <input
                  type="radio"
                  name="rmd-paket"
                  form={LEPAS_DARI_FORM}
                  checked={paket === pilihan.nama}
                  onChange={() => setPaket(pilihan.nama)}
                  className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                <span className={`block rounded-2xl px-5 py-4 ${PIL}`}>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="font-display text-xl font-bold tracking-tight">{pilihan.nama}</span>
                    {pilihan.harga && <span className="font-bold tabular-nums">{pilihan.harga}</span>}
                  </span>
                  <span className="mt-0.5 block text-[0.95rem]">{pilihan.untuk}</span>
                  {pilihan.isi.map((baris) => (
                    <span key={baris} className="mt-1 block text-[0.95rem]">
                      {baris}
                    </span>
                  ))}
                </span>
              </label>
            ))}
          </div>
          {PAKET_RAMADHAN.some(({ harga }) => harga === null) && (
            <p className="mt-5 text-krem/80">Harganya dikabari admin lewat WhatsApp.</p>
          )}
        </fieldset>

        <div className="border-t border-krem/15 p-6 sm:p-10 lg:border-t-0">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="rmd-tanggal" className={NIGHT_LABEL}>
                Tanggal
              </label>
              <input
                required
                id="rmd-tanggal"
                name="date"
                type="date"
                min={tanggalMin}
                max={tanggalMax}
                className={NIGHT_INPUT}
              />
            </div>
            <div>
              <label htmlFor="rmd-orang" className={NIGHT_LABEL}>
                Jumlah Orang
              </label>
              <input
                required
                id="rmd-orang"
                type="number"
                inputMode="numeric"
                min={1}
                max={500}
                value={orang}
                onChange={(event) => setOrang(event.target.value)}
                placeholder="10"
                className={NIGHT_INPUT}
              />
            </div>
            <NameField id="rmd-nama" name="name" label="Nama Pemesan" placeholder="Nama lengkap" malam />
            <PhoneField id="rmd-telepon" label="Nomor WhatsApp" malam />
            <div className="sm:col-span-2">
              <label htmlFor="rmd-catatan" className={NIGHT_LABEL}>
                Catatan (opsional)
              </label>
              <textarea
                id="rmd-catatan"
                rows={3}
                maxLength={500}
                value={catatan}
                onChange={(event) => setCatatan(event.target.value)}
                placeholder="Kursi bayi, pantangan makanan, jam datang"
                className={NIGHT_INPUT}
              />
            </div>
          </div>
          <button
            type="submit"
            className="mt-8 w-full rounded-full bg-white px-4 py-4 font-bold sm:text-lg text-primary outline-offset-4 outline-white transition-[background-color,scale] hover:bg-white/90 focus-visible:outline-2 active:scale-[0.98]"
          >
            Kirim Reservasi via WhatsApp
          </button>
          <p className="mt-4 text-center text-krem/80">Tempat terkunci setelah admin mengonfirmasi.</p>
        </div>
      </div>
    </form>
  );
}
