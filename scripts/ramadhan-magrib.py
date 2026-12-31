# Mengolah foto rooftop sore (public/images-gallery/a.2.2.webp) jadi foto yang sama di waktu
# magrib, untuk hero /ramadhan. Cuma pencahayaannya yang diubah: tidak ada benda yang ditambah,
# dihapus, atau digambar.
#
# Dulu ini dikerjakan CSS dengan dua lapis mix-blend-multiply di atas foto sore. Hasilnya
# filter datar: tembok putih ikut jadi merah bata, karena satu gradasi tidak tahu mana langit
# dan mana benda. Di sini langitnya dipisahkan dulu, lalu bendanya diberi cahaya biru redup.
#
# Hasilnya tiga berkas. Dua yang pertama terpisah supaya lampunya bisa menyala SETELAH hari gelap:
# - rooftop-magrib-*.webp: magrib dengan lampu mati.
# - rooftop-cahaya-*.webp: hanya cahaya hangat yang jatuh ke lantai, tembok, dan daun, di atas
#   hitam. Dipasang dengan mix-blend-screen. Setengah resolusi cukup karena isinya halus.
# - rooftop-nyala-*.webp: keadaan akhirnya dalam satu gambar, untuk kartu pilihan tempat.
#
# Perlu Python dengan numpy, scipy, dan Pillow. Jalankan dari akar repo, lalu
# `node scripts/generate-image-variants.mjs`. Kalau hasilnya berubah, naikkan VERSI: berkas di
# public/ disajikan immutable setahun.
#   python scripts/ramadhan-magrib.py [folder keluaran]
import re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

VERSI = "v1"
SUMBER = "public/images-gallery/a.2.2.webp"
KELUAR = Path(sys.argv[1] if len(sys.argv) > 1 else "public/ramadhan")

# Satu daftar bohlam untuk skrip ini dan SVG di komponennya, jadi tidak bisa berselisih.
KOMPONEN = Path("components/ramadhan/RooftopSenja.tsx").read_text(encoding="utf8")
BOHLAM = [tuple(map(int, b)) for b in re.findall(r"\[(\d+), (\d+), (\d+)\]", KOMPONEN)]
assert len(BOHLAM) > 20, "daftar BOHLAM di RooftopSenja.tsx tidak terbaca"

ke_linear = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
ke_srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - 0.055)
terang = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])


