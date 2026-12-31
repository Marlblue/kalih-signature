# Sumber gambar public/lebaran/: meja kayu dan piring-piring hero Lebaran. Semuanya foto Kalih
# sendiri: kayunya dari meja di images-gallery/f1.1.webp, hidangannya dari foto galeri yang
# diambil tepat dari atas dan dari poster menu.
#
# Piring di poster difoto miring, jadi bentuknya elips. Elipsnya dicari lalu diregangkan sampai
# bulat supaya sudut pandangnya sama dengan mejanya. Karena itu hidangan yang tinggi (nasi cetak,
# minuman) terlihat dari samping: taruh di tepi layar, atau jangan dipakai.
#
# Bayangan ikut tersimpan di berkas piring, bukan drop-shadow CSS: arahnya harus sama di semua
# piring, dan filter pada belasan gambar yang bergerak berat di ponsel. Akibatnya putaran akhir
# piring juga ditetapkan di sini, bukan di CSS.
#
# Perlu numpy, scipy, pillow, opencv-python, dan rembg[cpu] (mengunduh modelnya sekali). Jalankan
# dari akar repo, lalu `node scripts/generate-image-variants.mjs`. Naikkan VERSI (dan rujukannya
# di components/lebaran/Meja.tsx) kalau hasilnya berubah.
#   python scripts/lebaran-meja.py [folder keluaran]
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage as nd

VERSI = "v1"
KELUAR = Path(sys.argv[1] if len(sys.argv) > 1 else "public/lebaran")
KELUAR.mkdir(parents=True, exist_ok=True)

# Kanvas piring dibanding garis tengahnya; sisanya ruang bayangan. Sama dengan KANVAS di Meja.tsx.
KANVAS = 1.6
HIJAU_POSTER = np.array([163, 189, 151]) / 503
# Poster dipotret dengan cahaya studio yang lebih dingin daripada foto mejanya.
HANGAT = np.array([1.02, 0.98, 0.93])
SINAR = np.array([1.30, 1.24, 1.16])
SINAR_KAYU = np.array([1.34, 1.22, 1.06])

# nama: (poster, kotak potong, putaran, garis tengah hasil, apakah ada yang menonjol keluar piring)
DARI_POSTER = {
    "mandhi": ("rice-dishes", (290, 1490, 910, 2010), 0, 440, True),
    "nasi-goreng": ("rice-dishes", (370, 470, 860, 850), 165, 330, True),
    "kebuli": ("rice-dishes", (890, 490, 1370, 890), 0, 330, True),
    "kulit": ("rice-dishes", (900, 995, 1500, 1420), 90, 340, True),
    "salad": ("western", (985, 1065, 1490, 1475), 0, 340, True),
    "steak-keju": ("western", (255, 1510, 860, 2010), -6, 370, True),
    "steak-bbq": ("western", (860, 1525, 1465, 1980), 6, 370, True),
    "mie-goreng": ("mie-kuah", (840, 515, 1540, 1030), -12, 440, False),
    "roti-stroberi": ("toast-bites", (650, 1615, 1195, 2035), 150, 330, False),
}
# nama: (foto, pusat x, pusat y, jari-jari x, jari-jari y, putaran, garis tengah hasil)
DARI_ATAS = {
    "ramen": ("f1.1", 540, 333, 218, 206, 0, 410),
    "ramen-pedas": ("f1.1", 979, 411, 210, 203, 0, 410),
    "ramen-kuah": ("f1.1", 540, 748, 214, 211, 0, 350),
    "churros": ("f1.1", 964, 799, 217, 211, 195, 350),
    "platter": ("f1", 793, 550, 133, 135, 0, 270),
    "latte-daun": ("f1", 633, 735, 87, 92, 20, 220),
    "latte": ("f1", 874, 776, 84, 88, -30, 220),
    "es-buah": ("f5", 1264, 680, 197, 200, 0, 310),
}
BERDINDING = {"ramen", "ramen-pedas", "ramen-kuah", "es-buah"}


def muat(jalur):
    return np.asarray(Image.open(jalur).convert("RGB")).astype(float) / 255


def simpan(gambar, nama, mutu, mutu_alfa=88):
    jalur = KELUAR / f"{nama}-{VERSI}.webp"
    gambar.save(jalur, quality=mutu, alpha_quality=mutu_alfa, method=6)
    print(f"{jalur}: {gambar.width}x{gambar.height}, {jalur.stat().st_size // 1024} KB")


def sinari(warna, sinar=SINAR):
    """Warna di bawah sinar penuh, dengan bahu lembut supaya piring putih tidak gosong."""
    terang = warna * sinar
    return np.where(terang > 0.86, 0.86 + 0.14 * np.tanh((terang - 0.86) / 0.24), terang)


