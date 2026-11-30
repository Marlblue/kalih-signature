import ThankYouScreen from "@/components/ui/ThankYouScreen";

export default function LegalClinicSuccess() {
  return (
    <ThankYouScreen>
      <p className="text-secondary text-base sm:text-lg leading-relaxed mb-6">
        Pendaftaran Legal Clinic Anda telah berhasil kami terima. Tim kami akan menghubungi Anda
        melalui WhatsApp dalam waktu 24 jam untuk proses verifikasi, penjadwalan, dan konfirmasi
        akhir.
      </p>
      <p className="text-primary font-medium text-base sm:text-lg leading-relaxed">
        Mohon pastikan nomor WhatsApp yang Anda masukkan aktif. Terima kasih. Sampai bertemu di
        Kalih Signature.
      </p>
    </ThankYouScreen>
  );
}
