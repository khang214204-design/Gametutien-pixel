#!/usr/bin/env python3
"""
Trình tổng hợp âm thanh Chương 1 — Tu Tiên Pixel RPG.

Xuất:
- 15 hiệu ứng WAV (mono, 16-bit PCM, 22050 Hz, peak -1 đến -3 dBFS, fade mượt)
- 3 đoạn nhạc nền WAV (20-30s, lặp liền mạch bằng circular wrap)
- assets/audio/metrics.json (thông số kiểm chuẩn)
- docs/xem-thu/nghe-thu.html (trang nghe thử tự chứa cho trình duyệt điện thoại)

100% âm thanh tự tổng hợp bằng Python + NumPy + wave (không cần ffmpeg).
"""

from __future__ import annotations

import base64
import json
import math
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "assets" / "audio"
PREVIEW_PATH = ROOT / "docs" / "xem-thu" / "nghe-thu.html"
METRICS_PATH = OUT_DIR / "metrics.json"

SR = 22050  # 22.05 kHz mono 16-bit: nhẹ cho web mobile (~44 KB/s), đủ sáng (Nyquist 11 kHz)


# ---------------------------------------------------------------------------
# Tiện ích DSP nền tảng (thuần NumPy, chạy nhanh, hỗ trợ circular loop)
# ---------------------------------------------------------------------------

def db_to_lin(db: float) -> float:
    return float(10.0 ** (db / 20.0))


def lin_to_db(val: float) -> float:
    return float(20.0 * math.log10(max(val, 1e-12)))


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def fft_filter(
    x: np.ndarray,
    lowcut: float | None = None,
    highcut: float | None = None,
    order: float = 4.0,
) -> np.ndarray:
    """Bộ lọc Butterworth mềm miền tần số (bảo toàn tính tuần hoàn cho loop)."""
    n = len(x)
    if n == 0:
        return x.copy()
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    spec = np.fft.rfft(x)
    gain = np.ones_like(freqs)
    if lowcut is not None and lowcut > 0:
        with np.errstate(divide="ignore", invalid="ignore"):
            ratio = np.where(freqs > 0, lowcut / np.maximum(freqs, 1e-9), 1e9)
        gain *= 1.0 / np.sqrt(1.0 + ratio ** (2.0 * order))
        gain[0] = 0.0
    if highcut is not None and highcut > 0:
        gain *= 1.0 / np.sqrt(1.0 + (freqs / highcut) ** (2.0 * order))
    return np.fft.irfft(spec * gain, n=n)


def bandpass(x: np.ndarray, lo: float, hi: float, order: float = 3.0) -> np.ndarray:
    return fft_filter(x, lowcut=lo, highcut=hi, order=order)


