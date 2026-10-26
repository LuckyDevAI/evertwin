# openvoice — servizio GPU serverless open-source per Gemello AGI (XTTS-v2)
#
# Deploy (dal tuo PC):
#   pip install modal
#   modal token set --token-id ak-... --token-secret as-...
#   modal deploy scripts/openvoice/modal_app.py
#
# Il Secret Modal "openvoice" deve contenere OPENVOICE_API_KEY (stesso valore
# salvato in Lovable). Ogni chiamata a /tts deve avere
#   Authorization: Bearer <OPENVOICE_API_KEY>
#
# Licenza modello: Coqui Public Model License (non commerciale) — verificare
# prima dell'uso in produzione.

import hmac
import os

import modal

app = modal.App("openvoice")

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg")
    .pip_install(
        "coqui-tts==0.24.2",
        "transformers<4.50",
        "torch==2.4.1",
        "torchaudio==2.4.1",
        "fastapi[standard]",
    )
    .env({"COQUI_TOS_AGREED": "1", "TTS_HOME": "/models"})
)

try:
    from fastapi import Header
except ImportError:  # sul PC serve: pip install fastapi
    def Header(default=None):
        return default

model_volume = modal.Volume.from_name("openvoice-models", create_if_missing=True)
MAX_TEXT = 800


@app.cls(
    gpu="T4",
    image=image,
    volumes={"/models": model_volume},
    scaledown_window=300,
    timeout=120,
)
@modal.concurrent(max_inputs=2)
class OpenVoice:
    @modal.enter()
    def load(self):
        from TTS.api import TTS

        self.tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cuda")
        model_volume.commit()

    @modal.method()
    def synthesize(self, text: str, reference_url: str | None, language: str) -> bytes:
        import tempfile
        import urllib.request

        speaker_wav = None
        if reference_url and reference_url.startswith("https://"):
            ref = tempfile.NamedTemporaryFile(suffix=".audio", delete=False)
            urllib.request.urlretrieve(reference_url, ref.name)
            speaker_wav = ref.name

        out = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
        kwargs = {"text": text, "file_path": out.name, "language": language}
        if speaker_wav:
            kwargs["speaker_wav"] = speaker_wav
        else:
            kwargs["speaker"] = "Damien Black"
        self.tts.tts_to_file(**kwargs)
        with open(out.name, "rb") as f:
            return f.read()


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
    language = str(body.get("language") or "it")[:5]
    reference_url = body.get("reference_url")
    if reference_url is not None and not isinstance(reference_url, str):
        raise HTTPException(status_code=400, detail="invalid reference_url")

    audio = OpenVoice().synthesize.remote(text, reference_url, language)
    return Response(content=audio, media_type="audio/wav")