def cari_elips(titik):
    """RANSAC: tepi piring bercampur tepi selada, kerupuk, dan piring tetangga."""
    acak = np.random.default_rng(3)

    def meleset(e):
        (cx, cy), (la, lb), sudut = e
        a, b, t = la / 2, lb / 2, math.radians(sudut)
        c, s = math.cos(t), math.sin(t)
        u = ((titik[:, 0] - cx) * c + (titik[:, 1] - cy) * s) / a
        v = (-(titik[:, 0] - cx) * s + (titik[:, 1] - cy) * c) / b
        return np.abs(np.hypot(u, v) - 1) * min(a, b)

    terbaik, jumlah = None, 0
    for _ in range(4000):
        try:
            e = cv2.fitEllipseDirect(titik[acak.choice(len(titik), 7, False)].astype(np.float32))
        except cv2.error:
            continue
        pendek, panjang = sorted(e[1])
        if not (300 < pendek and panjang < 720 and pendek / panjang > 0.6):
            continue
        cocok = (meleset(e) < 2).sum()
        if cocok > jumlah:
            terbaik, jumlah = e, cocok
    for _ in range(4):
        terbaik = cv2.fitEllipseDirect(titik[meleset(terbaik) < 2.2].astype(np.float32))
    (cx, cy), (la, lb), sudut = terbaik
    return cx, cy, la / 2, lb / 2, math.radians(sudut)


def topeng_elips(bentuk, cx, cy, a, b, t, ciut):
    y, x = np.mgrid[0 : bentuk[0], 0 : bentuk[1]]
    c, s = math.cos(t), math.sin(t)
    u = ((x - cx) * c + (y - cy) * s) / (a - ciut)
    v = (-(x - cx) * s + (y - cy) * c) / (b - ciut)
    return np.clip((1 - np.hypot(u, v)) * min(a, b) / 1.4 + 0.5, 0, 1)


def piring(nama, warna, alfa, elips, putar, garis_tengah):
    cx, cy, a, b, t = elips
    if a < b:
        a, b, t = b, a, t + math.pi / 2
    n = round(garis_tengah * KANVAS / 2) * 2
    r = garis_tengah / 2
    c, s = math.cos(t), math.sin(t)
    poros = np.array([[c, s], [-s, c]])
    p = math.radians(putar)
    putaran = np.array([[math.cos(p), math.sin(p)], [-math.sin(p), math.cos(p)]])
    m = putaran @ poros.T @ np.diag([r / a, r / b]) @ poros
    geser = np.array([n / 2, n / 2]) - m @ np.array([cx, cy])
    pra = np.dstack([warna * alfa[..., None], alfa]).astype(np.float32)
    o = cv2.warpAffine(pra, np.column_stack([m, geser]), (n, n), flags=cv2.INTER_AREA if r < a else cv2.INTER_CUBIC)
    o = np.clip(o, 0, 1)
    al = o[..., 3]
    y, x = np.mgrid[0:n, 0:n]
    # Sisi kiri atas menghadap jendela, kanan bawah sedikit teduh.
    sisi = 1 - 0.13 * np.clip((x + y - n) / garis_tengah, -1, 1)
    isi = sinari(o[..., :3] / np.clip(al, 1e-3, 1)[..., None] * sisi[..., None])

    tebal = garis_tengah * (0.10 if nama in BERDINDING else 0.05)
    jatuh = lambda dx, dy, blur: nd.gaussian_filter(nd.shift(al, (dy, dx), order=1), blur)
    bayang = 1 - (1 - 0.6 * jatuh(tebal * 0.35, tebal * 0.45, garis_tengah * 0.012)) * (
        1 - 0.45 * jatuh(tebal * 1.1, tebal * 1.5, garis_tengah * 0.05)
    ) * (1 - 0.22 * jatuh(tebal * 1.5, tebal * 2.2, garis_tengah * 0.11))
    tepi = np.minimum.reduce([x, y, n - 1 - x, n - 1 - y]) / (n * 0.06)
    bayang *= np.clip(tepi, 0, 1)
    total = al + bayang * (1 - al)
    rgb = (isi * al[..., None] + np.array([0.09, 0.04, 0.015]) * (bayang * (1 - al))[..., None]) / np.clip(total, 1e-3, 1)[..., None]
    simpan(Image.fromarray((np.dstack([rgb, total]).clip(0, 1) * 255 + 0.5).astype("uint8")), f"piring-{nama}", 73)


