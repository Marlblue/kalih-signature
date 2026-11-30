type Props = {
  /** Apakah isian form berhasil tersimpan lewat /api/pesan. */
  saved: boolean;
  waUrl: string;
  /** True kalau window.open diblokir browser, jadi tautannya harus ditekan sendiri. */
  popupBlocked: boolean;
  /** Kalimat pembuka saat data tersimpan, mis. "Permintaan event Anda sudah kami terima." */
  savedMessage: string;
};

/**
 * Tampilan setelah form yang berujung ke WhatsApp dikirim.
 *
 * Sengaja tidak pernah menyatakan "pesan terkirim" begitu saja: yang benar-benar
 * pasti hanyalah datanya tersimpan di Sheet. Kalau penyimpanan gagal, atau
 * jendela WhatsApp diblokir browser, pengunjung diberi tautan untuk melanjutkan
 * sendiri — dulu di titik ini pengunjung dibiarkan mengira pesannya sudah
 * sampai padahal tidak ada yang menerimanya.
 */
export default function WhatsAppFollowUp({ saved, waUrl, popupBlocked, savedMessage }: Props) {
  return (
    <div className="text-center py-10">
      <span
        className={`material-symbols-outlined text-5xl mb-4 fill-1 ${
          saved ? "text-primary" : "text-secondary"
        }`}
      >
        {saved ? "check_circle" : "chat"}
      </span>
      <p className="font-bold text-primary text-lg mb-2">
        {saved ? "Terima kasih!" : "Lanjutkan di WhatsApp"}
      </p>
      <p className="text-secondary text-sm max-w-sm mx-auto">
        {saved
          ? `${savedMessage} Tim Kalih Signature akan segera menghubungi Anda.`
          : "Kami belum berhasil menyimpan isian Anda otomatis. Silakan kirim pesannya lewat WhatsApp supaya sampai ke tim kami."}
      </p>
      {(popupBlocked || !saved) && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mt-6 bg-primary text-white font-bold px-8 py-3 rounded-full hover:shadow-lg transition-all active:scale-95"
        >
          <span className="material-symbols-outlined text-[20px]">chat</span>
          Buka WhatsApp
        </a>
      )}
    </div>
  );
}