def halus(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def poligon(*titik):
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon(titik, fill=255)
    return np.asarray(m) > 0


foto = np.asarray(Image.open(SUMBER).convert("RGB")).astype(float) / 255
H, W, _ = foto.shape
lin = ke_linear(foto)
yy, xx = np.mgrid[0:H, 0:W].astype(float)

# --- Masker langit ---------------------------------------------------------------------------
# Batas bawahnya digambar tangan, karena atap lift dan tembok putih seterang langit di belakangnya.
# Di atas batas itu, yang membedakan langit dari kabel, daun, dan tiang adalah seberapa dekat
# warnanya ke langit di sekitarnya.
batas = poligon((0, 0), (W, 0), (W, 578), (1410, 584), (1018, 584), (1020, 517), (1027, 516), (1031, 507),
                (1017, 500), (1016, 492), (936, 472), (856, 477), (856, 495), (848, 498), (852, 512), (852, 537),
                (813, 535), (813, 560), (800, 575), (796, 553), (700, 503), (622, 497), (612, 508), (520, 497),
                (465, 490), (290, 545), (200, 540), (0, 541))
pasti = batas & (terang(lin) > 0.55) & (foto[..., 2] > 0.74) | batas & (yy < 200) & (foto[..., 2] > foto[..., 0] + 0.03)
pasti = nd.binary_erosion(pasti, iterations=3)
bobot = nd.gaussian_filter(pasti.astype(float), 22) + 1e-5
langit_asli = np.stack([nd.gaussian_filter(foto[..., c] * pasti, 22) / bobot for c in range(3)], -1)
rasio = (foto / np.clip(langit_asli, 0.3, 1)).min(-1)
langit = halus(0.78, 0.975, rasio) * nd.gaussian_filter(batas.astype(float), 0.7)
# Piksel tepi daun, kabel, dan ranting masih tercampur langit sore yang terang, dan di atas
# langit gelap itu jadi garis putih di sekelilingnya. Warnanya diambil dari tetangga tergelap.
daun = poligon((790, 0), (1080, 0), (1080, 218), (984, 218), (984, 130), (960, 130), (960, 218), (790, 200))
tepi = nd.gaussian_filter(nd.maximum_filter(((langit > 0.05) & batas) | daun, 5).astype(float), 0.8)[..., None]
lin = lin * (1 - tepi) + nd.minimum_filter(lin, (5, 5, 1)) * tepi

# --- Langit magrib ---------------------------------------------------------------------------
# Biru tua di atas, biru pucat, lalu jingga tipis di cakrawala. Di foto aslinya matahari ada di
# kiri, jadi jingganya juga lebih kuat di kiri.
CAKRAWALA = 572.0
t = np.clip(yy / CAKRAWALA, 0, 1)
titik = [0, 0.35, 0.62, 0.8, 0.91, 1]
kiri = np.array([(27, 40, 72), (47, 68, 106), (84, 106, 138), (134, 138, 150), (196, 156, 130), (232, 158, 96)]) / 255
kanan = np.array([(20, 31, 60), (35, 54, 91), (60, 84, 120), (94, 111, 138), (138, 130, 134), (184, 142, 116)]) / 255
grad = lambda w: np.stack([np.interp(t, titik, w[:, c]) for c in range(3)], -1)
sisi = halus(0, W, xx)[..., None]
magrib = grad(kiri) * (1 - sisi) + grad(kanan) * sisi
# Awan aslinya dipertahankan, cuma jauh lebih samar.
awan = terang(langit_asli) - nd.gaussian_filter(terang(langit_asli), 110)
magrib = ke_linear(np.clip(magrib * (1 + np.clip(awan, -0.12, 0.12) * 1.3)[..., None], 0, 1))

# --- Benda di bawah cahaya langit ------------------------------------------------------------
# Matahari sore yang kekuningan dinetralkan dulu, baru diberi cahaya biru. Tanpa langkah ini
# tembok putihnya jadi abu kecokelatan, bukan putih dalam cahaya redup.
netral = lin / np.array([1.0, 0.9, 0.74])
L = terang(netral)[..., None]
netral = L + (netral - L) * 0.86
# Daunnya kuning karena ditembus matahari dari belakang; tanpa matahari ia hijau biasa.
netral = np.where(daun[..., None], netral * np.array([0.5, 0.62, 0.8]), netral)
# Setelah matahari turun tidak ada lagi bayangan keras: beda terang yang lebar diratakan.
lebar = nd.gaussian_filter(L[..., 0], 26)[..., None]
netral = netral * (np.clip(lebar, 0.03, 1) / 0.3) ** -0.22
benda = netral * np.array([0.105, 0.137, 0.2])

gelap = benda * (1 - langit[..., None]) + magrib * langit[..., None]

# --- Cahaya lampu ----------------------------------------------------------------------------
# Ruangnya direkonstruksi kasar supaya cahayanya jatuh di tempat yang benar: lantai adalah
# bidang datar, tembok dan pagar berdiri di atas garis kakinya, dan jarak tiap bohlam dihitung
# dari besarnya di foto. Satuan meter; F dan TINGGI_KAMERA ditaksir dari ukuran meja.
F, TINGGI_KAMERA, PX_PER_M = 1100.0, 1.6, 27.0


def dunia(x, y, z):
    return np.stack([(x - W / 2) * z / F, TINGGI_KAMERA - (y - CAKRAWALA) * z / F, z * np.ones_like(x)], -1)


z_lantai = TINGGI_KAMERA * F / np.clip(yy - CAKRAWALA, 30, None)
posisi = dunia(xx, yy, z_lantai)
normal = np.zeros_like(posisi)
normal[..., 1] = 1
serba_arah = np.zeros((H, W), bool)


def tegak(topeng, x1, y1, x2, y2):
    """Bidang tegak yang kakinya garis (x1,y1)-(x2,y2) di lantai."""
    a, b = (dunia(np.array(float(x)), np.array(float(y)), TINGGI_KAMERA * F / (y - CAKRAWALA)) for x, y in ((x1, y1), (x2, y2)))
    n = np.array([b[2] - a[2], 0, a[0] - b[0]])
    n /= np.linalg.norm(n)
    if n @ a > 0:
        n = -n
    arah = np.stack([(xx - W / 2) / F, -(yy - CAKRAWALA) / F, np.ones_like(xx)], -1)
    z = (n @ a) / np.minimum(arah @ n, -1e-3)
    p = dunia(xx, yy, z)
    posisi[topeng], normal[topeng] = p[topeng], n


tegak(poligon((0, 600), (812, 592), (812, 668), (520, 730), (0, 838)), 0, 838, 835, 665)
tegak(poligon((812, 470), (1028, 470), (1028, 672), (812, 672)), 835, 676, 1028, 672)
tegak(poligon((1020, 540), (1365, 520), (1365, 678), (1020, 672)), 1020, 676, 1365, 680)
tegak(poligon((1365, 586), (W, 588), (W, 893), (1365, 690)), 1365, 690, W - 1, 893)
# Pot, batang, dan daunnya sejauh kaki pot; membulat, jadi menerima cahaya dari segala arah.
pohon = poligon((872, 700), (1036, 700), (1036, 800), (955, 818), (872, 800)) | poligon((790, 0), (1080, 0), (1080, 215), (980, 215), (980, 700), (940, 700), (950, 215), (790, 195))
tegak(pohon, 872, 790, 1036, 790)
serba_arah |= pohon

cahaya = np.zeros((H, W))
for x, y, r in BOHLAM:
    lampu = dunia(np.array(float(x)), np.array(float(y)), F / (r * PX_PER_M))
    beda = lampu - posisi
    d2 = (beda**2).sum(-1)
    cos = np.clip((beda * normal).sum(-1) / np.sqrt(d2), 0, 1)
    cahaya += np.where(serba_arah, 0.3, cos**1.5) / (d2 + 0.25)
# Rumah tetangga di balik pagar terlalu jauh untuk ikut kena.
tetangga = poligon((0, 380), (812, 380), (812, 590), (0, 600)) | poligon((1028, 380), (1255, 380), (1255, 584), (1028, 584))
cahaya = nd.gaussian_filter(cahaya * ~tetangga, 5)
# Dipangkatkan supaya terangnya mengumpul di dekat bohlam dan sudut yang jauh tetap biru.
cahaya = cahaya**1.45
hangat = netral * (cahaya * (1 - langit))[..., None] * np.array([1.0, 0.56, 0.25]) * 0.58

# --- Simpan ----------------------------------------------------------------------------------
dasar = np.clip(ke_srgb(gelap), 0, 1)
# Bahu lembut supaya lantai tepat di bawah bohlam tidak putih rata.
terang_penuh = gelap + hangat
terang_penuh = np.where(terang_penuh > 0.5, 0.5 + 0.5 * np.tanh((terang_penuh - 0.5) / 0.5), terang_penuh)
nyala = np.clip(ke_srgb(terang_penuh), 0, 1)
# Kebalikan rumus screen, supaya hasil tumpukannya di browser persis `nyala`.
lapis = np.clip((nyala - dasar) / np.clip(1 - dasar, 0.02, 1), 0, 1)
# Derau tipis mencegah gradasi langit jadi pita-pita setelah dikompres.
derau = np.random.default_rng(7).normal(0, 0.9 / 255, (H, W, 1)) * langit[..., None]

KELUAR.mkdir(parents=True, exist_ok=True)
gambar = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype("uint8"))
gambar(dasar + derau).save(KELUAR / f"rooftop-magrib-{VERSI}.webp", quality=82, method=6)
gambar(lapis).resize((W // 2, H // 2), Image.LANCZOS).save(KELUAR / f"rooftop-cahaya-{VERSI}.webp", quality=78, method=6)
utuh = nyala.copy()
for x, y, r in BOHLAM:
    d = np.hypot(xx - x, yy - y) / r
    for lebar_cahaya, warna, kuat in ((0.8, (1, 0.96, 0.84), 1.0), (2.2, (1, 0.72, 0.36), 0.55)):
        utuh = 1 - (1 - utuh) * (1 - np.exp(-((d / lebar_cahaya) ** 2))[..., None] * np.array(warna) * kuat)
gambar(utuh).resize((1200, round(H * 1200 / W)), Image.LANCZOS).save(KELUAR / f"rooftop-nyala-{VERSI}.webp", quality=80, method=6)
if "--periksa" in sys.argv:
    gambar(nyala).save(KELUAR / "periksa-nyala.png")
    gambar(langit).save(KELUAR / "periksa-langit.png")
for p in KELUAR.glob("rooftop-*.webp"):
    print("OK", p, p.stat().st_size // 1024, "KB")