def meja(nama, lebar, tinggi, skala):
    """Papan dari dua sisi meja yang kosong di foto, disusun berselang dengan arah dibalik-balik."""
    foto = muat("public/images-gallery/f1.1.webp")
    acak = np.random.default_rng(4)
    papan = []
    for x0, x1 in ((1192, 1345), (1347, 1547), (4, 150), (152, 312)):
        k = foto[:, x0:x1]
        rata = k.mean((0, 1))
        # Terang-gelap ruangannya dibuang; yang disimpan hanya seratnya.
        k = k / nd.gaussian_filter(k, (60, 60, 0)) * rata * (np.array([0.62, 0.36, 0.17]) / rata) ** 0.8
        papan.append(np.clip(k, 0, 1))
    hasil = np.zeros((tinggi, 0, 3))
    i = 0
    while hasil.shape[1] < lebar:
        k = papan[i % 4]
        if i // 4 % 2:
            k = k[::-1]
        if i // 4 % 3 == 2:
            k = k[:, ::-1]
        k = np.stack([nd.zoom(k[..., c], skala, order=3) for c in range(3)], -1)
        while k.shape[0] < tinggi:
            k = np.vstack([k, k[::-1]])
        mulai = int(acak.integers(0, k.shape[0] - tinggi + 1))
        k = k[mulai : mulai + tinggi] * acak.uniform(0.93, 1.06)
        k[:, :2] *= 0.5
        k[:, -1:] *= 0.72
        k[:, 2:4] *= 1.06
        hasil = np.hstack([hasil, k])
        i += 1
    simpan(Image.fromarray((sinari(hasil[:, :lebar], SINAR_KAYU).clip(0, 1) * 255 + 0.5).astype("uint8")), nama, 76)


def bayangan_daun(lebar=480, tinggi=300):
    """Pita sinar jendela yang tersaring daun, disimpan sebagai gelapnya. Kecil: isinya cuma kabur."""
    acak = np.random.default_rng(4)
    y, x = np.mgrid[0:tinggi, 0:lebar] / tinggi
    pita = 0.5 + 0.5 * np.sin((x * 0.86 + y * 0.5) * 4.6 + 0.6)
    pita = nd.gaussian_filter(np.clip((pita - 0.3) * 3, 0, 1), tinggi * 0.012)
    daun = nd.gaussian_filter(acak.normal(size=(tinggi, lebar)), (tinggi * 0.045, tinggi * 0.028))
    daun = nd.gaussian_filter(np.clip(daun / daun.std() * 1.3 + 0.95, 0, 1), tinggi * 0.005)
    gelap = 0.34 * (1 - pita * daun)
    warna = np.broadcast_to(np.array([0.05, 0.02, 0.02]), (tinggi, lebar, 3))
    simpan(Image.fromarray((np.dstack([warna, gelap]) * 255 + 0.5).astype("uint8")), "bayangan-daun", 60, 60)


meja("meja-lebar", 1920, 1080, 1.0)
meja("meja-tegak", 828, 1656, 1.2)
bayangan_daun()

for nama, (berkas, cx, cy, a, b, putar, ukuran) in DARI_ATAS.items():
    foto = muat(f"public/images-gallery/{berkas}.webp")
    elips = (cx, cy, a, b, 0)
    piring(nama, foto, topeng_elips(foto.shape[:2], *elips, 3), elips, putar, ukuran)

sesi = new_session("birefnet-general-lite")
for nama, (poster, kotak, putar, ukuran, menonjol) in DARI_POSTER.items():
    potongan = Image.open(f"public/menu-kalih/menu-kalih-2026-12-{poster}.webp").convert("RGB").crop(kotak)
    warna = np.asarray(potongan).astype(float) / 255
    if nama == "nasi-goreng":  # lencana jempol poster menempel di bibir piringnya
        lencana = (warna[..., 0] > warna[..., 1] * 2.2) & (np.arange(warna.shape[0]) > 345)[:, None]
        lencana = nd.binary_dilation(lencana, iterations=6).astype("uint8")
        warna = cv2.inpaint((warna * 255).astype("uint8"), lencana, 5, cv2.INPAINT_TELEA).astype(float) / 255
    # rembg hanya mengenali makanannya dan membuang piringnya, jadi piringnya dari elips.
    makanan = np.asarray(remove(potongan, session=sesi, only_mask=True)).astype(float) / 255
    beda = np.abs(warna / np.maximum(warna.sum(-1, keepdims=True), 1e-3) - HIJAU_POSTER).sum(-1) > 0.035
    beda = nd.binary_opening(beda | (makanan > 0.6), np.ones((17, 17)))
    label, _ = nd.label(beda)
    benda = nd.binary_fill_holes(label == np.argmax(np.bincount(label[label > 0])))
    ys, xs = np.nonzero(benda & ~nd.binary_erosion(benda))
    elips = cari_elips(np.c_[xs, ys].astype(float))
    alfa = topeng_elips(warna.shape[:2], *elips, 3)
    if menonjol:
        alfa = np.maximum(alfa, nd.grey_erosion(makanan, 4))
    piring(nama, warna * HANGAT, alfa, elips, putar, ukuran)
