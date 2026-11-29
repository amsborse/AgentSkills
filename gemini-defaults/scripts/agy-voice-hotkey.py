"""
Antigravity Global Hotkey Voice Player (Ultra-Low Latency)
- 100% silent until you press a hotkey.
- Silently pre-synthesizes the latest reply to ~/.gemini/config/voice-cache/ so
  Ctrl+Alt+Space starts in <50ms.
- Uncached older replies stream directly into ffplay stdin (~0.3s start).
- Stop uses proc.kill() for instant (<10ms) cutoff.

Hotkeys:
- Ctrl + Alt + Space : Play / Stop current (or newest) reply
- Ctrl + Alt + Left  : Previous (older) reply & play
- Ctrl + Alt + Right : Next (newer) reply & play
"""
import asyncio
import ctypes
from ctypes import wintypes
import hashlib
import json
import os
import subprocess
import threading
import time
from pathlib import Path

CONFIG_DIR = Path.home() / ".gemini" / "config"
CACHE_PATH = CONFIG_DIR / "last-reply.json"
HISTORY_PATH = CONFIG_DIR / "reply-history.json"
AUDIO_CACHE_DIR = CONFIG_DIR / "voice-cache"
VOICE = "en-US-AndrewNeural"
RATE = "+15%"
MAX_CACHED_FILES = 30

MOD_ALT = 0x0001
MOD_CONTROL = 0x0002
MOD_NOREPEAT = 0x4000
VK_SPACE = 0x20
VK_LEFT = 0x25
VK_RIGHT = 0x27
VK_B = 0x42
WM_HOTKEY = 0x0312

HOTKEY_PLAY_STOP = 1
HOTKEY_PREV = 2
HOTKEY_NEXT = 3
HOTKEY_BRIEFING = 4

NOW_SCRIPT = CONFIG_DIR / "scripts" / "agy-now.js"


