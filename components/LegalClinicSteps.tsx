// Isi ketiga langkah di bawah tidak ada yang baru: semuanya sudah dijanjikan di
// tempat lain, dan disatukan di sini supaya pendaftar tahu apa yang terjadi
// setelah menekan kirim. Langkah 1 dari posternya ("Kuota Terbatas", "1x Setiap
// Bulan"), langkah 2 dari LegalClinicSuccess yang menjanjikan dihubungi dalam
// 24 jam, langkah 3 dari daftar "Sebelum Mendaftar" di LegalClinicForm. Kalau
// salah satunya diubah di sana, ubah juga di sini.
//
// Section ini sebelumnya berjudul "Apa itu Legal Clinic di Kalih Signature?"
// dan ketiga paragrafnya mengulang Hero kata per kata. Setelah posternya
// dipasang, halaman ini sudah menyampaikan hal yang sama tiga kali.
const STEPS = [
  {
    title: "Daftar lewat formulir",
    detail:
      "Isi formulir di bawah. Kuota dibuka satu kali setiap bulan dan jumlahnya terbatas.",
  },
  {
    title: "Konfirmasi jadwal via WhatsApp",
    detail:
      "Tim Kalih Signature menghubungi Anda dalam 24 jam untuk verifikasi data dan penetapan jadwal.",
  },
  {
    title: "Datang ke Kalih Signature",
    detail:
      "Sesi berlangsung maksimal 30 menit, privat, gratis, dan tidak bisa diwakilkan.",
  },
];

export default function LegalClinicSteps() {
  return (
    <section data-reveal className="px-gutter max-w-4xl mx-auto py-12 sm:py-16">
      <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-10 sm:mb-12 text-center">
        Bagaimana Prosesnya
      </h2>
      {/* Angka, bukan ikon: tiga langkah berurutan justru lebih terbaca dengan
          nomor, dan tidak perlu menambah nama baru ke ICON_NAMES. */}
      <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            // Di mobile nomornya di kiri teks supaya tiap langkah cuma setinggi
            // teksnya; di desktop naik ke atas dan semuanya rata tengah.
            className="flex items-start gap-4 md:flex-col md:items-center md:text-center md:gap-4"
          >
            <span className="shrink-0 w-10 h-10 rounded-full bg-primary/10 text-primary font-display font-bold flex items-center justify-center">
              {index + 1}
            </span>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-primary mb-1.5">
                {step.title}
              </h3>
              <p className="text-secondary text-sm sm:text-base leading-relaxed">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
