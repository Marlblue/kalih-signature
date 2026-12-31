/** Bohlam di sepanjang kabel, [x, panjang gantungannya]. Tidak berjarak rata, seperti aslinya. */
const BOHLAM: [number, number][] = [
  [70, 16], [215, 22], [372, 18], [520, 24], [668, 17], [800, 20], [946, 23], [1090, 17], [1236, 22], [1384, 18], [1530, 20],
];

/** Tinggi kabel di titik x: dua lengkungan yang bertemu di tiang tengah. */
const kabel = (x: number) => {
  const t = (x % 800) / 800;
  return 14 + 150 * t * (1 - t);
};

/**
 * Untaian lampu yang meneruskan rangkaian di foto hero ke bagian di bawahnya, supaya
 * halamannya terbaca sebagai satu malam yang sama. Hiasan saja. Lebarnya dipotong dari tengah di
 * layar sempit, bukan diperkecil: bohlam sekecil titik tidak lagi terbaca sebagai lampu.
 */
export default function UntaianLampu() {
  const jalur = Array.from({ length: 81 }, (_, i) => `${i ? "L" : "M"}${i * 20} ${kabel(i * 20).toFixed(1)}`).join("");
  return (
    <svg
      viewBox="0 0 1600 150"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      className="pointer-events-none block h-[150px] w-full overflow-visible"
    >
      <defs>
        <radialGradient id="cahaya-untaian">
          <stop offset="0" stopColor="#ffd58c" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffb04e" stopOpacity="0.24" />
          <stop offset="1" stopColor="#ff9d2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={jalur} fill="none" stroke="#2c4a3e" strokeWidth="2.5" />
      {BOHLAM.map(([x, panjang]) => {
        const y = kabel(x) + panjang;
        return (
          <g key={x}>
            <path d={`M${x} ${kabel(x)}V${y}`} stroke="#2c4a3e" strokeWidth="2" />
            <circle cx={x} cy={y + 17} r="58" fill="url(#cahaya-untaian)" />
            <rect x={x - 4.5} y={y - 4} width="9" height="13" rx="2" fill="#1c332a" />
            <path d={`M${x - 4} ${y + 8}c-7 9-5 19 4 19s11-10 4-19z`} fill="#fff6e0" />
          </g>
        );
      })}
    </svg>
  );
}
