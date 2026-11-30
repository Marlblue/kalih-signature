"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/forms/attribution";

/**
 * Menyimpan UTM, gclid, dan fbclid dari URL pendaratan sebelum navigasi client
 * menghapusnya dari address bar. Alasan lengkapnya di lib/forms/attribution.ts.
 *
 * Dipasang di SiteShell, yang bertahan sepanjang navigasi client, jadi effect
 * ini berjalan sekali per pemuatan halaman penuh: persis di halaman
 * pendaratannya. Klik tautan yang terjadi sebelum hydration selesai adalah
 * pemuatan penuh biasa dan kehilangan parameternya, tapi jeda itu jauh lebih
 * pendek daripada waktu yang dibutuhkan pengunjung untuk memilih menu.
 */
export default function AttributionCapture() {
  useEffect(() => {
    captureAttribution();
  }, []);

  return null;
}