def fade_edges(x: np.ndarray, fade_in_ms: float = 3.0, fade_out_ms: float = 15.0) -> np.ndarray:
    """Fade đầu/cuối theo đường cong cosine mượt để loại bỏ hoàn toàn tiếng tạch."""
    y = x.astype(np.float64, copy=True)
    n = len(y)
    fi = min(int(SR * fade_in_ms / 1000.0), n // 3)
    fo = min(int(SR * fade_out_ms / 1000.0), n // 2)
    if fi > 1:
        t = np.linspace(0.0, np.pi, fi, endpoint=False)
        y[:fi] *= 0.5 * (1.0 - np.cos(t))
    if fo > 1:
        t = np.linspace(0.0, np.pi, fo, endpoint=True)
        y[-fo:] *= 0.5 * (1.0 + np.cos(t))
    if n > 0:
        y[0] = 0.0
        y[-1] = 0.0
    return y


def remove_dc(x: np.ndarray, highpass_hz: float = 32.0) -> np.ndarray:
    y = x - np.mean(x)
    if len(y) > 64 and highpass_hz > 0:
        y = fft_filter(y, lowcut=highpass_hz, order=2.0)
        y = y - np.mean(y)
    return y


def soft_limit(x: np.ndarray, drive: float = 1.2) -> np.ndarray:
    if drive <= 0:
        return x.copy()
    return np.tanh(x * drive) / math.tanh(drive)


def normalize_peak(x: np.ndarray, target_dbfs: float = -1.8) -> np.ndarray:
    peak = float(np.max(np.abs(x))) if len(x) else 0.0
    if peak < 1e-12:
        return x.copy()
    return x * (db_to_lin(target_dbfs) / peak)


def finalize_sfx(sig: np.ndarray, highpass_hz: float, drive: float, fi_ms: float, fo_ms: float, target_dbfs: float) -> np.ndarray:
    """Chuẩn hóa SFX: lọc DC/hạ âm -> nén mềm tạo lực -> cân DC lại -> fade mượt -> chuẩn peak."""
    y = remove_dc(sig, highpass_hz)
    # Chuẩn biên độ trước khi qua soft_limit để hệ số drive hoạt động đồng nhất
    p = float(np.max(np.abs(y))) if len(y) else 0.0
    if p > 1e-12:
        y = y / p
    y = soft_limit(y, drive=drive)
    y = y - np.mean(y)
    y = fade_edges(y, fi_ms, fo_ms)
    # Triệt DC nhỏ còn lại sau fade mà vẫn giữ chính xác 0 ở hai đầu mẫu
    if len(y) > 8:
        inner = y[1:-1]
        win = np.sin(np.pi * np.linspace(0.0, 1.0, len(inner)))
        wsum = float(np.sum(win))
        if wsum > 1e-9:
            y[1:-1] = inner - (float(np.sum(y)) / wsum) * win
    return normalize_peak(y, target_dbfs=target_dbfs)


def finalize_bgm(mix: np.ndarray, highpass_hz: float, highcut_hz: float, drive: float, target_dbfs: float) -> np.ndarray:
    """Chuẩn hóa nhạc nền tuần hoàn: giữ động học thoáng (nghe lặp lâu không mệt), DC ~ 0, không clip."""
    y = remove_dc(mix, highpass_hz=highpass_hz)
    y = fft_filter(y, highcut=highcut_hz, order=2.0)
    # Đưa về chuẩn 0..1 trước khi soft_limit nhẹ để tránh bóp méo độ động
    p = float(np.max(np.abs(y))) if len(y) else 0.0
    if p > 1e-12:
        y = y / p
    y = soft_limit(y, drive=drive)
    y = y - np.mean(y)
    return normalize_peak(y, target_dbfs=target_dbfs)


def add_at(buf: np.ndarray, start_sec: float, sig: np.ndarray, gain: float = 1.0) -> None:
    """Cộng tín hiệu vào buffer không bọc vòng (dùng cho SFX)."""
    s = int(round(start_sec * SR))
    if s >= len(buf) or s + len(sig) <= 0:
        return
    src_s = max(0, -s)
    dst_s = max(0, s)
    length = min(len(sig) - src_s, len(buf) - dst_s)
    if length > 0:
        buf[dst_s : dst_s + length] += sig[src_s : src_s + length] * gain


def add_wrap(buf: np.ndarray, start_sample: int, sig: np.ndarray, gain: float = 1.0) -> None:
    """Cộng tín hiệu vào buffer bọc vòng (circular wrap) để nhạc lặp liền mạch tuyệt đối."""
    n = len(buf)
    pos = start_sample % n
    m = len(sig)
    if pos + m <= n:
        buf[pos : pos + m] += sig * gain
    else:
        first = n - pos
        buf[pos:] += sig[:first] * gain
        rem = m - first
        offset = first
        while rem > 0:
            chunk = min(rem, n)
            buf[:chunk] += sig[offset : offset + chunk] * gain
            offset += chunk
            rem -= chunk


def swept_sine(f0: float, f1: float, dur: float, exp_curve: bool = True, phase0: float = 0.0) -> np.ndarray:
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    if exp_curve and f0 > 0 and f1 > 0 and abs(f1 - f0) > 1e-6:
        k = math.log(f1 / f0) / max(dur, 1e-6)
        phase = phase0 + 2.0 * np.pi * f0 * (np.exp(k * t) - 1.0) / k
    else:
        freqs = f0 + (f1 - f0) * (t / max(dur, 1e-6))
        phase = phase0 + 2.0 * np.pi * np.cumsum(freqs) / SR
    return np.sin(phase)


def env_ad(n: int, attack_s: float, decay_rate: float) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / SR
    att = np.minimum(1.0, t / max(attack_s, 1e-5))
    dec = np.exp(-decay_rate * np.maximum(0.0, t - attack_s * 0.5))
    return att * dec


def env_adsr(n: int, att_s: float, dec_s: float, sus: float, rel_s: float) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / SR
    dur = n / SR
    rel_start = max(att_s + dec_s, dur - rel_s)
    env = np.zeros(n, dtype=np.float64)
    # Attack
    m_a = t < att_s
    if att_s > 0:
        env[m_a] = t[m_a] / att_s
    # Decay
    m_d = (t >= att_s) & (t < att_s + dec_s)
    if dec_s > 0:
        env[m_d] = 1.0 - (1.0 - sus) * ((t[m_d] - att_s) / dec_s)
    # Sustain
    m_s = (t >= att_s + dec_s) & (t < rel_start)
    env[m_s] = sus
    # Release
    m_r = t >= rel_start
    if dur - rel_start > 1e-6:
        env[m_r] = sus * np.maximum(0.0, 1.0 - (t[m_r] - rel_start) / (dur - rel_start))
    return env


def noise_burst(dur: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    return rng.standard_normal(max(1, int(round(SR * dur))))


# ---------------------------------------------------------------------------
# Nhạc cụ tổng hợp màu sắc Á Đông (hợp pixel RPG, rõ trên loa điện thoại)
# ---------------------------------------------------------------------------

def inst_guzheng(freq: float, dur: float, vel: float = 1.0, seed: int = 1) -> np.ndarray:
    """Đàn cổ tranh (guzheng): tiếng móng gảy sáng ấm, ngân mềm, đuôi mượt."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    # Độ nhấn dây nhẹ lúc mới gảy (pitch settle 1.2% trong 18ms)
    pitch_mod = 1.0 + 0.012 * np.exp(-t / 0.018)
    phase_base = 2.0 * np.pi * np.cumsum(freq * pitch_mod) / SR

    sig = np.zeros(n, dtype=np.float64)
    harmonics = [
        (1, 1.00, 2.3),
        (2, 0.58, 3.6),
        (3, 0.34, 5.2),
        (4, 0.20, 7.0),
        (5, 0.11, 9.5),
        (6, 0.06, 12.5),
    ]
    for k, amp, dec in harmonics:
        if freq * k < SR * 0.46:
            sig += amp * np.sin(k * phase_base + 0.25 * k) * np.exp(-dec * t)

    # Tiếng gảy móng ngắn (3-8ms)
    pluck = bandpass(noise_burst(dur, seed), 1400, 5200, order=2.0) * np.exp(-180.0 * t)
    sig += 0.22 * pluck

    att = np.minimum(1.0, t / 0.004)
    tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.04))
    return sig * att * tail * vel


def inst_pipa(freq: float, dur: float, vel: float = 1.0, seed: int = 2) -> np.ndarray:
    """Đàn tỳ bà (pipa): gảy sắc, gọn, giàu dải trung-cao để nổi bật khi chiến đấu."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    pitch_mod = 1.0 + 0.022 * np.exp(-t / 0.012)
    phase_base = 2.0 * np.pi * np.cumsum(freq * pitch_mod) / SR

    sig = np.zeros(n, dtype=np.float64)
    harmonics = [
        (1, 0.90, 5.2),
        (2, 0.72, 6.8),
        (3, 0.55, 8.5),
        (4, 0.38, 11.0),
        (5, 0.24, 14.0),
        (6, 0.14, 18.0),
        (7, 0.08, 22.0),
    ]
    for k, amp, dec in harmonics:
        if freq * k < SR * 0.47:
            sig += amp * np.sin(k * phase_base + 0.4 * k) * np.exp(-dec * t)

    # Tiếng gảy sắc (wood/pick snap)
    snap = bandpass(noise_burst(dur, seed), 1800, 6200, order=2.0) * np.exp(-260.0 * t)
    sig += 0.34 * snap
    att = np.minimum(1.0, t / 0.002)
    tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.025))
    return sig * att * tail * vel


def inst_dizi(freq: float, dur: float, vel: float = 1.0, vibrato_hz: float = 5.2, seed: int = 3) -> np.ndarray:
    """Sáo trúc (dizi/xiao): hơi thở nhẹ đầu nốt, âm ấm, ngân nhẹ không chói."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    # Vibrato vào từ từ sau 0.18s
    vib_depth = 0.0085 * np.clip((t - 0.14) / 0.25, 0.0, 1.0)
    # Luyến nhẹ lên đúng cao độ ở đầu nốt
    glide = 1.0 - 0.022 * np.exp(-t / 0.035)
    inst_f = freq * glide * (1.0 + vib_depth * np.sin(2.0 * np.pi * vibrato_hz * t))
    phase = 2.0 * np.pi * np.cumsum(inst_f) / SR

    tone = (
        1.00 * np.sin(phase)
        + 0.24 * np.sin(2.0 * phase + 0.2)
        + 0.08 * np.sin(3.0 * phase + 0.5)
    )
    breath = bandpass(noise_burst(dur, seed), max(400.0, freq * 0.9), min(5200.0, freq * 3.8), order=2.0)
    breath_env = np.exp(-16.0 * t) * 0.18 + 0.045
    env = env_adsr(n, att_s=min(0.075, dur * 0.25), dec_s=0.08, sus=0.82, rel_s=min(0.14, dur * 0.32))
    return (tone + breath * breath_env) * env * vel


def inst_erhu_lead(freq: float, dur: float, vel: float = 1.0, vibrato_hz: float = 6.0) -> np.ndarray:
    """Tiếng kéo dây cổ trang kiểu nhị hồ cho cao trào nhạc boss."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    vib_depth = 0.014 * np.clip((t - 0.08) / 0.18, 0.0, 1.0)
    glide = 1.0 - 0.03 * np.exp(-t / 0.028)
    inst_f = freq * glide * (1.0 + vib_depth * np.sin(2.0 * np.pi * vibrato_hz * t))
    phase = 2.0 * np.pi * np.cumsum(inst_f) / SR

    sig = np.zeros(n, dtype=np.float64)
    for k, amp in [(1, 1.0), (2, 0.55), (3, 0.42), (4, 0.22), (5, 0.16), (6, 0.08)]:
        if freq * k < SR * 0.45:
            sig += amp * np.sin(k * phase + 0.3 * k)
    sig = fft_filter(sig, lowcut=220.0, highcut=2800.0, order=2.0)
    env = env_adsr(n, att_s=min(0.045, dur * 0.2), dec_s=0.06, sus=0.85, rel_s=min(0.08, dur * 0.25))
    return sig * env * vel


def inst_warm_bass(freq: float, dur: float, vel: float = 1.0, punchy: bool = False) -> np.ndarray:
    """Bass ấm có hài bậc 2-3 để loa điện thoại nghe rõ nhịp trầm."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    phase = 2.0 * np.pi * freq * t
    if punchy:
        sig = (
            0.85 * np.sin(phase)
            + 0.65 * np.sin(2.0 * phase) * np.exp(-3.5 * t)
            + 0.38 * np.sin(3.0 * phase) * np.exp(-6.5 * t)
            + 0.18 * np.sin(4.0 * phase) * np.exp(-10.0 * t)
        )
        env = env_ad(n, attack_s=0.004, decay_rate=5.8)
    else:
        sig = (
            0.90 * np.sin(phase)
            + 0.48 * np.sin(2.0 * phase) * np.exp(-2.2 * t)
            + 0.16 * np.sin(3.0 * phase) * np.exp(-4.5 * t)
        )
        env = env_adsr(n, att_s=0.012, dec_s=0.18, sus=0.55, rel_s=min(0.18, dur * 0.3))
    return sig * env * vel


def inst_bell(freq: float, dur: float, vel: float = 1.0) -> np.ndarray:
    """Chuông đồng / khánh ngọc Á Đông với các bội tần đặc trưng."""
    n = max(1, int(round(SR * dur)))
    t = np.arange(n, dtype=np.float64) / SR
    partials = [
        (1.000, 1.00, 2.2),
        (2.000, 0.45, 3.4),
        (2.756, 0.28, 4.8),
        (4.070, 0.16, 7.2),
        (5.404, 0.08, 10.5),
    ]
    sig = np.zeros(n, dtype=np.float64)
    for ratio, amp, dec in partials:
        f = freq * ratio
        if f < SR * 0.47:
            # Hai tần số lệch rất nhỏ tạo độ ngân lung linh
            sig += amp * (
                0.6 * np.sin(2.0 * np.pi * f * t)
                + 0.4 * np.sin(2.0 * np.pi * (f * 1.003) * t + 0.7)
            ) * np.exp(-dec * t)
    att = np.minimum(1.0, t / 0.003)
    tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    return sig * att * tail * vel


def inst_taiko(vel: float = 1.0, low: bool = True, seed: int = 10) -> np.ndarray:
    """Trống đại cổ (taiko): có cả thân trầm lẫn tiếng mặt trống 220-1400 Hz cho loa điện thoại."""
    dur = 0.34 if low else 0.22
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR
    if low:
        body = swept_sine(148.0, 62.0, dur) * np.exp(-9.5 * t)
        mid_punch = swept_sine(295.0, 138.0, dur) * np.exp(-16.0 * t) * 0.65
        skin = bandpass(noise_burst(dur, seed), 450, 2200, order=2.0) * np.exp(-42.0 * t) * 0.50
        sig = body + mid_punch + skin
    else:
        # Trống vành / phách đánh nhịp sắc gọn
        wood = swept_sine(720.0, 390.0, dur) * np.exp(-32.0 * t) * 0.55
        crack = bandpass(noise_burst(dur, seed), 1100, 4400, order=2.0) * np.exp(-52.0 * t) * 0.75
        sig = wood + crack
    att = np.minimum(1.0, t / 0.002)
    tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.02))
    return sig * att * tail * vel


def inst_woodblock(vel: float = 1.0, freq: float = 680.0, seed: int = 20) -> np.ndarray:
    """Tiếng mõ gỗ nhẹ cho nhạc làng yên bình."""
    dur = 0.09
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR
    tone = (
        np.sin(2.0 * np.pi * freq * t) * np.exp(-46.0 * t)
        + 0.35 * np.sin(2.0 * np.pi * (freq * 1.52) * t) * np.exp(-75.0 * t)
    )
    click = bandpass(noise_burst(dur, seed), 1000, 3200, order=2.0) * np.exp(-140.0 * t) * 0.25
    att = np.minimum(1.0, t / 0.002)
    return (tone + click) * att * vel


# ---------------------------------------------------------------------------
# 14 Hiệu ứng âm thanh (SFX)
# ---------------------------------------------------------------------------

def make_swing(variant: int) -> np.ndarray:
    """Chém cận chiến 3 biến thể: vút gió sắc + lực tay tăng nhẹ từ nhát 1 -> 3."""
    specs = [
        # (dur, f_hi, f_lo, tone_hi, tone_lo, noise_lo, noise_hi, seed)
        (0.19, 2100.0, 720.0, 520.0, 215.0, 420.0, 3400.0, 101),
        (0.21, 1850.0, 620.0, 450.0, 185.0, 360.0, 3000.0, 102),
        (0.25, 2400.0, 540.0, 590.0, 165.0, 320.0, 4200.0, 103),
    ]
    dur, f_hi, f_lo, t_hi, t_lo, n_lo, n_hi, seed = specs[variant]
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    # Tiếng gió rít qua lưỡi vũ khí (lọc 2 dải quét)
    raw = noise_burst(dur, seed)
    air_hi = bandpass(raw, 1100.0, n_hi, order=2.0)
    air_mid = bandpass(raw, n_lo, 1400.0, order=2.0)

    # Đường cong năng lượng vút nhanh (đạt đỉnh ở 28% thời lượng)
    peak_t = dur * 0.28
    env_whoosh = np.where(
        t < peak_t,
        (t / peak_t) ** 1.4,
        np.exp(-14.5 * (t - peak_t) / (dur - peak_t + 1e-6) * 0.55),
    )
    # Quét âm sắc từ cao xuống trầm
    air = (air_hi * np.exp(-9.0 * t) + 0.9 * air_mid * (1.0 - 0.5 * np.exp(-12.0 * t))) * env_whoosh

    # Âm vút thân vũ khí
    swish_tone = swept_sine(t_hi, t_lo, dur) * np.exp(-13.0 * t) * 0.42
    # Nhát 3 có thêm ánh thép nhẹ
    glint = (
        swept_sine(f_hi * 0.6, f_lo * 0.8, dur) * np.exp(-22.0 * t) * (0.18 if variant == 2 else 0.08)
    )
    sig = air * 1.15 + swish_tone + glint
    return finalize_sfx(sig, 80.0, 1.35, 4.0, 22.0, -1.8 if variant < 2 else -1.5)


def make_impact(variant: int) -> np.ndarray:
    """Trúng đòn 3 biến thể: lực đấm/chém rõ trên loa điện thoại, biến thể tự nhiên."""
    specs = [
        # (dur, body_hi, body_lo, punch_hi, punch_lo, crunch_lo, crunch_hi, ring_hz, seed)
        (0.20, 175.0, 68.0, 360.0, 150.0, 850.0, 3800.0, 0.0, 201),
        (0.22, 155.0, 60.0, 320.0, 132.0, 720.0, 3400.0, 520.0, 202),
        (0.28, 145.0, 52.0, 300.0, 118.0, 650.0, 4200.0, 660.0, 203),
    ]
    dur, b_hi, b_lo, p_hi, p_lo, c_lo, c_hi, ring_hz, seed = specs[variant]
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    # Thân lực thấp + hài bậc 2 tạo cảm giác nặng tay trên loa điện thoại
    body = swept_sine(b_hi, b_lo, dur) * np.exp(-15.0 * t) * 1.05
    punch = swept_sine(p_hi, p_lo, dur) * np.exp(-22.0 * t) * 0.78
    # Điểm chạm sắc ở 15ms đầu
    snap = bandpass(noise_burst(dur, seed), c_lo, c_hi, order=2.0) * np.exp(-48.0 * t) * 0.95
    click = swept_sine(1600.0, 420.0, 0.025) * np.exp(-140.0 * np.arange(int(round(SR * 0.025))) / SR)

    sig = body + punch + snap
    add_at(sig, 0.0, click, 0.55)
    if ring_hz > 0:
        ring = np.sin(2.0 * np.pi * ring_hz * t) * np.exp(-20.0 * t) * (0.20 if variant == 2 else 0.11)
        sig += ring

    return finalize_sfx(sig, 45.0, 1.75, 1.5, 22.0, -1.4 if variant < 2 else -1.2)


def make_dodge() -> np.ndarray:
    """Né đòn / khinh công lướt: bước đẩy nhẹ + gió lướt nhanh thanh thoát."""
    dur = 0.22
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    # Gió lướt dải cao-trung
    raw = noise_burst(dur, 301)
    wind_up = bandpass(raw, 700.0, 3200.0, order=2.0)
    wind_lo = bandpass(raw, 300.0, 1100.0, order=2.0)
    env_w = np.sin(np.pi * np.clip(t / dur, 0.0, 1.0)) ** 1.25 * np.exp(-4.5 * t)

    # Tiếng bước bật đất gọn ở đầu
    push_dur = 0.05
    push = swept_sine(210.0, 95.0, push_dur) * np.exp(-55.0 * np.arange(int(round(SR * push_dur))) / SR)
    # Sắc gió khinh công vút nhẹ lên rồi tắt
    flutter = swept_sine(520.0, 960.0, dur) * np.exp(-14.0 * t) * 0.16

    sig = (wind_up * 0.85 + wind_lo * 0.55) * env_w + flutter
    add_at(sig, 0.0, push, 0.42)
    return finalize_sfx(sig, 60.0, 1.2, 3.0, 24.0, -2.0)


def make_hurt() -> np.ndarray:
    """Nhân vật bị thương: cú va trầm nặng + âm hạ giọng bất hòa dễ phân biệt với impact."""
    dur = 0.30
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    thud = swept_sine(145.0, 54.0, dur) * np.exp(-11.0 * t) * 0.90
    # Hai âm lệch nhau bán cung kéo xuống (kèm hài bậc 2) tạo cảm giác trúng đòn đau, rõ trên loa điện thoại
    sting_a = (swept_sine(330.0, 195.0, dur) + 0.45 * swept_sine(660.0, 390.0, dur)) * np.exp(-11.0 * t) * 0.52
    sting_b = (swept_sine(311.0, 180.0, dur) + 0.40 * swept_sine(622.0, 360.0, dur)) * np.exp(-12.5 * t) * 0.46
    crunch = bandpass(noise_burst(dur, 401), 420.0, 2400.0, order=2.0) * np.exp(-26.0 * t) * 0.78

    sig = thud + sting_a + sting_b + crunch
    sig = fft_filter(sig, lowcut=45.0, highcut=3200.0, order=2.0)
    return finalize_sfx(sig, 45.0, 1.65, 2.0, 28.0, -1.5)


def make_qi_skill() -> np.ndarray:
    """Linh Chưởng: tụ khí chớp nhoáng -> bùng chưởng lực -> ngân ngũ cung linh khí."""
    dur = 0.58
    n = int(round(SR * dur))
    sig = np.zeros(n, dtype=np.float64)

    # Pha 1 (0.00 - 0.12s): tụ linh khí vút lên
    g_dur = 0.14
    gt = np.arange(int(round(SR * g_dur)), dtype=np.float64) / SR
    gather_env = (gt / g_dur) ** 1.6 * np.exp(-3.0 * np.maximum(0.0, gt - 0.10))
    gather_wind = bandpass(noise_burst(g_dur, 501), 900.0, 4200.0, order=2.0) * gather_env * 0.45
    gather_tone = swept_sine(293.66, 587.33, g_dur) * gather_env * 0.35
    add_at(sig, 0.0, gather_wind + gather_tone, 1.0)

    # Pha 2 (0.10s): bùng phát chưởng lực mạnh, nghe rõ trên loa điện thoại
    b_dur = 0.36
    bt = np.arange(int(round(SR * b_dur)), dtype=np.float64) / SR
    palm_thump = swept_sine(240.0, 74.0, b_dur) * np.exp(-12.0 * bt) * 1.1
    palm_mid = swept_sine(480.0, 190.0, b_dur) * np.exp(-16.0 * bt) * 0.55
    palm_air = bandpass(noise_burst(b_dur, 502), 600.0, 3800.0, order=2.0) * np.exp(-11.0 * bt) * 0.85
    add_at(sig, 0.10, palm_thump + palm_mid + palm_air, 1.0)

    # Pha 3 (0.11 - 0.58s): dư âm linh khí ngũ cung (D5, A5, D6) lấp lánh nhẹ
    for offset, hz, amp in [(0.10, 587.33, 0.34), (0.13, 880.0, 0.26), (0.16, 1174.66, 0.20)]:
        rem = dur - offset
        st = np.arange(int(round(SR * rem)), dtype=np.float64) / SR
        shimmer = (
            np.sin(2.0 * np.pi * hz * st)
            + 0.35 * np.sin(2.0 * np.pi * (hz * 1.006) * st + 0.5)
        ) * np.exp(-7.5 * st) * (1.0 - 0.15 * np.sin(2.0 * np.pi * 16.0 * st))
        add_at(sig, offset, shimmer, amp)

    return finalize_sfx(sig, 45.0, 1.45, 4.0, 40.0, -1.5)


def make_breakthrough() -> np.ndarray:
    """Đột phá cảnh giới: tụ khí ngũ cung dâng lên -> chuông đồng ngân vang + hòa âm sáng."""
    dur = 1.25
    n = int(round(SR * dur))
    sig = np.zeros(n, dtype=np.float64)

    # Tụ khí tăng dần 0.00 -> 0.30s
    rise_dur = 0.32
    rt = np.arange(int(round(SR * rise_dur)), dtype=np.float64) / SR
    rise_env = (rt / rise_dur) ** 1.5
    rise_air = bandpass(noise_burst(rise_dur, 601), 700.0, 3600.0, order=2.0) * rise_env * 0.32
    add_at(sig, 0.0, rise_air, 1.0)

    # Rải nốt cổ tranh ngũ cung đi lên (D4 E4 F#4 A4 B4)
    arp_notes = [293.66, 329.63, 369.99, 440.00, 493.88]
    for i, hz in enumerate(arp_notes):
        add_at(sig, i * 0.052, inst_guzheng(hz, 0.42, vel=0.38 + 0.06 * i, seed=610 + i), 1.0)

    # Đỉnh đột phá ở t = 0.27s: chuông đồng + lực nổ linh khí trầm ấm + hòa âm D ngũ cung
    burst_dur = 0.35
    bt = np.arange(int(round(SR * burst_dur)), dtype=np.float64) / SR
    boom = swept_sine(196.0, 73.42, burst_dur) * np.exp(-9.0 * bt) * 0.72
    add_at(sig, 0.27, boom, 1.0)

    add_at(sig, 0.27, inst_bell(587.33, 0.96, vel=0.72), 1.0)   # D5 chuông chính
    add_at(sig, 0.30, inst_bell(880.00, 0.92, vel=0.45), 1.0)   # A5
    add_at(sig, 0.34, inst_bell(1174.66, 0.88, vel=0.34), 1.0)  # D6
    add_at(sig, 0.38, inst_guzheng(739.99, 0.80, vel=0.36, seed=620), 1.0)  # F#5 ấm sáng

    return finalize_sfx(sig, 45.0, 1.35, 5.0, 80.0, -1.4)


def make_ui_button() -> np.ndarray:
    """Bấm nút giao diện: gõ ngọc/mộc gọn sạch, êm tai khi bấm nhiều."""
    dur = 0.075
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    tap = swept_sine(1280.0, 760.0, dur) * np.exp(-75.0 * t) * 0.65
    jade = (
        np.sin(2.0 * np.pi * 880.0 * t) * np.exp(-42.0 * t) * 0.75
        + np.sin(2.0 * np.pi * 1760.0 * t) * np.exp(-72.0 * t) * 0.22
    )
    click = bandpass(noise_burst(dur, 701), 1600.0, 4800.0, order=2.0) * np.exp(-220.0 * t) * 0.25
    sig = tap + jade + click
    return finalize_sfx(sig, 120.0, 1.1, 1.5, 14.0, -2.6)


def make_dialogue() -> np.ndarray:
    """Tiếng hội thoại / hiện chữ: tiếng gảy mộc ấm nhẹ, không gây mệt tai."""
    dur = 0.105
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR

    tone = (
        swept_sine(685.0, 640.0, dur) * np.exp(-32.0 * t) * 0.85
        + np.sin(2.0 * np.pi * 1280.0 * t) * np.exp(-52.0 * t) * 0.22
    )
    wood = bandpass(noise_burst(dur, 702), 800.0, 2600.0, order=2.0) * np.exp(-160.0 * t) * 0.20
    sig = fft_filter(tone + wood, lowcut=150.0, highcut=2600.0, order=2.0)
    return finalize_sfx(sig, 120.0, 1.1, 2.5, 18.0, -2.7)


def make_pickup() -> np.ndarray:
    """Nhặt vật phẩm / linh thạch: 3 tiếng chuông ngọc ngũ cung đi lên trong trẻo."""
    dur = 0.36
    n = int(round(SR * dur))
    sig = np.zeros(n, dtype=np.float64)

    # A5 -> B5 -> D6 (ngũ cung sáng, rõ vui tai)
    notes = [(0.00, 880.0, 0.55, 0.16), (0.055, 987.77, 0.65, 0.18), (0.11, 1174.66, 0.85, 0.24)]
    for start, hz, vel, ndur in notes:
        nt = np.arange(int(round(SR * ndur)), dtype=np.float64) / SR
        chime = (
            np.sin(2.0 * np.pi * hz * nt) * np.exp(-14.0 * nt)
            + 0.35 * np.sin(2.0 * np.pi * (hz * 2.0) * nt) * np.exp(-24.0 * nt)
            + 0.15 * np.sin(2.0 * np.pi * (hz * 2.756) * nt) * np.exp(-32.0 * nt)
        )
        add_at(sig, start, chime, vel)

    return finalize_sfx(sig, 120.0, 1.15, 2.0, 30.0, -2.0)


def make_boss_warn() -> np.ndarray:
    """Báo đòn boss Hắc Ngao: CỰC RÕ trên loa điện thoại, cắt xuyên nền nhạc boss."""
    dur = 0.62
    n = int(round(SR * dur))
    t = np.arange(n, dtype=np.float64) / SR
    sig = np.zeros(n, dtype=np.float64)

    # Lớp 1: Tiếng gầm/tù và trầm đe dọa (tăng căng thẳng) giàu hài trung 220-750 Hz
    f_growl = 110.0 * (1.0 + 0.12 * (t / dur))
    ph = 2.0 * np.pi * np.cumsum(f_growl) / SR
    growl = (
        0.55 * np.sin(ph)
        + 0.65 * np.sin(2.0 * ph)
        + 0.45 * np.sin(3.0 * ph)
        + 0.32 * np.sin(5.0 * ph)
    ) * env_adsr(n, 0.02, 0.08, 0.72, 0.16)
    growl_noise = bandpass(noise_burst(dur, 801), 280.0, 1400.0, order=2.0) * env_adsr(n, 0.02, 0.1, 0.5, 0.15)
    sig += (growl + growl_noise * 0.45) * 0.65

    # Lớp 2: Hai nhát chiêng/tín hiệu báo nguy gắt rõ ở dải 850-2800 Hz (t=0.00 và t=0.20s)
    for idx, (start, base_f, amp) in enumerate([(0.00, 880.0, 0.85), (0.20, 1046.5, 1.05)]):
        p_dur = 0.34 if idx == 1 else 0.22
        pt = np.arange(int(round(SR * p_dur)), dtype=np.float64) / SR
        # Quãng nghịch mạnh (bán cung & tam cung) khiến não nhận diện nguy hiểm ngay lập tức
        alarm = (
            np.sin(2.0 * np.pi * base_f * pt)
            + 0.85 * np.sin(2.0 * np.pi * (base_f * 1.06) * pt)
            + 0.65 * np.sin(2.0 * np.pi * (base_f * 1.414) * pt)
            + 0.40 * np.sin(2.0 * np.pi * (base_f * 2.12) * pt)
        ) * np.exp(-9.5 * pt)
        stab = bandpass(noise_burst(p_dur, 810 + idx), 1600.0, 4800.0, order=2.0) * np.exp(-42.0 * pt) * 0.55
        add_at(sig, start, alarm * 0.72 + stab, amp)

    return finalize_sfx(sig, 55.0, 1.85, 2.0, 35.0, -1.1)


def make_truck() -> np.ndarray:
    """Cảnh mở đầu: còi xe dồn, phanh rít kéo dài rồi va chạm, cuối cùng ù tai."""
    dur = 2.9
    n = int(round(SR * dur))
    sig = np.zeros(n, dtype=np.float64)

    # Còi xe tải hai giọng lệch, to dần khi xe tới gần
    for start, length in ((0.0, 0.34), (0.44, 0.92)):
        m = int(round(SR * length))
        t = np.arange(m, dtype=np.float64) / SR
        horn = sum(np.tanh(1.8 * np.sin(2.0 * np.pi * f * t)) for f in (311.0, 370.0, 233.0))
        add_at(sig, start, fade_edges(horn, 18.0, 40.0) * (0.16 + 0.16 * start + 0.10 * t / length), 1.0)

    # Lốp rít trên đường ướt
    m = int(round(SR * 1.05))
    t = np.arange(m, dtype=np.float64) / SR
    wobble = 1.0 + 0.018 * np.sin(2.0 * np.pi * 23.0 * t)
    squeal = swept_sine(1250.0, 860.0, 1.05)[:m] * wobble + 0.5 * swept_sine(1890.0, 1310.0, 1.05)[:m]
    hiss = bandpass(noise_burst(1.05, 901), 900.0, 3800.0, order=2.0)[:m]
    add_at(sig, 0.62, fade_edges((squeal * 0.26 + hiss * 0.55) * np.minimum(1.0, t * 3.2), 30.0, 12.0), 1.0)

    # Va chạm ở giây 1,66
    m = int(round(SR * 0.7))
    t = np.arange(m, dtype=np.float64) / SR
    thud = swept_sine(120.0, 38.0, 0.7)[:m] * np.exp(-7.0 * t) * 1.5
    crash = bandpass(noise_burst(0.7, 902), 200.0, 3600.0, order=2.0)[:m] * np.exp(-11.0 * t) * 1.5
    add_at(sig, 1.66, thud + crash, 1.0)

    # Ù tai rồi tắt hẳn
    m = int(round(SR * 1.15))
    t = np.arange(m, dtype=np.float64) / SR
    ring = np.sin(2.0 * np.pi * 2350.0 * t) * np.minimum(1.0, t * 8.0) * np.exp(-2.6 * t) * 0.14
    add_at(sig, 1.72, ring, 1.0)
    return finalize_sfx(sig, 34.0, 1.3, 4.0, 60.0, -1.8)


# ---------------------------------------------------------------------------
# 3 Đoạn nhạc nền (lặp mượt không khựng bằng circular wrap + circular reverb)
# ---------------------------------------------------------------------------

def add_circular_echo(buf: np.ndarray, taps: list[tuple[float, float]], highcut: float = 2200.0) -> np.ndarray:
    """Thêm vang mềm tuần hoàn để đuôi vang nối mượt qua biên đầu-cuối của vòng lặp."""
    wet = np.zeros_like(buf)
    for delay_s, gain in taps:
        shift = int(round(delay_s * SR)) % len(buf)
        wet += np.roll(buf, shift) * gain
    wet = fft_filter(wet, lowcut=140.0, highcut=highcut, order=2.0)
    return buf + wet


def make_music_village() -> np.ndarray:
    """
    Nhạc nền làng yên bình — 24.000 giây (80 BPM, 8 ô nhịp 4/4), ngũ cung D trưởng.
    Âm sắc ấm áp: cổ tranh rải hợp âm + sáo trúc ngân dịu + bass ấm + mõ gỗ nhẹ.
    """
    bpm = 80.0
    beat_s = 60.0 / bpm  # 0.75s chính xác
    bars = 8
    total_beats = bars * 4
    n = int(round(total_beats * beat_s * SR))  # 529,200 mẫu chính xác (24.0s)

    buf_mel = np.zeros(n, dtype=np.float64)
    buf_arp = np.zeros(n, dtype=np.float64)
    buf_bass = np.zeros(n, dtype=np.float64)
    buf_perc = np.zeros(n, dtype=np.float64)

    # Cao độ MIDI ngũ cung D trưởng (D, E, F#, A, B)
    # 8 ô nhịp: D -> Bm -> Em(9) -> A -> D -> F#m -> Em -> A (dẫn mượt về D)
    bar_roots = [50, 47, 52, 45, 50, 42, 52, 45]  # D3, B2, E3, A2, D3, F#2, E3, A2
    bar_arps = [
        [62, 66, 69, 74, 69, 66, 64, 69],  # Bar 1: D
        [59, 62, 66, 71, 69, 66, 62, 66],  # Bar 2: B
        [64, 66, 69, 71, 74, 71, 69, 66],  # Bar 3: E
        [57, 62, 64, 69, 71, 69, 64, 62],  # Bar 4: A
        [62, 66, 69, 74, 76, 74, 69, 66],  # Bar 5: D
        [54, 61, 66, 69, 74, 69, 66, 62],  # Bar 6: F# (giữ ngũ cung: dùng 62 thay 61!)
        [64, 69, 71, 76, 74, 71, 69, 64],  # Bar 7: E
        [57, 64, 69, 71, 69, 66, 64, 62],  # Bar 8: A -> D
    ]
    # Đảm bảo 100% ngũ cung D (D=2, E=4, F#=6, A=9, B=11 mod 12)
    bar_arps[5] = [54, 57, 62, 66, 69, 66, 62, 57]

    # 1. Cổ tranh rải móc đơn nhẹ nhàng + bass ấm
    step_s = beat_s * 0.5  # 1/8 note = 0.375s
    for b in range(bars):
        bar_start_beat = b * 4.0
        # Bass ở phách 1 và phách 3 (nâng quãng 8 nhẹ nếu quá trầm để loa điện thoại nghe rõ)
        root_midi = bar_roots[b]
        bass_hz = midi_to_hz(root_midi if root_midi >= 45 else root_midi + 12)
        add_wrap(buf_bass, int(round(bar_start_beat * beat_s * SR)), inst_warm_bass(bass_hz, beat_s * 2.1, 0.55), 1.0)
        fifth_hz = midi_to_hz((root_midi if root_midi >= 45 else root_midi + 12) + 7)
        add_wrap(buf_bass, int(round((bar_start_beat + 2.5) * beat_s * SR)), inst_warm_bass(fifth_hz, beat_s * 1.4, 0.34), 1.0)

        # Cổ tranh rải 8 nốt móc đơn
        for s_idx, midi_note in enumerate(bar_arps[b]):
            t_beat = bar_start_beat + s_idx * 0.5
            vel = 0.34 if s_idx in (0, 4) else (0.24 if s_idx in (2, 6) else 0.19)
            sig = inst_guzheng(midi_to_hz(midi_note), step_s * 3.2, vel=vel, seed=1000 + b * 10 + s_idx)
            add_wrap(buf_arp, int(round(t_beat * beat_s * SR)), sig, 1.0)

        # Mõ gỗ & trống nhẹ tạo nhịp sinh hoạt êm dịu
        if b >= 2:
            w_vel = 0.16 if b < 4 else 0.22
            add_wrap(buf_perc, int(round((bar_start_beat + 1.0) * beat_s * SR)), inst_woodblock(w_vel, 640.0, 1100 + b), 1.0)
            add_wrap(buf_perc, int(round((bar_start_beat + 3.0) * beat_s * SR)), inst_woodblock(w_vel * 0.85, 760.0, 1120 + b), 1.0)
            if b % 2 == 1:
                add_wrap(buf_perc, int(round((bar_start_beat + 3.5) * beat_s * SR)), inst_woodblock(w_vel * 0.6, 860.0, 1140 + b), 1.0)

    # 2. Giai điệu sáo trúc (beat_start, midi, dur_beats, vel) — có khoảng thở tự nhiên
    flute_phrases = [
        # Câu 1 (Bar 1-2): Mở ra yên bình
        (0.5, 74, 1.5, 0.52),  # D5
        (2.0, 76, 1.0, 0.48),  # E5
        (3.0, 78, 1.0, 0.54),  # F#5
        (4.0, 81, 1.5, 0.56),  # A5
        (5.5, 78, 0.5, 0.44),  # F#5
        (6.0, 76, 1.5, 0.46),  # E5
        # Câu 2 (Bar 3-4): Đáp nhẹ, hạ nghỉ
        (8.5, 76, 1.0, 0.48),  # E5
        (9.5, 78, 0.5, 0.45),  # F#5
        (10.0, 74, 1.5, 0.52), # D5
        (11.5, 71, 0.5, 0.42), # B4
        (12.0, 69, 2.5, 0.50), # A4
        # Câu 3 (Bar 5-6): Bay bổng ấm áp
        (16.0, 74, 1.0, 0.54), # D5
        (17.0, 78, 1.0, 0.56), # F#5
        (18.0, 81, 1.5, 0.60), # A5
        (19.5, 83, 0.5, 0.52), # B5
        (20.0, 81, 1.5, 0.56), # A5
        (21.5, 78, 1.0, 0.50), # F#5
        (22.5, 74, 1.0, 0.46), # D5
        # Câu 4 (Bar 7-8): Dịu xuống để lặp lại mượt về Bar 1
        (24.5, 76, 1.0, 0.50), # E5
        (25.5, 74, 0.5, 0.45), # D5
        (26.0, 71, 1.5, 0.48), # B4
        (27.5, 74, 0.5, 0.44), # D5
        (28.0, 69, 2.0, 0.48), # A4
        (30.5, 71, 1.0, 0.40), # B4 (nốt dẫn êm về D5 ở Bar 1)
    ]
    for idx, (st_b, midi_n, d_b, vel) in enumerate(flute_phrases):
        note = inst_dizi(midi_to_hz(midi_n), d_b * beat_s, vel=vel, vibrato_hz=5.0, seed=1200 + idx)
        add_wrap(buf_mel, int(round(st_b * beat_s * SR)), note, 1.0)

    # Thêm một vài tiếng chuông gió rất nhẹ ở đầu Bar 1 & Bar 5 tạo chất tiên hiệp
    add_wrap(buf_arp, 0, inst_bell(midi_to_hz(86), 1.8, vel=0.14), 1.0)
    add_wrap(buf_arp, int(round(16.0 * beat_s * SR)), inst_bell(midi_to_hz(81), 1.6, vel=0.12), 1.0)

    # Phối trộn các lớp + vang tuần hoàn mềm
    buf_mel = add_circular_echo(buf_mel, [(beat_s * 0.5, 0.16), (beat_s * 1.0, 0.08)], highcut=2100.0)
    buf_arp = add_circular_echo(buf_arp, [(beat_s * 0.5, 0.11)], highcut=2400.0)

    mix = buf_mel * 0.72 + buf_arp * 0.78 + buf_bass * 0.65 + buf_perc * 0.50
    return finalize_bgm(mix, highpass_hz=45.0, highcut_hz=6800.0, drive=0.95, target_dbfs=-2.5)


def make_music_night() -> np.ndarray:
    """
    Rừng lúc chạng vạng và hang tán tu — 24.000 giây, thưa và trống.
    Gió trầm, giọt nước vang trong hang, vài nốt cổ tranh ngũ cung A thứ và một câu sáo xa.
    """
    dur = 24.0
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR

    # Gió: nhiễu lọc hẹp, mạnh yếu theo chu kỳ chia hết độ dài vòng lặp
    wind = bandpass(noise_burst(dur, 951)[:n], 170.0, 620.0, order=2.0)
    wind /= float(np.max(np.abs(wind)))
    wind *= 0.40 + 0.22 * np.sin(2.0 * np.pi * t * 2.0 / dur) + 0.14 * np.sin(2.0 * np.pi * t * 5.0 / dur + 1.0)

    # Âm nền rất trầm; tần số làm tròn để trọn chu kỳ trong 24 giây
    drone = np.zeros(n, dtype=np.float64)
    for hz, amp in ((110.0, 0.5), (165.0, 0.30), (220.0, 0.16)):
        exact = round(hz * dur) / dur
        drone += amp * np.sin(2.0 * np.pi * exact * t) * (0.75 + 0.25 * np.sin(2.0 * np.pi * t * 3.0 / dur + hz))

    # Giọt nước
    drops = np.zeros(n, dtype=np.float64)
    for i, start in enumerate((1.3, 4.9, 5.35, 9.8, 13.1, 16.7, 17.05, 21.6)):
        m = int(round(SR * 0.16))
        dt = np.arange(m, dtype=np.float64) / SR
        base = 980.0 + 170.0 * (i * 5 % 4)
        drop = np.sin(2.0 * np.pi * (base * dt + 1500.0 * dt**2)) * np.exp(-34.0 * dt)
        add_wrap(drops, int(round(start * SR)), fade_edges(drop, 1.0, 10.0), 0.55 + 0.1 * (i % 3))
    drops = add_circular_echo(drops, [(0.19, 0.42), (0.41, 0.26), (0.67, 0.14)], highcut=3200.0)

    # Cổ tranh thưa (A, C, D, E, G) và một câu sáo xa
    pluck = np.zeros(n, dtype=np.float64)
    for i, (start, midi, vel) in enumerate((
        (0.0, 57, 0.50), (0.75, 64, 0.34), (1.5, 69, 0.36), (6.0, 62, 0.42), (6.75, 67, 0.32), (7.5, 72, 0.34),
        (12.0, 57, 0.48), (12.75, 64, 0.32), (13.5, 67, 0.30), (14.25, 69, 0.34), (18.0, 55, 0.44), (18.75, 62, 0.32),
        (19.5, 64, 0.34),
    )):
        add_wrap(pluck, int(round(start * SR)), inst_guzheng(midi_to_hz(midi), 3.4, vel=vel, seed=960 + i), 1.0)
    flute = np.zeros(n, dtype=np.float64)
    for i, (start, midi, length, vel) in enumerate((
        (8.6, 76, 1.5, 0.34), (10.1, 74, 0.9, 0.28), (11.0, 72, 2.2, 0.32), (20.4, 69, 1.2, 0.28), (21.6, 67, 1.9, 0.28),
    )):
        add_wrap(flute, int(round(start * SR)), inst_dizi(midi_to_hz(midi), length, vel=vel, vibrato_hz=4.6, seed=980 + i), 1.0)
    pluck = add_circular_echo(pluck, [(0.375, 0.30), (0.75, 0.18), (1.125, 0.10)], highcut=2200.0)
    flute = add_circular_echo(flute, [(0.42, 0.34), (0.84, 0.20)], highcut=1800.0)

    mix = wind * 0.20 + drone * 0.15 + drops * 0.22 + pluck * 0.80 + flute * 0.42
    return finalize_bgm(mix, highpass_hz=70.0, highcut_hz=5600.0, drive=0.9, target_dbfs=-3.0)


def make_music_boss() -> np.ndarray:
    """
    Nhạc trận boss Hắc Ngao — 23.040 giây (125 BPM, 12 ô nhịp 4/4), D thứ ngũ cung pha bán cung kịch tính.
    Nhịp trống đại cổ + bass ostinato nổi rõ trên loa điện thoại, tỳ bà & nhị hồ dồn dập.
    """
    bpm = 125.0
    beat_s = 60.0 / bpm  # 0.48s chính xác
    bars = 12
    total_beats = bars * 4
    n = int(round(total_beats * beat_s * SR))  # 508,032 mẫu chính xác (23.04s)

    buf_drum = np.zeros(n, dtype=np.float64)
    buf_bass = np.zeros(n, dtype=np.float64)
    buf_pipa = np.zeros(n, dtype=np.float64)
    buf_lead = np.zeros(n, dtype=np.float64)

    # Hợp âm gốc 12 ô nhịp (D minor pentatonic + Bb/Eb sát khí)
    # A (1-4): D - D - C - A
    # B (5-8): F - G - Bb - A
    # C (9-12): D - Bb - G - A (cao trào dẫn về D)
    bar_roots = [50, 50, 48, 45, 53, 55, 46, 45, 50, 46, 43, 45]  # D3, D3, C3, A2, F3, G3, Bb2, A2, D3, Bb2, G2, A2

    # 1. Bộ trống đại cổ (Taiko) + phách dồn dập rõ nhịp
    for b in range(bars):
        b0 = b * 4.0
        # Nhịp trống đại cổ chính: 0, 0.75, 1.5, 2.5, 3.25 (rất chắc và dồn)
        kick_pattern = [(0.0, 0.95), (0.75, 0.65), (1.5, 0.85), (2.5, 0.90), (3.25, 0.68)]
        if b in (3, 7, 11):  # Fill cuối mỗi đoạn 4 ô nhịp
            kick_pattern += [(3.5, 0.75), (3.75, 0.88)]
        for off, vel in kick_pattern:
            add_wrap(buf_drum, int(round((b0 + off) * beat_s * SR)), inst_taiko(vel, low=True, seed=2000 + b * 10 + int(off * 4)), 1.0)

        # Phách vành trống sắc ở phách 2 và 4 (+ đảo phách ở đoạn B, C)
        rim_pattern = [(1.0, 0.72), (3.0, 0.78)]
        if b >= 4:
            rim_pattern += [(2.0, 0.42), (3.75, 0.55)]
        if b in (3, 7, 11):
            rim_pattern += [(3.25, 0.50), (3.5, 0.62)]
        for off, vel in rim_pattern:
            add_wrap(buf_drum, int(round((b0 + off) * beat_s * SR)), inst_taiko(vel, low=False, seed=2200 + b * 10 + int(off * 4)), 1.0)

        # 2. Bass ostinato móc đơn (nổi rõ trên loa điện thoại nhờ hài 2-3)
        root = bar_roots[b]
        if root < 45:
            root += 12  # giữ >= A2 (110 Hz) để thân bass luôn chắc trên loa nhỏ
        bass_pattern = [
            (0.0, root, 0.82),
            (0.5, root, 0.52),
            (1.0, root + 7, 0.64),
            (1.5, root, 0.70),
            (2.0, root + 12, 0.58),
            (2.5, root, 0.74),
            (3.0, root + 5, 0.62),
            (3.5, root + (1 if b in (3, 7, 11) else 7), 0.68),
        ]
        for off, m_note, vel in bass_pattern:
            sig = inst_warm_bass(midi_to_hz(m_note), beat_s * 0.55, vel=vel, punchy=True)
            add_wrap(buf_bass, int(round((b0 + off) * beat_s * SR)), sig, 1.0)

    # 3. Tỳ bà gảy nhịp chiến đấu (8th / 16th riff Á Đông)
    pipa_motifs = {
        "A1": [(0.0, 62), (0.5, 65), (1.0, 69), (1.5, 67), (2.0, 65), (2.5, 62), (3.0, 65), (3.5, 67)],
        "A2": [(0.0, 62), (0.5, 69), (1.0, 72), (1.5, 69), (2.0, 67), (2.5, 65), (3.0, 67), (3.5, 65)],
        "C1": [(0.0, 60), (0.5, 64), (1.0, 67), (1.5, 65), (2.0, 62), (2.5, 65), (3.0, 67), (3.5, 69)],
        "At": [(0.0, 69), (0.5, 67), (1.0, 65), (1.5, 64), (2.0, 62), (2.5, 65), (3.0, 69), (3.25, 70), (3.5, 69), (3.75, 67)],
        "B1": [(0.0, 65), (0.5, 69), (1.0, 72), (1.5, 69), (2.0, 67), (2.5, 69), (3.0, 72), (3.5, 74)],
        "B2": [(0.0, 67), (0.5, 70), (1.0, 74), (1.5, 72), (2.0, 70), (2.5, 69), (3.0, 67), (3.5, 65)],
        "Bb": [(0.0, 70), (0.5, 69), (1.0, 67), (1.5, 65), (2.0, 70), (2.5, 69), (3.0, 67), (3.5, 65)],
        "CL": [(0.0, 74), (0.25, 74), (0.5, 72), (1.0, 69), (1.5, 70), (2.0, 69), (2.5, 67), (3.0, 65), (3.5, 64)],
    }
    bar_motif_order = ["A1", "A2", "C1", "At", "B1", "B2", "Bb", "At", "CL", "Bb", "B2", "At"]
    for b, key in enumerate(bar_motif_order):
        b0 = b * 4.0
        for idx, (off, m_note) in enumerate(pipa_motifs[key]):
            vel = 0.56 if off in (0.0, 2.0) else 0.42
            note = inst_pipa(midi_to_hz(m_note), beat_s * 0.65, vel=vel, seed=2500 + b * 20 + idx)
            add_wrap(buf_pipa, int(round((b0 + off) * beat_s * SR)), note, 1.0)

    # 4. Giai điệu chính nhị hồ (Erhu lead) đầy uy lực, mở từ ô 3 và bùng nổ ở ô 5-12
    lead_notes = [
        # Nhập cuộc (Bar 3-4)
        (8.0, 72, 1.0, 0.50),   # C5
        (9.0, 74, 1.0, 0.55),   # D5
        (10.0, 72, 0.5, 0.48),  # C5
        (10.5, 69, 1.5, 0.54),  # A4
        (12.0, 69, 1.5, 0.58),  # A4
        (13.5, 70, 0.5, 0.52),  # Bb4 (sát khí)
        (14.0, 69, 1.5, 0.56),  # A4
        # Cao trào B (Bar 5-8)
        (16.0, 77, 1.5, 0.68),  # F5
        (17.5, 74, 0.5, 0.58),  # D5
        (18.0, 79, 1.5, 0.72),  # G5
        (19.5, 77, 0.5, 0.62),  # F5
        (20.0, 81, 1.5, 0.74),  # A5
        (21.5, 79, 0.5, 0.64),  # G5
        (22.0, 77, 1.0, 0.66),  # F5
        (23.0, 74, 1.0, 0.62),  # D5
        (24.0, 70, 1.5, 0.66),  # Bb4
        (25.5, 74, 0.5, 0.60),  # D5
        (26.0, 77, 1.5, 0.68),  # F5
        (27.5, 76, 0.5, 0.62),  # E5
        (28.0, 76, 1.0, 0.66),  # E5
        (29.0, 74, 1.0, 0.62),  # D5
        (30.0, 73, 1.5, 0.68),  # C#5/A tension dẫn mạnh
        # Cao trào C (Bar 9-12)
        (32.0, 74, 1.5, 0.76),  # D5
        (33.5, 77, 0.5, 0.68),  # F5
        (34.0, 81, 1.5, 0.80),  # A5
        (35.5, 79, 0.5, 0.70),  # G5
        (36.0, 82, 1.5, 0.78),  # Bb5 (đỉnh kịch tính)
        (37.5, 81, 0.5, 0.70),  # A5
        (38.0, 79, 1.0, 0.72),  # G5
        (39.0, 77, 1.0, 0.68),  # F5
        (40.0, 79, 1.5, 0.74),  # G5
        (41.5, 77, 0.5, 0.66),  # F5
        (42.0, 74, 1.5, 0.70),  # D5
        (43.5, 72, 0.5, 0.64),  # C5
        (44.0, 69, 2.0, 0.72),  # A4
        (46.0, 72, 1.0, 0.68),  # C5
        (47.0, 73, 0.75, 0.74), # C#5 -> giật về D5 ở Bar 1
    ]
    for st_b, m_note, d_b, vel in lead_notes:
        note = inst_erhu_lead(midi_to_hz(m_note), d_b * beat_s, vel=vel, vibrato_hz=6.2)
        add_wrap(buf_lead, int(round(st_b * beat_s * SR)), note, 1.0)

    # Tiếng chiêng trận trầm nhẹ ở đầu vòng (Bar 1) và Bar 9
    add_wrap(buf_drum, 0, inst_bell(146.83, 1.4, vel=0.22), 1.0)
    add_wrap(buf_drum, int(round(32.0 * beat_s * SR)), inst_bell(146.83, 1.2, vel=0.18), 1.0)

    # Vang ngắn giữ không gian mà không làm nhòe nhịp trống
    buf_lead = add_circular_echo(buf_lead, [(beat_s * 0.5, 0.14)], highcut=2300.0)
    buf_pipa = add_circular_echo(buf_pipa, [(beat_s * 0.25, 0.08)], highcut=3000.0)

    mix = buf_drum * 0.88 + buf_bass * 0.76 + buf_pipa * 0.64 + buf_lead * 0.62
    return finalize_bgm(mix, highpass_hz=48.0, highcut_hz=7600.0, drive=1.15, target_dbfs=-2.0)


# ---------------------------------------------------------------------------
# Xuất WAV, tính metrics và dựng trang nghe thử HTML tự chứa
# ---------------------------------------------------------------------------

def save_wav(name: str, samples: np.ndarray) -> tuple[Path, np.ndarray]:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    x = np.asarray(samples, dtype=np.float64)
    # Chặn clip tuyệt đối (dự phòng an toàn)
    max_abs = float(np.max(np.abs(x))) if len(x) else 0.0
    if max_abs > 0.99:
        x = x * (0.98 / max_abs)
    pcm = np.round(x * 32767.0).clip(-32768, 32767).astype("<i2")
    out_path = OUT_DIR / f"{name}.wav"
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return out_path, pcm


def compute_metrics(name: str, group: str, label: str, desc: str, path: Path, pcm: np.ndarray, is_loop: bool) -> dict:
    xf = pcm.astype(np.float64) / 32768.0
    peak = float(np.max(np.abs(xf))) if len(xf) else 0.0
    rms = float(np.sqrt(np.mean(xf * xf))) if len(xf) else 0.0
    dc = float(np.mean(xf)) if len(xf) else 0.0
    clipped = bool(np.any((pcm >= 32767) | (pcm <= -32768)))
    row = {
        "name": name,
        "group": group,
        "label": label,
        "desc": desc,
        "seconds": round(len(pcm) / SR, 3),
        "sample_rate": SR,
        "channels": 1,
        "bit_depth": 16,
        "peak_dbfs": round(lin_to_db(peak), 2),
        "rms_dbfs": round(lin_to_db(rms), 2),
        "dc": round(dc, 6),
        "clipped": clipped,
        "bytes": path.stat().st_size,
    }
    if is_loop and len(xf) > 2:
        seam_jump = float(abs(xf[0] - xf[-1]))
        typical_step = float(np.median(np.abs(np.diff(xf))))
        row["loop_seam_delta"] = round(seam_jump, 6)
        row["loop_seam_ratio"] = round(seam_jump / max(typical_step, 1e-9), 2)
    return row


def build_preview_html(rows: list[dict]) -> str:
    """Trang nghe thử tự chứa (base64 WAV + Web Audio API lặp chuẩn sample không khựng)."""
    embedded: dict[str, str] = {}
    for r in rows:
        wav_bytes = (OUT_DIR / f"{r['name']}.wav").read_bytes()
        embedded[r["name"]] = base64.b64encode(wav_bytes).decode("ascii")

    groups = [
        ("combat", "Chiến đấu", "Chạm từng nút để thử độ lực, biến thể combo và độ rõ trên loa điện thoại."),
        ("cultivation_ui", "Tu luyện & UI", "Tiếng đột phá, bấm nút, thoại và nhặt đồ — gọn sạch, nghe nhiều không chói."),
        ("music", "Nhạc nền (Lặp mượt)", "Phát bằng Web Audio API lặp chuẩn từng mẫu (không bị khựng như thẻ audio mặc định). Có nút nhảy tới 3 giây cuối để kiểm tra điểm nối vòng lặp ngay."),
    ]

    sections_html = []
    for g_key, g_title, g_desc in groups:
        g_rows = [r for r in rows if r["group"] == g_key]
        cards = []
        for r in g_rows:
            kb = r["bytes"] / 1024.0
            meta = f"{r['seconds']:.2f}s · Peak {r['peak_dbfs']:.1f} dBFS · RMS {r['rms_dbfs']:.1f} dBFS · {kb:.1f} KB"
            if g_key == "music":
                cards.append(
                    f"""
                    <div class="card music-card" data-name="{r['name']}">
                      <div class="card-head">
                        <div>
                          <div class="title">{r['label']} <span class="code">{r['name']}.wav</span></div>
                          <div class="desc">{r['desc']}</div>
                        </div>
                      </div>
                      <div class="meta">{meta}</div>
                      <div class="controls">
                        <button class="btn primary" onclick="toggleMusic('{r['name']}')">▶ Phát / Dừng</button>
                        <button class="btn toggle active" id="loop-{r['name']}" onclick="toggleLoop('{r['name']}')">🔁 Lặp: BẬT</button>
                        <button class="btn ghost" onclick="testSeam('{r['name']}')">⏭ Thử nối vòng (3s cuối)</button>
                      </div>
                      <div class="progress-wrap"><div class="progress-bar" id="prog-{r['name']}"></div></div>
                      <div class="status" id="stat-{r['name']}">Sẵn sàng</div>
                      <details class="fallback" ontoggle="if(this.open) initFallback('{r['name']}')">
                        <summary>Trình phát dự phòng (HTML5 audio)</summary>
                        <audio controls loop preload="none" id="fb-{r['name']}"></audio>
                      </details>
                    </div>
                    """
                )
            else:
                cards.append(
                    f"""
                    <div class="card sfx-card" id="card-{r['name']}">
                      <div class="sfx-top">
                        <div>
                          <div class="title">{r['label']} <span class="code">{r['name']}.wav</span></div>
                          <div class="desc">{r['desc']}</div>
                          <div class="meta">{meta}</div>
                        </div>
                        <button class="btn play-sfx" onclick="playSfx('{r['name']}')">▶ Nghe</button>
                      </div>
                    </div>
                    """
                )
        extra_bar = ""
        if g_key == "combat":
            extra_bar = """
            <div class="quick-bar">
              <button class="btn accent" onclick="playCombo()">⚔ Thử chuỗi combo 3 đòn</button>
              <button class="btn warn" onclick="testBossWarnMix()">⚠ Thử báo đòn Hắc Ngao trên nền nhạc boss</button>
            </div>
            """
        sections_html.append(
            f"""
            <section class="group">
              <h2>{g_title}</h2>
              <p class="group-desc">{g_desc}</p>
              {extra_bar}
              <div class="grid">{''.join(cards)}</div>
            </section>
            """
        )

    audio_json = json.dumps(embedded, ensure_ascii=True)
    return f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Nghe thử âm thanh · Tu Tiên Pixel RPG (Chương 1)</title>
<style>
  :root {{
    --bg: #141218;
    --panel: #1e1b24;
    --panel-2: #272330;
    --border: #4a3f32;
    --gold: #d8b26e;
    --gold-soft: #a98850;
    --red: #b5453c;
    --text: #f3ece0;
    --muted: #b8ae9f;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    font: 15px/1.45 system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    background: radial-gradient(circle at top, #211c29 0%, var(--bg) 60%);
    color: var(--text);
    padding: 16px 14px 48px;
  }}
  .wrap {{ max-width: 780px; margin: 0 auto; }}
  header {{
    border: 1px solid var(--border);
    background: linear-gradient(180deg, #25202e, #1a1721);
    border-radius: 14px;
    padding: 16px;
    margin-bottom: 18px;
  }}
  h1 {{ margin: 0 0 6px; font-size: 21px; color: var(--gold); }}
  .subtitle {{ margin: 0; color: var(--muted); font-size: 14px; }}
  .vol-row {{
    display: flex; align-items: center; gap: 10px;
    margin-top: 12px; padding-top: 12px; border-top: 1px solid #332c3d;
    flex-wrap: wrap;
  }}
  .vol-row label {{ font-size: 13px; color: var(--gold); font-weight: 600; }}
  .vol-row input[type=range] {{ flex: 1; min-width: 140px; accent-color: var(--gold); }}
  .group {{ margin-bottom: 24px; }}
  .group h2 {{
    margin: 0 0 4px; font-size: 18px; color: var(--gold);
    border-left: 4px solid var(--gold); padding-left: 10px;
  }}
  .group-desc {{ margin: 0 0 12px; color: var(--muted); font-size: 13.5px; }}
  .quick-bar {{ display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }}
  .grid {{ display: grid; gap: 10px; }}
  .card {{
    background: var(--panel);
    border: 1px solid #352e3f;
    border-radius: 12px;
    padding: 12px 13px;
    transition: border-color .15s, background .15s;
  }}
  .card.playing {{ border-color: var(--gold); background: var(--panel-2); }}
  .sfx-top {{ display: flex; align-items: center; justify-content: space-between; gap: 12px; }}
  .title {{ font-weight: 700; font-size: 15.5px; color: var(--text); }}
  .code {{
    font-family: ui-monospace, monospace; font-size: 12px;
    color: var(--gold-soft); font-weight: 400; margin-left: 4px;
  }}
  .desc {{ font-size: 13.5px; color: #ddd4c6; margin-top: 2px; }}
  .meta {{ font-size: 12px; color: var(--muted); margin-top: 4px; }}
  .controls {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }}
  .btn {{
    appearance: none; border: 1px solid var(--border);
    background: #2b2534; color: var(--text);
    border-radius: 10px; padding: 10px 14px;
    font-size: 14px; font-weight: 600; cursor: pointer;
    min-height: 44px; touch-action: manipulation;
  }}
  .btn:active {{ transform: scale(0.97); }}
  .btn.play-sfx {{
    background: linear-gradient(180deg, #8f703d, #6d532a);
    border-color: var(--gold); color: #fff; min-width: 86px; flex-shrink: 0;
  }}
  .btn.primary {{
    background: linear-gradient(180deg, #8f703d, #6d532a);
    border-color: var(--gold); color: #fff;
  }}
  .btn.accent {{
    background: #332842; border-color: #8b72a8; color: #efe5ff;
  }}
  .btn.warn {{
    background: #462022; border-color: var(--red); color: #ffd9d6;
  }}
  .btn.toggle.active {{ background: #263b2d; border-color: #5ca673; color: #d5f5df; }}
  .btn.ghost {{ background: #221e2b; color: var(--muted); }}
  .progress-wrap {{
    height: 6px; background: #121017; border-radius: 99px;
    overflow: hidden; margin-top: 10px;
  }}
  .progress-bar {{
    height: 100%; width: 0%; background: linear-gradient(90deg, var(--gold-soft), var(--gold));
  }}
  .status {{ font-size: 12.5px; color: var(--gold); margin-top: 6px; }}
  details.fallback {{ margin-top: 8px; font-size: 12.5px; color: var(--muted); }}
  details.fallback audio {{ width: 100%; margin-top: 6px; }}
  footer {{
    margin-top: 24px; padding-top: 12px; border-top: 1px solid #2e2838;
    font-size: 12.5px; color: var(--muted); text-align: center;
  }}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Nghe thử âm thanh · Tu Tiên Pixel RPG</h1>
    <p class="subtitle">Bộ mẫu Chương 1: 14 hiệu ứng + 2 đoạn nhạc nền (ngũ cung Á Đông, tối ưu loa điện thoại, 100% tự tổng hợp).</p>
    <div class="vol-row">
      <label for="masterVol">Âm lượng chung</label>
      <input id="masterVol" type="range" min="0" max="100" value="85" oninput="setVolume(this.value)">
      <span id="volTxt">85%</span>
      <button class="btn ghost" onclick="stopAll()">⏹ Dừng hết</button>
    </div>
  </header>

  {''.join(sections_html)}

  <footer>
    Tu Tiên Pixel RPG · Đợt 1.6 Âm thanh (music-plx) · WAV 22.05 kHz mono 16-bit · Không clip · Lặp liền mạch.
  </footer>
</div>

<script>
const AUDIO_B64 = {audio_json};
let ctx = null;
let masterGain = null;
const decodedCache = {{}};
const loopEnabled = {{ village: true, night: true, boss: true }};
const activeMusic = {{}};
let rafId = null;

function ensureCtx() {{
  if (!ctx) {{
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = Number(document.getElementById('masterVol').value) / 100;
    masterGain.connect(ctx.destination);
  }}
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}}

function setVolume(v) {{
  document.getElementById('volTxt').textContent = v + '%';
  if (masterGain) masterGain.gain.value = Number(v) / 100;
}}

async function getBuffer(name) {{
  ensureCtx();
  if (decodedCache[name]) return decodedCache[name];
  const bin = atob(AUDIO_B64[name]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const buf = await ctx.decodeAudioData(bytes.buffer.slice(0));
  decodedCache[name] = buf;
  return buf;
}}

async function playSfx(name, gainVal = 1.0) {{
  const buf = await getBuffer(name);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = gainVal;
  src.buffer = buf;
  src.connect(g).connect(masterGain);
  src.start();
  const card = document.getElementById('card-' + name);
  if (card) {{
    card.classList.add('playing');
    setTimeout(() => card.classList.remove('playing'), Math.max(140, buf.duration * 1000));
  }}
}}

function stopMusic(name) {{
  const m = activeMusic[name];
  if (!m) return;
  try {{ m.src.stop(); }} catch (_) {{}}
  delete activeMusic[name];
  const card = document.querySelector(`.music-card[data-name="${{name}}"]`);
  if (card) card.classList.remove('playing');
  const st = document.getElementById('stat-' + name);
  if (st) st.textContent = 'Đã dừng';
  const pb = document.getElementById('prog-' + name);
  if (pb) pb.style.width = '0%';
}}

function stopAll() {{
  Object.keys(activeMusic).forEach(stopMusic);
}}

async function startMusic(name, offsetSec = 0) {{
  // Dừng bài khác để nghe rõ từng bài
  Object.keys(activeMusic).forEach(k => stopMusic(k));
  const buf = await getBuffer(name);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = 0.78; // Chừa headroom cho SFX khi thử trộn
  src.buffer = buf;
  src.loop = !!loopEnabled[name];
  src.connect(g).connect(masterGain);
  const off = Math.max(0, Math.min(offsetSec, Math.max(0, buf.duration - 0.1)));
  const startedAt = ctx.currentTime - off;
  src.start(0, off);
  activeMusic[name] = {{ src, buf, startedAt }};
  const card = document.querySelector(`.music-card[data-name="${{name}}"]`);
  if (card) card.classList.add('playing');
  src.onended = () => {{
    if (activeMusic[name] && activeMusic[name].src === src) {{
      stopMusic(name);
    }}
  }};
  tickProgress();
}}

function toggleMusic(name) {{
  if (activeMusic[name]) stopMusic(name);
  else startMusic(name, 0);
}}

function toggleLoop(name) {{
  loopEnabled[name] = !loopEnabled[name];
  const btn = document.getElementById('loop-' + name);
  if (btn) {{
    btn.textContent = loopEnabled[name] ? '🔁 Lặp: BẬT' : '🔁 Lặp: TẮT';
    btn.classList.toggle('active', loopEnabled[name]);
  }}
  if (activeMusic[name]) {{
    activeMusic[name].src.loop = !!loopEnabled[name];
  }}
}}

function testSeam(name) {{
  loopEnabled[name] = true;
  const btn = document.getElementById('loop-' + name);
  if (btn) {{
    btn.textContent = '🔁 Lặp: BẬT';
    btn.classList.add('active');
  }}
  getBuffer(name).then(buf => startMusic(name, Math.max(0, buf.duration - 3.0)));
}}

function tickProgress() {{
  if (rafId) cancelAnimationFrame(rafId);
  const step = () => {{
    const names = Object.keys(activeMusic);
    if (!names.length) {{ rafId = null; return; }}
    for (const name of names) {{
      const m = activeMusic[name];
      const dur = m.buf.duration;
      const elapsed = Math.max(0, ctx.currentTime - m.startedAt);
      const pos = m.src.loop ? (elapsed % dur) : Math.min(elapsed, dur);
      const loops = m.src.loop ? Math.floor(elapsed / dur) : 0;
      const pb = document.getElementById('prog-' + name);
      if (pb) pb.style.width = ((pos / dur) * 100).toFixed(1) + '%';
      const st = document.getElementById('stat-' + name);
      if (st) st.textContent = `Đang phát: ${{pos.toFixed(1)}}s / ${{dur.toFixed(1)}}s` + (m.src.loop ? ` (lượt lặp #${{loops + 1}})` : '');
    }}
    rafId = requestAnimationFrame(step);
  }};
  rafId = requestAnimationFrame(step);
}}

function initFallback(name) {{
  const el = document.getElementById('fb-' + name);
  if (el && !el.src) el.src = 'data:audio/wav;base64,' + AUDIO_B64[name];
}}

function playCombo() {{
  ensureCtx();
  playSfx('swing_1');
  setTimeout(() => playSfx('impact_1'), 75);
  setTimeout(() => playSfx('swing_2'), 280);
  setTimeout(() => playSfx('impact_2'), 355);
  setTimeout(() => playSfx('swing_3'), 580);
  setTimeout(() => playSfx('impact_3'), 665);
}}

async function testBossWarnMix() {{
  if (!activeMusic['boss']) await startMusic('boss', 0);
  setTimeout(() => playSfx('boss_warn', 1.15), 250);
}}
</script>
</body>
</html>
"""


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)

    catalog = [
        # Nhóm 1: Chiến đấu
        ("swing_1", "combat", "Chém 1 (nhẹ)", "Nhát chém mở combo, vút nhanh và gọn.", lambda: make_swing(0), False),
        ("swing_2", "combat", "Chém 2 (ngang)", "Nhát chém thứ hai, sắc trầm hơn để tránh lặp máy móc.", lambda: make_swing(1), False),
        ("swing_3", "combat", "Chém 3 (kết combo)", "Nhát chém mạnh, đuôi gió dày và ánh thép nhẹ.", lambda: make_swing(2), False),
        ("impact_1", "combat", "Trúng đòn 1", "Va chạm đanh gọn, có hài trung để rõ trên loa điện thoại.", lambda: make_impact(0), False),
        ("impact_2", "combat", "Trúng đòn 2", "Biến thể lực đánh thứ hai, thân trầm sâu hơn nhẹ.", lambda: make_impact(1), False),
        ("impact_3", "combat", "Trúng đòn 3 (nặng)", "Cú kết combo nặng tay, có dư âm gọn tạo cảm giác đã tay.", lambda: make_impact(2), False),
        ("dodge", "combat", "Né đòn (khinh công)", "Bước bật nhẹ kèm gió lướt thanh thoát.", make_dodge, False),
        ("hurt", "combat", "Bị thương", "Cú đập trầm kèm âm hạ giọng bất hòa, tách biệt với tiếng đánh trúng.", make_hurt, False),
        ("qi_skill", "combat", "Linh Chưởng", "Tụ linh khí chớp nhoáng → bùng chưởng lực → dư âm ngũ cung.", make_qi_skill, False),
        ("boss_warn", "combat", "Báo đòn Hắc Ngao", "Tiếng gầm trầm + 2 nhát báo nguy dải trung-cao, cắt rõ trên nền nhạc boss.", make_boss_warn, False),
        ("truck", "combat", "Xe tải (mở đầu)", "Còi dồn, lốp rít trên đường ướt, va chạm rồi ù tai.", make_truck, False),
        # Nhóm 2: Tu luyện & UI
        ("breakthrough", "cultivation_ui", "Đột phá cảnh giới", "Rải cổ tranh ngũ cung dâng lên → chuông đồng ngân vang trang trọng.", make_breakthrough, False),
        ("ui_button", "cultivation_ui", "Bấm nút giao diện", "Tiếng gõ ngọc/mộc ngắn gọn, bấm liên tiếp không chói.", make_ui_button, False),
        ("dialogue", "cultivation_ui", "Tiếng hội thoại", "Âm gảy mộc ấm nhẹ cho lời thoại NPC.", make_dialogue, False),
        ("pickup", "cultivation_ui", "Nhặt vật phẩm / linh dược", "3 tiếng chuông ngọc ngũ cung đi lên vui tai.", make_pickup, False),
        # Nhóm 3: Nhạc nền
        ("village", "music", "Nhạc làng yên bình", "Ngũ cung D trưởng (80 BPM, 24s): cổ tranh, sáo trúc, bass ấm, mõ gỗ nhẹ.", make_music_village, True),
        ("night", "music", "Rừng chạng vạng, hang tán tu", "Ngũ cung A thứ (24s): gió trầm, giọt nước vang, cổ tranh thưa, sáo xa.", make_music_night, True),
        ("boss", "music", "Nhạc trận Hắc Ngao", "Ngũ cung thứ kịch tính (125 BPM, 23.04s): trống đại cổ, bass dồn, tỳ bà & nhị hồ.", make_music_boss, True),
    ]

    metrics_rows: list[dict] = []
    for name, group, label, desc, builder, is_loop in catalog:
        samples = builder()
        wav_path, pcm = save_wav(name, samples)
        row = compute_metrics(name, group, label, desc, wav_path, pcm, is_loop)
        metrics_rows.append(row)
        print(
            f"[OK] {name:14s} | {row['seconds']:5.2f}s | peak {row['peak_dbfs']:6.2f} dBFS | "
            f"rms {row['rms_dbfs']:6.2f} dBFS | dc {row['dc']:+.6f} | {row['bytes']:7d} B"
            + (f" | seam={row['loop_seam_delta']:.5f} (x{row['loop_seam_ratio']})" if is_loop else "")
        )

    METRICS_PATH.write_text(json.dumps(metrics_rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    PREVIEW_PATH.write_text(build_preview_html(metrics_rows), encoding="utf-8")

    print(f"\nĐã xuất {len(metrics_rows)} file WAV -> {OUT_DIR}")
    print(f"Đã xuất thông số -> {METRICS_PATH}")
    print(f"Đã xuất trang nghe thử -> {PREVIEW_PATH} ({PREVIEW_PATH.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
