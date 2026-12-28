"""Gabungkan siluet, bayangan, dan cahaya rak menjadi tiga gambar kecil untuk app."""
import os
import numpy as np
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); H, A = D + "/hasil/", D + "/../app/src/aset/"
J = ["bodi", "lensa", "lampu", "tripod"]
s = Image.new("RGB", (1024, 1024))
for i, j in enumerate(J):  # merah = bentuk, hijau = pendar di sekelilingnya
    m = Image.open(f"{H}siluet_{j}.png").getchannel("A"); p = np.asarray(m.filter(ImageFilter.GaussianBlur(22)), np.float32)
    g = Image.fromarray(np.uint8(np.clip(p * 1.5, 0, 255))); s.paste(Image.merge("RGB", (m, g, Image.new("L", m.size))), (i % 2 * 512, i // 2 * 512))
s.resize((768, 768), Image.LANCZOS).save(A + "siluet.webp", quality=88, method=6)
b = np.zeros((256, 512))
x = np.linspace(-1, 1, 128); tepi = np.clip((1 - np.abs(x)) / .15, 0, 1)
for i, j in enumerate(J):  # atas = dinding, bawah = alas
    f, w = np.load(f"{H}bayangan_{j}.npy"); f = np.clip(f - .02, 0, 1) * tepi; w = np.clip(w - .02, 0, 1) * tepi * np.clip((1 - np.linspace(0, 1, 128)[:, None]) / .1, 0, 1)
    b[:128, i * 128:i * 128 + 128] = w[::-1]; b[128:, i * 128:i * 128 + 128] = f[::-1]
Image.fromarray(np.uint8(b * 255)).filter(ImageFilter.GaussianBlur(1)).save(A + "bayangan.webp", quality=85, method=6)
r = np.load(H + "rak.npy"); r = (r / np.percentile(r[1], 90)) ** .7; print("terang rak", [(round(float(q.min()), 2), round(float(q.max()), 2)) for q in r])
out = []
for q in r:
    q = Image.fromarray(np.uint8(np.clip(q / 1.15, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(3)); out.append(np.asarray(q, np.float32)[::-1] / 255 * 1.15)
W = [np.array([.80, .83, .845]), np.array([.66, .69, .705])]  # warna linear dinding dan alas
v = np.concatenate([q[..., None] * W[i % 2] for i, q in enumerate(out)]); v = np.clip(v, 0, 1); v = np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
Image.fromarray(np.uint8(v * 255)).save(A + "rak.webp", quality=92, method=6)
for n in ("siluet", "bayangan", "rak"): print(n, os.path.getsize(A + n + ".webp"))
