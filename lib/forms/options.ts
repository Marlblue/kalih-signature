/**
 * Nilai opsi yang membuka isian bebas di bawah sebuah pilihan.
 *
 * Ejaannya adalah kontrak, bukan sekadar teks: SelectField membandingkan
 * pilihan pengunjung dengan nilai ini untuk memutuskan apakah isian lanjutan
 * perlu muncul. Sebelumnya tiap form menuliskannya sendiri, dan form KOL sempat
 * memakai "Other" sementara tujuh form lain memakai "Lainnya": satu-satunya
 * yang menjaga keduanya tetap sama adalah orang yang menyalinnya dengan benar,
 * dan ketidaksamaan itu sudah terlanjur tampil ke pengunjung.
 *
 * Tinggal di lib/, bukan di components/ui/SelectField.tsx tempatnya semula.
 * Berkas itu "use client", sementara nilai ini sekarang ikut dibaca
 * lib/forms/vendor-options.ts saat menghitung batas panjang isian, dan hitungan
 * itu dipakai route handler di sisi server.
 */
export const OTHER_OPTION = "Lainnya";
