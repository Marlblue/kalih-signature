"use client";

import { useRef, useState, type FormEvent } from "react";
import { trackLead, type LeadForm } from "@/lib/analytics";
import { appendAttribution } from "./attribution";
import { SUBMISSION_ID_FIELD, newSubmissionId } from "./submission-id";
import { FALLBACK_SUBMIT_ERROR, submitForm } from "./submit";

export type ApiFormStatus = "idle" | "loading" | "submitted" | "error";

type Options = {
  /**
   * Nama form di event konversi GTM (lib/analytics.ts). Wajib: form yang lupa mengisinya
   * tetap tersimpan, tapi diam-diam tidak pernah terhitung sebagai konversi.
   */
  trackAs: LeadForm;
  /** Merapikan FormData sebelum berangkat (mis. menukar "Lainnya" dengan isian bebasnya). */
  prepare?: (formData: FormData) => void;
  /** Dijalankan hanya setelah server mengonfirmasi datanya benar-benar tersimpan. */
  onSuccess?: () => void;
  /** Kalimat yang dipakai kalau server tidak sempat menjelaskan apa yang salah. */
  fallbackError?: string;
};

/**
 * Alur submit untuk form yang hasilnya diukur dari jawaban server (KOL, komunitas, Legal
 * Clinic, newsletter). Yang dijaga urutannya: "loading" sebelum permintaan berangkat, pesan
 * server menang atas kalimat cadangan, dan layar berhasil cuma muncul kalau `submitForm`
 * benar-benar ok. Berbeda dengan useWhatsAppForm, tidak ada jendela yang harus dibuka
 * sebelum `await`.
 */
export function useApiForm(
  endpoint: string,
  { trackAs, prepare, onSuccess, fallbackError = FALLBACK_SUBMIT_ERROR }: Options
) {
  const [status, setStatus] = useState<ApiFormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState(fallbackError);

  /**
   * Penanda yang sama dipakai ulang sampai ada percobaan yang berhasil. Kalau "gagal" tadi
   * cuma batas tunggu yang terlewat padahal datanya sudah masuk Sheet, Apps Script mengenali
   * kiriman ulangnya dan tidak menulisnya dua kali (lib/forms/submission-id.ts).
   */
  const submissionId = useRef<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");

    const formData = new FormData(event.currentTarget);
    prepare?.(formData);
    appendAttribution(formData);
    submissionId.current ??= newSubmissionId();
    formData.set(SUBMISSION_ID_FIELD, submissionId.current);

    const result = await submitForm(endpoint, formData, fallbackError);
    if (!result.ok) {
      setErrorMessage(result.error);
      setStatus("error");
      return;
    }

    // Diambil sebelum dikosongkan: nilai yang sama jadi event_id konversi (trackLead).
    const eventId = submissionId.current;
    submissionId.current = null;
    setStatus("submitted");
    trackLead(trackAs, eventId);
    onSuccess?.();
  };

  /**
   * Tetap nonaktif setelah berhasil, bukan cuma selama menunggu: formnya masih terlihat
   * sebentar sebelum pindah ke halaman terima kasih, dan tombolnya tidak boleh bisa ditekan lagi.
   */
  const isBusy = status === "loading" || status === "submitted";

  return { status, errorMessage, isBusy, handleSubmit };
}
