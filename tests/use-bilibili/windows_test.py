import runpy
import tempfile
import unittest
import wave
from pathlib import Path

detect = runpy.run_path(str(Path(__file__).resolve().parents[2] / "ai-plugins/common-tools/skills/use-bilibili/runtime/python/asr-runner.py"))["detect_windows"]


class WindowTest(unittest.TestCase):
    def test_offsets_and_tail(self):
        sizes = []

        class Detector:
            def generate(self, input, **kwargs):
                with wave.open(input) as audio:
                    sizes.append(audio.getnframes())
                return [{"value": [[0, 2000]]}]

        with tempfile.TemporaryDirectory(prefix="bili-window-") as tmp:
            path = Path(tmp) / "track.wav"
            with wave.open(str(path), "wb") as audio:
                audio.setparams((1, 2, 16000, 0, "NONE", ""))
                audio.writeframes(bytes(16000 * 9))
            self.assertEqual(detect(path, Detector(), 2), [[0, 4500]])
            self.assertEqual(sizes, [32000, 32000, 8000])
            self.assertEqual(list(path.parent.iterdir()), [path])


if __name__ == "__main__":
    unittest.main()
