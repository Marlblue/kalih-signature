"use client";

import { useId } from "react";
import { HONEYPOT_FIELD } from "@/lib/forms/validate";

/**
 * Input jebakan untuk penyaring bot. Disembunyikan lewat posisi di luar layar
 * (bukan `display: none`, yang lebih sering dikenali dan dilewati bot) serta
 * dijauhkan dari pengguna keyboard dan screen reader, jadi hanya skrip yang
 * mengisi semua field di DOM yang akan terjaring — lihat lib/forms/validate.ts.
 *
 * `name` wajib tetap HONEYPOT_FIELD karena itu yang dibaca server, tapi `id`
 * dibuat unik per pemakaian lewat useId(). Sebelumnya keduanya memakai nilai
 * yang sama, jadi dua form dalam satu halaman menghasilkan dua elemen ber-id
 * kembar dan <label htmlFor> yang menunjuk ke salah satunya saja. Belum pernah
 * terjadi karena tiap halaman cuma punya satu form, tapi itu kondisi yang
 * kebetulan, bukan yang dijaga.
 */
export default function HoneypotField() {
  const id = useId();

  return (
    <div aria-hidden className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
      <label htmlFor={id}>Jangan isi kolom ini</label>
      <input id={id} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
