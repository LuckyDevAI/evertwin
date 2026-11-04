# openvoice — servizio GPU serverless open-source per Gemello AGI (F5-TTS)
#
# Deploy (dal tuo PC):
#   pip install modal fastapi
#   modal token set --token-id ak-... --token-secret as-...
#   modal deploy scripts/openvoice/modal_app.py
#
# Il Secret Modal "openvoice" deve contenere OPENVOICE_API_KEY (stesso valore
# salvato in Lovable). Ogni chiamata a /tts deve avere
#   Authorization: Bearer <OPENVOICE_API_KEY>
#
# Licenze: codice F5-TTS MIT; i pesi ufficiali sono CC-BY-NC-4.0 (dataset
# Emilia). Verificare la licenza del checkpoint scelto prima dell'uso
# commerciale. Checkpoint personalizzato (es. fine-tune italiano) impostabile
# con le variabili F5_CKPT_FILE / F5_VOCAB_FILE (percorsi hf://... o locali).

import hmac
import os
import threading

import modal

app = modal.App("openvoice")

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "git")
    .pip_install(
        "pyarrow<18",
        # torchaudio >= 2.9 richiede torchcodec per leggere l'audio: restiamo su 2.8.
        "torch==2.8.0",
        "torchaudio==2.8.0",
        "f5-tts==1.1.7",
        "fastapi[standard]",
    )
    .env({"HF_HOME": "/models/hf"})
)

try:
    from fastapi import Header
except ImportError:  # sul PC serve: pip install fastapi
    def Header(default=None):
        return default

model_volume = modal.Volume.from_name("openvoice-models", create_if_missing=True)
MAX_TEXT = 800


@app.cls(
    gpu=["L4", "A10G", "T4"],  # fallback se le L4 sono esaurite
    image=image,
    volumes={"/models": model_volume},
    scaledown_window=300,
    timeout=180,
)
# F5-TTS 1.1.7 keeps length-dependent DiT text caches on the model instance.
# Requests must not share that instance concurrently; separate containers scale.
@modal.concurrent(max_inputs=1)
class OpenVoice:
    @modal.enter()
    def load(self):
        from cached_path import cached_path
        from f5_tts.api import F5TTS

        ckpt = os.environ.get("F5_CKPT_FILE") or ""
        vocab = os.environ.get("F5_VOCAB_FILE") or ""
        kwargs = {"model": "F5TTS_v1_Base", "device": "cuda"}
        if ckpt:
            kwargs["ckpt_file"] = str(cached_path(ckpt))
        if vocab:
            kwargs["vocab_file"] = str(cached_path(vocab))
        self.tts = F5TTS(**kwargs)
        self.inference_lock = threading.Lock()

        from importlib.resources import files

        self.default_ref = str(files("f5_tts").joinpath("infer/examples/basic/basic_ref_en.wav"))
        self.default_ref_text = "Some call me nature, others call me mother nature."
        model_volume.commit()

    @modal.method()
    def synthesize(self, text: str, reference_url: str | None, reference_text: str) -> bytes:
        from pathlib import Path
        import subprocess
        import tempfile
        import urllib.request

        with tempfile.TemporaryDirectory(prefix="openvoice-") as directory:
            ref_file, ref_text = self.default_ref, self.default_ref_text
            if reference_url and reference_url.startswith("https://"):
                ref = str(Path(directory) / "reference.audio")
                urllib.request.urlretrieve(reference_url, ref)
                # Converte qualsiasi formato (webm, m4a, mp3) in WAV mono 24 kHz.
                wav = str(Path(directory) / "reference.wav")
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", ref, "-ac", "1", "-ar", "24000", "-t", "12", wav], check=True)
                ref_file = wav
                # F5TTS.infer already preprocesses and transcribes the actual clip
                # when this is blank. Never substitute the generated speech text.
                ref_text = reference_text

            out = str(Path(directory) / "speech.wav")
            # Protect the whole inference, including ASR, seeds and DiT caches.
            # A failed upstream sample leaves caches behind unless cleared here.
            with self.inference_lock:
                transformer = self.tts.ema_model.transformer
                transformer.clear_cache()
                try:
                    self.tts.infer(
                        ref_file=ref_file,
                        ref_text=ref_text,
                        gen_text=text,
                        file_wave=out,
                        remove_silence=True,
                    )
                    return Path(out).read_bytes()
                finally:
                    transformer.clear_cache()


def _authorized(header: str | None) -> bool:
    expected = os.environ.get("OPENVOICE_API_KEY") or ""
    if not expected or not header or not header.startswith("Bearer "):
        return False
    return hmac.compare_digest(header[7:].encode(), expected.encode())


@app.function(image=image, secrets=[modal.Secret.from_name("openvoice")])
@modal.fastapi_endpoint(method="POST", label="openvoice-tts")
def tts(body: dict, authorization: str | None = Header(default=None)):
    from fastapi import HTTPException
    from fastapi.responses import Response

    if not _authorized(authorization):
        raise HTTPException(status_code=401, detail="unauthorized")

    text = str(body.get("text") or "").strip()[:MAX_TEXT]
    if not text:
        raise HTTPException(status_code=400, detail="text is required")
    reference_url = body.get("reference_url")
    if reference_url is not None and not isinstance(reference_url, str):
        raise HTTPException(status_code=400, detail="invalid reference_url")
    reference_text = str(body.get("reference_text") or "")[:500]

    audio = OpenVoice().synthesize.remote(text, reference_url, reference_text)
    return Response(content=audio, media_type="audio/wav")
