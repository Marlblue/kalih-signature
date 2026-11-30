"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { trackLead } from "@/lib/analytics";
import { appendAttribution } from "./attribution";
import { SUBMISSION_ID_FIELD, newSubmissionId } from "./submission-id";
import { submitForm } from "./submit";
import { thankYouPath, type ThankYouForm } from "./thank-you";
import { buildWhatsAppUrl, openWhatsApp } from "./whatsapp";

/** Semua form yang memakai hook ini menumpang satu Apps Script. */
const SUBMIT_ENDPOINT = "/api/pesan";

export type WhatsAppFormStatus = "idle" | "loading" | "saved" | "unsaved";

/**
 * Alur submit untuk form yang ujungnya percakapan WhatsApp: kontak (/contact-us), inquiry
 * event (/event), dan kolaborasi di homepage.
 *
 * `openWhatsApp()` HARUS dipanggil sebelum `await` apa pun, karena browser cuma mengizinkan
 * window.open dalam rangkaian langsung sebuah klik. Urutan itu dipegang di sini supaya form
 * baru mewarisinya. `buildLines` dipanggil sinkron, sebelum jendela dibuka.
 *
 * `trackAs` terpisah dari `formType`: `formType` kunci tab di pesan-form.gs, `trackAs` nama
 * di GTM ("kolaborasi" di sana bertabrakan dengan form KOL).
 */
export function useWhatsAppForm(
  formType: string,
  trackAs: ThankYouForm,
  buildLines: (formData: FormData) => string[]
) {
  const router = useRouter();
  const [status, setStatus] = useState<WhatsAppFormStatus>("idle");
  const [waUrl, setWaUrl] = useState("");
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("formType", formType);
    // Atribusi cuma untuk Sheet; buildLines hanya memakai field yang ia sebut sendiri.
    appendAttribution(formData);
    // Penanda baru tiap submit cukup: setelah dikirim, formnya diganti tampilan WhatsApp.
    const submissionId = newSubmissionId();
    formData.set(SUBMISSION_ID_FIELD, submissionId);

    const url = buildWhatsAppUrl(buildLines(formData));

    // Sebelum await apa pun. Lihat alasannya di komentar fungsi ini.
    const blocked = !openWhatsApp(url);
    setWaUrl(url);
    setPopupBlocked(blocked);
    setStatus("loading");

    // Tetap disimpan walau chat-nya tidak jadi dikirim, supaya calon tamu tidak hilang.
    const result = await submitForm(SUBMIT_ENDPOINT, formData);
    setStatus(result.ok ? "saved" : "unsaved");
    // Konversi dihitung dari data tersimpan, bukan dari jendela WhatsApp yang terbuka.
    if (result.ok) trackLead(trackAs, submissionId);

    // Pindah ke halaman terima kasih cuma kalau tidak ada lagi yang harus dikerjakan di sini.
    // Saat gagal simpan atau popup diblokir, tombol "Buka WhatsApp" di halaman ini satu-satunya
    // jalan, dan URL-nya (berisi nama dan nomor) tidak boleh masuk alamat halaman yang dibaca GTM.
    if (result.ok && !blocked) router.push(thankYouPath(trackAs));
  };

  return { status, waUrl, popupBlocked, handleSubmit };
}
