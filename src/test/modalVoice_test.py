"""Regression tests execute the Modal method and F5-TTS cache logic without a GPU."""

import ast
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import threading
import unittest
from types import SimpleNamespace


ROOT = Path(__file__).resolve().parents[2]


def modal_method():
    tree = ast.parse((ROOT / "scripts/openvoice/modal_app.py").read_text())
    cls = next(node for node in tree.body if isinstance(node, ast.ClassDef) and node.name == "OpenVoice")
    method = next(node for node in cls.body if isinstance(node, ast.FunctionDef) and node.name == "synthesize")
    method.decorator_list = []
    namespace = {"threading": threading}
    exec(compile(ast.Module(body=[method], type_ignores=[]), "modal_app.py", "exec"), namespace)
    return namespace["synthesize"]


class TransformerFixture:
    """F5-TTS 1.1.7 DiT caches text by instance, not by input or sequence length."""

    def __init__(self):
        self.text_cond = None
        self.text_uncond = None

    def clear_cache(self):
        self.text_cond = self.text_uncond = None

    def step(self, length):
        if self.text_cond is None:
            self.text_cond = length
        if self.text_cond != length:
            raise RuntimeError(
                f"Sizes of tensors must match except in dimension 2. "
                f"Expected size {length} but got size {self.text_cond}"
            )


class ModelFixture:
    def __init__(self):
        self.ema_model = SimpleNamespace(transformer=TransformerFixture())
        self.first_started = threading.Event()
        self.second_started = threading.Event()
        self.references = []
        self.fail = False

    def infer(self, *, ref_file, ref_text, gen_text, file_wave, **kwargs):
        self.references.append((ref_file, ref_text))
        transformer = self.ema_model.transformer
        length = 774 if gen_text == "Prima frase" else 876
        transformer.step(length)
        if self.fail:
            raise RuntimeError("provider failed mid-inference")
        if gen_text == "Prima frase":
            self.first_started.set()
            self.second_started.wait(0.15)
        else:
            self.second_started.set()
        transformer.step(length)
        transformer.clear_cache()  # Upstream clears only after successful odeint.
        Path(file_wave).write_bytes(b"RIFF-audio-fixture")


class ModalVoiceTests(unittest.TestCase):
    def setUp(self):
        self.synthesize = modal_method()
        self.model = ModelFixture()
        self.voice = SimpleNamespace(
            tts=self.model,
            default_ref="default.wav",
            default_ref_text="Some call me nature, others call me mother nature.",
            inference_lock=threading.Lock(),
        )

    def test_concurrent_lengths_774_and_876_do_not_share_text_cache(self):
        with ThreadPoolExecutor(max_workers=2) as executor:
            first = executor.submit(self.synthesize, self.voice, "Prima frase", None, "")
            self.assertTrue(self.model.first_started.wait(1))
            second = executor.submit(self.synthesize, self.voice, "Seconda frase", None, "")
            self.assertEqual(first.result(timeout=2), b"RIFF-audio-fixture")
            self.assertEqual(second.result(timeout=2), b"RIFF-audio-fixture")

    def test_failed_inference_clears_cache_before_the_next_request(self):
        self.model.fail = True
        with self.assertRaisesRegex(RuntimeError, "provider failed"):
            self.synthesize(self.voice, "Prima frase", None, "")
        self.assertIsNone(self.model.ema_model.transformer.text_cond)
        self.model.fail = False
        self.assertEqual(self.synthesize(self.voice, "Seconda frase", None, ""), b"RIFF-audio-fixture")

    def test_old_cached_876_frame_embedding_cannot_poison_a_774_frame_request(self):
        self.model.ema_model.transformer.text_cond = 876
        self.assertEqual(self.synthesize(self.voice, "Prima frase", None, ""), b"RIFF-audio-fixture")

    def test_missing_reference_transcript_keeps_f5_automatic_transcription(self):
        from unittest.mock import patch

        def download(_url, destination, **_kwargs):
            Path(destination).write_bytes(b"reference")

        def convert(arguments, **_kwargs):
            Path(arguments[-1]).write_bytes(b"wav")

        with patch("urllib.request.urlretrieve", side_effect=download), \
             patch("urllib.request.urlopen") as urlopen, \
             patch("subprocess.run", side_effect=convert):
            urlopen.return_value.__enter__.return_value.read.return_value = b"reference"
            self.synthesize(self.voice, "Seconda frase", "https://reference.fixture/audio", "")
        ref_file, ref_text = self.model.references[-1]
        self.assertTrue(ref_file.endswith(".wav"))
        self.assertEqual(ref_text, "")  # F5TTS.infer preprocesses/transcribes this very audio.

    def test_temporary_audio_files_are_removed_after_the_request(self):
        with tempfile.TemporaryDirectory() as directory:
            from unittest.mock import patch
            with patch("tempfile.tempdir", directory):
                self.synthesize(self.voice, "Seconda frase", None, "")
            self.assertEqual(list(Path(directory).iterdir()), [])


if __name__ == "__main__":
    unittest.main()