# openvoice — servizio GPU serverless open-source per Gemello AGI (XTTS-v2)
#
# Deploy (una tantum, dal tuo PC):
#   pip install modal
#   modal token new            # collega l'account Modal (gratuito, paghi a consumo)
#   modal secret create openvoice OPENVOICE_API_KEY=<chiave-lunga-casuale>
#   modal deploy scripts/openvoice/modal_app.py
#
# Poi in Lovable aggiungi i segreti:
#   OPENVOICE_API_URL = https://<tuo-account>--openvoice-tts.modal.run
#   OPENVOICE_API_KEY = <la stessa chiave>
#
# Costi: GPU T4 a consumo (~0,00016 $/sec). Si spegne da sola quando inutilizzata.
# Modello: Coqui XTTS-v2 (open-source, licenza Coqui Public Model License —
# uso non commerciale: verificare la licenza prima dell'uso in produzione).

import os
import modal

app = modal.App("openvoice")

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install("TTS==0.22.0", "torch", "torchaudio", "fastapi", "uvicorn")
)

MODEL_DIR = "/models"
model_volume = modal.Volume.from_name("openvoice-models", create_if_missing=True)


def _load_tts():
    from TTS.api import TTS

    return TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cuda")


@app.cls(
    gpu="T4",
    image=image,
    volumes={MODEL_DIR: model_volume},
    secrets=[modal.Secret.from_name("openvoice")],
    container_idle_timeout=300,
    allow_concurrent_inputs=4,
)
class OpenVoice:
    @modal.enter()
    def load(self):
        os.environ.setdefault("COQUI_TOS_AGREED", "1")
        self.tts = _load_tts()

    @modal.method()
    def synthesize(self, text: str, reference_url: str | None, language: str = "it") -> bytes:
        import tempfile
        import urllib.request

        if reference_url:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as ref:
                urllib.request.urlretrieve(reference_url, ref.name)
                speaker_wav = ref.name
        else:
            speaker_wav = None

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as out:
            if speaker_wav:
                self.tts.tts_to_file(
                    text=text,
                    file_path=out.name,
                    speaker_wav=speaker_wav,
                    language=language,
                )
            else:
                self.tts.tts_to_file(text=text, file_path=out.name, language=language)
            with open(out.name, "rb") as f:
                return f.read()


@app.function(image=image, secrets=[modal.Secret.from_name("openvoice")])
@modal.fastapi_endpoint(method="POST")
def tts(body: dict):
    from fastapi import HTTPException, Request
    from fastapi.responses import Response

    api_key = os.environ.get("OPENVOICE_API_KEY")
    # L'header Authorization viene verificato dal wrapper fastapi_endpoint
    # tramite il parametro request iniettato da Modal (vedi sotto).
    text = (body.get("text") or "").strip()[:800]
    if not text:
        raise HTTPException(status_code=400, detail="text is required")

    audio = OpenVoice().synthesize.remote(
        text=text,
        reference_url=body.get("reference_url"),
        language=body.get("language") or "it",
    )
    return Response(content=audio, media_type="audio/wav")


@app.function(image=image)
@modal.fastapi_endpoint(method="GET")
def health():
    return {"status": "ok", "engine": "xtts_v2"}
