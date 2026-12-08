"""
00_install_fonts.py
Downloads static TrueType fonts for Newsreader 36pt (optical display serif)
and DM Sans (minimalist neo-grotesque sans) from the official SIL OFL Google
Fonts CDN, installs them into the current Windows user font store, registers
them in HKCU, broadcasts WM_FONTCHANGE, and verifies Matplotlib loading.
"""

from pathlib import Path
import ctypes
import winreg
import os
import requests
from fontTools.ttLib import TTFont
import matplotlib.font_manager as fm

USER_FONTS_DIR = Path(os.environ["LOCALAPPDATA"]) / "Microsoft" / "Windows" / "Fonts"
USER_FONTS_DIR.mkdir(parents=True, exist_ok=True)

FONTS = [
    (
        "Newsreader36pt-Regular.ttf",
        "Newsreader 36pt (TrueType)",
        "https://fonts.gstatic.com/s/newsreader/v26/cY9qfjOCX1hbuyalUrK49dLac06G1ZGsZBv4ByzBDXXD9JVF438weI_ADA.ttf",
    ),
    (
        "Newsreader36pt-Italic.ttf",
        "Newsreader 36pt Italic (TrueType)",
        "https://fonts.gstatic.com/s/newsreader/v26/cY9kfjOCX1hbuyalUrK439vogqC9yFZCYg7oRQaIP4obnf7fTXglsMwoT-ZA.ttf",
    ),
    (
        "DMSans-Regular.ttf",
        "DM Sans (TrueType)",
        "https://fonts.gstatic.com/s/dmsans/v17/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAopxhTg.ttf",
    ),
    (
        "DMSans-Italic.ttf",
        "DM Sans Italic (TrueType)",
        "https://fonts.gstatic.com/s/dmsans/v17/rP2rp2ywxg089UriCZaSExd86J3t9jz86Mvy4qCRAL19DksVat-JDW3z.ttf",
    ),
    (
        "DMSans-Medium.ttf",
        "DM Sans Medium (TrueType)",
        "https://fonts.gstatic.com/s/dmsans/v17/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAkJxhTg.ttf",
    ),
    (
        "DMSans-Bold.ttf",
        "DM Sans Bold (TrueType)",
        "https://fonts.gstatic.com/s/dmsans/v17/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwARZthTg.ttf",
    ),
    (
        "NotoSans-Regular.ttf",
        "Noto Sans (TrueType)",
        "https://fonts.gstatic.com/s/notosans/v42/o-0mIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjcz6L1SoM-jCpoiyD9A99d.ttf",
    ),
    (
        "NotoSans-Italic.ttf",
        "Noto Sans Italic (TrueType)",
        "https://fonts.gstatic.com/s/notosans/v42/o-0kIpQlx3QUlC5A4PNr4C5OaxRsfNNlKbCePevHtVtX57DGjDU1QDce6Vc.ttf",
    ),
    (
        "NotoSans-Medium.ttf",
        "Noto Sans Medium (TrueType)",
        "https://fonts.gstatic.com/s/notosans/v42/o-0mIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjcz6L1SoM-jCpoiyDPA99d.ttf",
    ),
    (
        "NotoSans-Bold.ttf",
        "Noto Sans Bold (TrueType)",
        "https://fonts.gstatic.com/s/notosans/v42/o-0mIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjcz6L1SoM-jCpoiyAaBN9d.ttf",
    ),
]

REG_PATH = r"SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts"


def install_all():
    gdi32 = ctypes.windll.gdi32
    user32 = ctypes.windll.user32

    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
        for fname, reg_name, url in FONTS:
            dest = USER_FONTS_DIR / fname
            if not dest.exists():
                resp = requests.get(url, timeout=20)
                resp.raise_for_status()
                dest.write_bytes(resp.content)

            tt = TTFont(str(dest))
            n1 = tt["name"].getDebugName(1)
            n2 = tt["name"].getDebugName(2)
            tt.close()

            winreg.SetValueEx(key, reg_name, 0, winreg.REG_SZ, str(dest))
            added = gdi32.AddFontResourceW(str(dest))
            fm.fontManager.addfont(str(dest))
            print(f"Installed {fname:24s} -> family={n1!r} ({n2}) | GDI={added}")

    HWND_BROADCAST = 0xFFFF
    WM_FONTCHANGE = 0x001D
    SMTO_ABORTIFHUNG = 0x0002
    res = ctypes.c_ulong()
    user32.SendMessageTimeoutW(
        HWND_BROADCAST, WM_FONTCHANGE, 0, 0, SMTO_ABORTIFHUNG, 1000, ctypes.byref(res)
    )
    print("Broadcast WM_FONTCHANGE complete.")


if __name__ == "__main__":
    install_all()
