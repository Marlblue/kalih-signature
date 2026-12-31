# Memotong hidangan dari poster menu (public/menu-kalih/) jadi gambar berlatar transparan untuk
# bagian menu berbuka di /ramadhan. Sumbernya poster, bukan foto galeri, karena cuma di poster
# tiap hidangan ada namanya: di foto galeri namanya harus ditebak.
#
# Yang dipotong hanya hidangan yang utuh. Nanas Berawan, Potato Wedges, dan Spicy Chicken Wing
# tertutup hidangan lain di posternya; Lychee Tea dan Thai Tea tertimpa tulisan harga. Tom Yum
# sedikit tertutup mangkuk Tongseng, jadi keduanya dipotong sebagai satu gambar.
#
# Garis tepinya ditelusuri tangan, lalu dirapikan warna latarnya. Memisahkan seluruhnya lewat warna latar sudah dicoba dan gagal:
# piring putih menyatu dengan piring tetangganya, mangkuk hitam menyatu dengan bayangannya.
#
# Perlu numpy, scipy, dan opencv-python. Jalankan dari akar repo, lalu
# `node scripts/generate-image-variants.mjs`. Naikkan VERSI kalau hasilnya berubah.
#   python scripts/ramadhan-menu.py [folder keluaran]
import sys
from pathlib import Path
import cv2
import numpy as np
from scipy.interpolate import splev, splprep

VERSI = "v1"
KELUAR = Path(sys.argv[1] if len(sys.argv) > 1 else "public/ramadhan")

LATAR = np.array([151, 189, 163], float)  # hijau poster, BGR

TONGSENG = [(489, 1688), (502, 1615), (553, 1553), (643, 1512), (739, 1493), (836, 1490), (932, 1509), (1015, 1550), (1077, 1602), (1111, 1664), (1120, 1726), (1108, 1781), (1070, 1856), (1015, 1939), (960, 1994), (891, 2025), (808, 2037), (726, 2029), (657, 1994), (602, 1932), (553, 1856), (512, 1781)]
TOM_YUM = [(907, 1320), (927, 1240), (974, 1183), (1047, 1143), (1154, 1128), (1261, 1140), (1354, 1173), (1434, 1230), (1481, 1293), (1497, 1367), (1487, 1433), (1454, 1500), (1394, 1567), (1321, 1627), (1261, 1658), (1187, 1664), (1121, 1660), (1060, 1620), (954, 1500), (927, 1433), (910, 1375)]

# nama: (poster, lebar hasil, garis tepi dalam piksel poster, kotak tulisan yang dihapus)
HIDANGAN = {
    "summer-cloud": ("mocktail", 440, [[(642, 1396), (654, 1364), (708, 1331), (788, 1312), (874, 1305), (961, 1313), (1041, 1335), (1087, 1364), (1100, 1396), (1095, 1487), (1077, 1631), (1062, 1761), (1051, 1826), (1004, 1866), (939, 1884), (867, 1890), (795, 1884), (730, 1859), (690, 1812), (679, 1703), (665, 1580), (647, 1450)]], []),
    "katana-spicy": ("mie-kuah", 640, [
        [(214, 683), (224, 632), (261, 559), (327, 496), (422, 449), (561, 424), (680, 440), (780, 510), (840, 590), (856, 647), (843, 713), (788, 800), (693, 874), (547, 929), (422, 918), (363, 867), (275, 804), (231, 742)],
        "nori", [(655, 440), (661, 419), (671, 410), (719, 435), (780, 463), (842, 500), (838, 540), (829, 566), (760, 600), (660, 520)],
    ], "lencana"),
    "kuah": ("mie-kuah", 900, [TONGSENG, TOM_YUM], [(588, 1898, 612, 1934), (948, 1928, 1018, 1972), (1022, 1896, 1056, 1936)]),
    "mix-platter": ("savory-bites", 760, [[(479, 1871), (487, 1818), (510, 1759), (549, 1707), (582, 1681), (590, 1662), (606, 1652), (631, 1648), (640, 1626), (681, 1613), (706, 1593), (753, 1585), (799, 1570), (838, 1580), (877, 1571), (906, 1577), (932, 1561), (995, 1571), (1054, 1592), (1094, 1602), (1146, 1622), (1185, 1657), (1212, 1694), (1233, 1730), (1241, 1792), (1233, 1858), (1192, 1923), (1126, 1982), (1035, 2038), (930, 2074), (812, 2087), (700, 2074), (602, 2035), (530, 1982), (490, 1923)]], [(470, 1808, 572, 1856)]),
    "churros": ("toast-bites", 512, [[(1039, 756), (1049, 702), (1080, 660), (1127, 624), (1132, 611), (1151, 608), (1183, 606), (1203, 597), (1256, 597), (1315, 601), (1334, 603), (1342, 590), (1369, 585), (1401, 597), (1410, 615), (1442, 615), (1476, 631), (1496, 658), (1500, 688), (1525, 721), (1545, 765), (1551, 809), (1542, 858), (1511, 907), (1462, 949), (1393, 976), (1325, 984), (1252, 978), (1178, 951), (1110, 902), (1066, 848), (1044, 800)]], []),
    "chocotella-toast": ("toast-bites", 480, [[(1092, 1560), (1103, 1511), (1137, 1460), (1186, 1426), (1250, 1406), (1286, 1401), (1302, 1388), (1318, 1387), (1334, 1397), (1348, 1381), (1356, 1383), (1360, 1402), (1411, 1411), (1470, 1440), (1524, 1487), (1558, 1541), (1569, 1590), (1560, 1638), (1529, 1687), (1475, 1726), (1411, 1748), (1343, 1754), (1265, 1741), (1196, 1707), (1137, 1658), (1103, 1609)]], []),
}