def build_briefing_text() -> str:
    """Build a concise 5-10s spoken triage digest from agy-now.js --inbox --json."""
    try:
        res = subprocess.run(
            ["node", str(NOW_SCRIPT), "--inbox", "--json"],
            capture_output=True,
            text=True,
            timeout=3,
            encoding="utf-8",
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        if res.returncode != 0 or not res.stdout.strip():
            return "Unable to load Antigravity status."
        data = json.loads(res.stdout)
    except Exception:
        return "Unable to load Antigravity status."

    waiting = data.get("waiting") or []
    running_count = int(data.get("runningCount") or 0)
    if not waiting:
        return f"All clear. {running_count} session{'s' if running_count != 1 else ''} working."

    parts = [f"{len(waiting)} session{'s' if len(waiting) != 1 else ''} waiting."]
    for item in waiting[:4]:
        color = str(item.get("color") or "Session").strip()
        title = str(item.get("title") or "").strip()
        result = str(item.get("lastResult") or "").strip()
        status = str(item.get("status") or "").strip()
        tag = "error" if status == "error" else ("needs decision" if item.get("needsDecision") else "done")
        snippet = result[:110].rstrip() if result else tag
        parts.append(f"{color}, {title}: {snippet}.")
    text = " ".join(parts)
    return text[:600]


def audio_cache_path(text: str) -> Path:
    key = hashlib.sha256(f"{VOICE}|{RATE}|{text}".encode("utf-8")).hexdigest()[:16]
    return AUDIO_CACHE_DIR / f"{key}.mp3"


def prune_audio_cache() -> None:
    if not AUDIO_CACHE_DIR.exists():
        return
    files = sorted(AUDIO_CACHE_DIR.glob("*.mp3"), key=lambda p: p.stat().st_mtime, reverse=True)
    for old in files[MAX_CACHED_FILES:]:
        try:
            old.unlink()
        except Exception:
            pass


class HotkeyVoicePlayer:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.playing = False
        self.proc: subprocess.Popen | None = None
        self.generation = 0
        self.current_index = 0  # 0 = newest reply
        self.last_top_id: str | None = None
        self._precaching: set[str] = set()
        AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        threading.Thread(target=self._precache_loop, daemon=True).start()

    def _load_history(self) -> list[dict]:
        if HISTORY_PATH.exists():
            try:
                data = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
                if isinstance(data, list) and data:
                    return data
            except Exception:
                pass
        if CACHE_PATH.exists():
            try:
                item = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
                if isinstance(item, dict) and item.get("text"):
                    return [item]
            except Exception:
                pass
        return []

    def _sync_newest(self, history: list[dict]) -> None:
        if not history:
            return
        top_id = str(history[0].get("id") or history[0].get("updatedAt") or "")
        if top_id != self.last_top_id:
            self.last_top_id = top_id
            self.current_index = 0

    def _precache_loop(self) -> None:
        """Silently pre-render the newest 2 replies so Play is instant (<50ms)."""
        while True:
            try:
                history = self._load_history()
                for item in history[:2]:
                    text = str(item.get("text", "")).strip()
                    if not text:
                        continue
                    target = audio_cache_path(text)
                    key = target.name
                    if target.exists() or key in self._precaching:
                        continue
                    self._precaching.add(key)
                    try:
                        import edge_tts  # type: ignore

                        tmp = target.with_suffix(".tmp")

                        async def _synth() -> None:
                            comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                            await comm.save(str(tmp))

                        asyncio.run(_synth())
                        if tmp.exists() and tmp.stat().st_size > 0:
                            os.replace(tmp, target)
                            prune_audio_cache()
                    except Exception:
                        pass
                    finally:
                        self._precaching.discard(key)
            except Exception:
                pass
            time.sleep(1.5)

    def stop(self) -> None:
        with self.lock:
            self.playing = False
            self.generation += 1
            proc = self.proc
            self.proc = None
        if proc and proc.poll() is None:
            try:
                proc.kill()  # Instant (<10ms) stop on Windows
            except Exception:
                pass

    def play_index(self, index: int) -> None:
        history = self._load_history()
        if not history:
            return
        clamped = max(0, min(len(history) - 1, index))
        self.current_index = clamped
        text = str(history[clamped].get("text", "")).strip()
        if not text:
            return

        self.stop()
        with self.lock:
            self.playing = True
            self.generation += 1
            gen = self.generation

        threading.Thread(target=self._speak_worker, args=(text, gen), daemon=True).start()

    def toggle_play_stop(self) -> None:
        with self.lock:
            is_playing = self.playing
        if is_playing:
            self.stop()
            return
        history = self._load_history()
        self._sync_newest(history)
        self.play_index(self.current_index)

    def step_older(self) -> None:
        history = self._load_history()
        if not history:
            return
        self._sync_newest(history)
        self.play_index(self.current_index + 1)

    def step_newer(self) -> None:
        history = self._load_history()
        if not history:
            return
        self._sync_newest(history)
        self.play_index(self.current_index - 1)

    def speak_briefing(self) -> None:
        text = build_briefing_text()
        self.stop()
        with self.lock:
            self.playing = True
            self.generation += 1
            gen = self.generation
        threading.Thread(target=self._speak_worker, args=(text, gen), daemon=True).start()

    def _speak_worker(self, text: str, gen: int) -> None:
        creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        cached = audio_cache_path(text)
        try:
            if cached.exists() and cached.stat().st_size > 0:
                # Instant playback from pre-cached MP3 (<50ms)
                with self.lock:
                    if not self.playing or self.generation != gen:
                        return
                    proc = subprocess.Popen(
                        [
                            "ffplay",
                            "-nodisp",
                            "-autoexit",
                            "-loglevel",
                            "quiet",
                            "-fflags",
                            "nobuffer",
                            str(cached),
                        ],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        creationflags=creationflags,
                    )
                    self.proc = proc
                proc.wait()
                return

            # Stream directly from edge-tts into ffplay stdin (~0.3s start) + save to cache
            import edge_tts  # type: ignore

            with self.lock:
                if not self.playing or self.generation != gen:
                    return
                proc = subprocess.Popen(
                    [
                        "ffplay",
                        "-nodisp",
                        "-autoexit",
                        "-loglevel",
                        "quiet",
                        "-fflags",
                        "nobuffer",
                        "-flags",
                        "low_delay",
                        "-i",
                        "pipe:0",
                    ],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=creationflags,
                )
                self.proc = proc

            chunks: list[bytes] = []

            async def _stream() -> None:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                async for item in comm.stream():
                    with self.lock:
                        if not self.playing or self.generation != gen:
                            break
                    if item["type"] == "audio" and proc.stdin:
                        data = item["data"]
                        chunks.append(data)
                        try:
                            proc.stdin.write(data)
                            proc.stdin.flush()
                        except BrokenPipeError:
                            break

            asyncio.run(_stream())
            if proc.stdin:
                try:
                    proc.stdin.close()
                except Exception:
                    pass
            proc.wait()

            # Save streamed audio to cache if it completed cleanly
            if chunks:
                with self.lock:
                    completed = self.generation == gen
                if completed:
                    tmp = cached.with_suffix(".tmp")
                    tmp.write_bytes(b"".join(chunks))
                    os.replace(tmp, cached)
                    prune_audio_cache()
        except Exception:
            with self.lock:
                if not self.playing or self.generation != gen:
                    return
            safe = text.replace("'", "''")
            ps = (
                "Add-Type -AssemblyName System.Speech; "
                "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                f"$s.Speak('{safe}')"
            )
            proc = subprocess.Popen(
                ["powershell", "-NoProfile", "-Command", ps],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=creationflags,
            )
            with self.lock:
                self.proc = proc
            proc.wait()
        finally:
            with self.lock:
                if self.generation == gen:
                    self.playing = False
                    self.proc = None


def main() -> None:
    import sys

    if "--test-briefing" in sys.argv[1:]:
        print(build_briefing_text())
        return

    user32 = ctypes.windll.user32
    mods = MOD_CONTROL | MOD_ALT | MOD_NOREPEAT
    if not user32.RegisterHotKey(None, HOTKEY_PLAY_STOP, mods, VK_SPACE):
        raise SystemExit("Failed to register Ctrl+Alt+Space")
    user32.RegisterHotKey(None, HOTKEY_PREV, mods, VK_LEFT)
    user32.RegisterHotKey(None, HOTKEY_NEXT, mods, VK_RIGHT)
    user32.RegisterHotKey(None, HOTKEY_BRIEFING, mods, VK_B)

    player = HotkeyVoicePlayer()
    print(
        "[agy-voice-hotkey] Ready — Ctrl+Alt+Space (play/stop), Ctrl+Alt+Left/Right (history), Ctrl+Alt+B (briefing).",
        flush=True,
    )

    msg = wintypes.MSG()
    try:
        while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) != 0:
            if msg.message == WM_HOTKEY:
                if msg.wParam == HOTKEY_PLAY_STOP:
                    player.toggle_play_stop()
                elif msg.wParam == HOTKEY_PREV:
                    player.step_older()
                elif msg.wParam == HOTKEY_NEXT:
                    player.step_newer()
                elif msg.wParam == HOTKEY_BRIEFING:
                    player.speak_briefing()
            user32.TranslateMessage(ctypes.byref(msg))
            user32.DispatchMessageW(ctypes.byref(msg))
    finally:
        player.stop()
        user32.UnregisterHotKey(None, HOTKEY_PLAY_STOP)
        user32.UnregisterHotKey(None, HOTKEY_PREV)
        user32.UnregisterHotKey(None, HOTKEY_NEXT)
        user32.UnregisterHotKey(None, HOTKEY_BRIEFING)


if __name__ == "__main__":
    main()
