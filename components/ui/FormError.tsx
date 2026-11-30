import { WHATSAPP_RESERVATION_URL } from "@/lib/constants";

/**
 * Pesan galat submit, bersama jalan keluarnya.
 *
 * Yang penting di blok ini bukan kalimatnya melainkan tautan WhatsApp-nya: form
 * yang gagal tanpa jalan keluar berarti calon tamu yang sudah mengetik seluruh
 * isian pergi begitu saja. Sebelumnya blok ini disalin di empat form, jadi form
 * kelima mewarisi jalan keluarnya hanya kalau penulisnya ingat ikut menyalin
 * bagian itu.
 *
 * `role="alert"` supaya pembaca layar membacakannya begitu muncul, bukan cuma
 * kalau pembacanya kebetulan sedang berada di bagian bawah formulir.
 */
export default function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-sm text-red-600">
      {message} Atau hubungi kami langsung via{" "}
      <a
        href={WHATSAPP_RESERVATION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="underline font-bold"
      >
        WhatsApp
      </a>
      .
    </p>
  );
}