KELUAR.mkdir(parents=True, exist_ok=True)
for nama, (poster, lebar, bentuk, hapus) in HIDANGAN.items():
    foto = cv2.imread(f"public/menu-kalih/menu-kalih-2026-12-{poster}.webp")
    H, W = foto.shape[:2]
    topeng = np.zeros((H, W), "uint8")
    lurus = False
    for garis in bentuk:
        if garis == "nori":  # yang sesudahnya bersudut, jangan dihaluskan
            lurus = True
            continue
        titik = np.array(garis, float)
        if not lurus:
            tck, _ = splprep(np.vstack([titik, titik[:1]]).T, s=len(titik) * 1.5, per=True)
            titik = np.stack(splev(np.linspace(0, 1, 600), tck), -1)
        cv2.fillPoly(topeng, [np.round(titik * 16).astype("int32")], 255, cv2.LINE_AA, 4)
    # Garis tangan meleset beberapa piksel, dan selisihnya jadi serpihan hijau di tepi piring.
    # Yang dibuang hanya hijau poster (juga yang gelap oleh bayangan) dalam pita dekat tepi.
    warna = foto.astype(float)
    skala = (warna @ LATAR) / (LATAR @ LATAR)
    hijau = (np.abs(warna - skala[..., None] * LATAR).max(-1) < 10) & (skala < 1.06) & (skala > 0.2)
    pita = (topeng > 0) & (cv2.erode(topeng, np.ones((29, 29), "uint8")) == 0)
    topeng[cv2.morphologyEx((hijau & pita).astype("uint8"), cv2.MORPH_OPEN, np.ones((3, 3), "uint8")) > 0] = 0
    topeng = cv2.morphologyEx(topeng, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    # Potongan warna itu bergerigi; dikaburkan lalu ditegaskan lagi supaya lengkungnya mulus.
    topeng = np.where(cv2.GaussianBlur(topeng, (0, 0), 5) > 127, 255, 0).astype("uint8")
    # Dua piksel ke dalam: garis tepinya masih tercampur hijau posternya.
    topeng = cv2.GaussianBlur(cv2.erode(topeng, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (0, 0), 1.4)
    if hapus == "lencana":
        # Lencana jempol menutup bibir mangkuk hitamnya; ditambal bibir yang sama di sebelahnya.
        bulat = np.zeros((H, W), "uint8")
        cv2.circle(bulat, (409, 894), 31, 255, -1)
        bulat = cv2.GaussianBlur(bulat, (0, 0), 3)[..., None] / 255
        sebelah = np.roll(foto, (-25, -76), (0, 1))
        foto = (foto * (1 - bulat) + sebelah * bulat).astype("uint8")
        hapus = []
    for x1, y1, x2, y2 in hapus:
        ptg = foto[y1:y2, x1:x2].astype(int)
        # Hurufnya putih murni dan lencananya merah marun; keduanya tidak ada di piring dan kuahnya.
        tanda = (ptg.min(-1) > 232) | ((ptg[..., 2] > 60) & (ptg[..., :2].max(-1) < 45))
        tulisan = np.zeros((H, W), "uint8")
        tulisan[y1:y2, x1:x2] = tanda
        foto = cv2.inpaint(foto, cv2.dilate(tulisan, np.ones((7, 7), "uint8")), 5, cv2.INPAINT_TELEA)
    x, y, w, h = cv2.boundingRect((topeng > 4).astype("uint8"))
    keluar = np.dstack([foto, topeng])[y : y + h, x : x + w]
    if w > lebar:
        keluar = cv2.resize(keluar, (lebar, round(h * lebar / w)), interpolation=cv2.INTER_AREA)
    berkas = KELUAR / f"menu-{nama}-{VERSI}.webp"
    cv2.imwrite(str(berkas), keluar, [cv2.IMWRITE_WEBP_QUALITY, 82])
    print("OK", berkas, keluar.shape[1::-1], berkas.stat().st_size // 1024, "KB")
