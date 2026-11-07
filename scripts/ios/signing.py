"""Ephemeral GitHub signing setup. Never logs profile contents or credentials."""
import base64
import datetime
import json
import os
import plistlib
import secrets
import subprocess
import sys
from pathlib import Path

TEAM = "HU4W662PZQ"
BUNDLE = "com.lucadev3ai.gemellodigitale"
EXTENSION = BUNDLE + ".OneSignalNotificationServiceExtension"
GROUP = "group." + BUNDLE + ".onesignal"


def validate_profile(profile, bundle, app=False):
    if profile.get("TeamIdentifier") != [TEAM]:
        raise ValueError("Il profilo non appartiene al Team Apple previsto.")
    expiry = profile.get("ExpirationDate")
    if not expiry or expiry <= datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):
        raise ValueError("Il profilo Apple è scaduto.")
    ent = profile.get("Entitlements", {})
    if ent.get("application-identifier") != TEAM + "." + bundle:
        raise ValueError("Il profilo non corrisponde all'identità prevista.")
    if ent.get("get-task-allow") or profile.get("ProvisionedDevices") or profile.get("ProvisionsAllDevices"):
        raise ValueError("Serve un profilo App Store Connect, non sviluppo o Ad Hoc.")
    if GROUP not in ent.get("com.apple.security.application-groups", []):
        raise ValueError("Abilita il gruppo OneSignal nel profilo Apple.")
    if app:
        if ent.get("aps-environment") != "production":
            raise ValueError("Abilita le notifiche push nel profilo Apple.")
        if not ent.get("com.apple.developer.associated-domains"):
            raise ValueError("Abilita Associated Domains nel profilo Apple.")
        if "Default" not in ent.get("com.apple.developer.applesignin", []):
            raise ValueError("Abilita Sign in with Apple nel profilo Apple.")
    return profile["UUID"]


def decode_secret(name, value):
    """Decode a Base64 secret, tolerating line breaks, spaces and a BOM from Windows copy/paste."""
    cleaned = "".join(value.replace("\ufeff", "").split())
    try:
        data = base64.b64decode(cleaned, validate=True)
    except ValueError:
        raise ValueError("Il segreto " + name + " non è un testo Base64 valido: rigeneralo e incollalo di nuovo.") from None
    if not data:
        raise ValueError("Il segreto " + name + " è vuoto.")
    return data


def run(*args, capture=False):
    result = subprocess.run(args, capture_output=True, check=False)
    if result.returncode:
        # security tools may echo certificate metadata; keep errors private.
        raise RuntimeError("Operazione di firma Apple non riuscita; controlla certificato, password e profili.")
    return result.stdout if capture else None


def prepare():
    directory = Path(os.environ["IOS_SIGNING_DIR"])
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(directory, 0o700)
    required = ["IOS_CERTIFICATE_P12_BASE64", "IOS_CERTIFICATE_PASSWORD", "IOS_APP_PROFILE_BASE64",
                "IOS_EXTENSION_PROFILE_BASE64", "ASC_KEY_ID", "ASC_ISSUER_ID", "ASC_PRIVATE_KEY_BASE64"]
    if any(not os.environ.get(name) for name in required):
        raise ValueError("Mancano i segreti Apple: aggiungili nell'ambiente GitHub ios-release.")
    for name in ("ASC_KEY_ID", "ASC_ISSUER_ID"):
        if not all(char.isalnum() or char == "-" for char in os.environ[name]):
            raise ValueError("Identificativo della chiave Apple non valido.")
    files = {
        "certificate.p12": "IOS_CERTIFICATE_P12_BASE64",
        "app.mobileprovision": "IOS_APP_PROFILE_BASE64",
        "extension.mobileprovision": "IOS_EXTENSION_PROFILE_BASE64",
        "api-key.p8": "ASC_PRIVATE_KEY_BASE64",
    }
    for file, name in files.items():
        path = directory / file
        path.write_bytes(decode_secret(name, os.environ[name]))
        path.chmod(0o600)
    uuids = []
    certificates = []
    profiles_dir = Path.home() / "Library/MobileDevice/Provisioning Profiles"
    profiles_dir.mkdir(parents=True, exist_ok=True)
    for file, bundle, is_app in [("app.mobileprovision", BUNDLE, True), ("extension.mobileprovision", EXTENSION, False)]:
        data = run("security", "cms", "-D", "-i", str(directory / file), capture=True)
        profile = plistlib.loads(data)
        uuid = validate_profile(profile, bundle, is_app)
        uuids.append(uuid)
        certificates.append(set(profile.get("DeveloperCertificates", [])))
        (profiles_dir / (uuid + ".mobileprovision")).write_bytes((directory / file).read_bytes())
        (directory / "profile-uuids.json").write_text(json.dumps(uuids))
    keychain = str(directory / "signing.keychain-db")
    password = secrets.token_urlsafe(32)
    run("security", "create-keychain", "-p", password, keychain)
    run("security", "set-keychain-settings", "-lut", "21600", keychain)
    run("security", "unlock-keychain", "-p", password, keychain)
    run("security", "import", str(directory / "certificate.p12"), "-P", os.environ["IOS_CERTIFICATE_PASSWORD"],
        "-t", "cert", "-f", "pkcs12", "-k", keychain, "-T", "/usr/bin/codesign", "-T", "/usr/bin/security")
    run("security", "set-key-partition-list", "-S", "apple-tool:,apple:", "-s", "-k", password, keychain)
    run("security", "list-keychains", "-d", "user", "-s", keychain, str(Path.home() / "Library/Keychains/login.keychain-db"))
    imported = run("security", "find-certificate", "-a", "-p", keychain, capture=True).decode()
    import re
    imported_der = {base64.b64decode(value) for value in re.findall(
        r"-----BEGIN CERTIFICATE-----\s*(.*?)\s*-----END CERTIFICATE-----", imported, re.S)}
    if not all(imported_der & available for available in certificates):
        raise ValueError("Il certificato non corrisponde a entrambi i profili Apple.")
    (directory / "signing.json").write_text(json.dumps({"appProfile": uuids[0], "extensionProfile": uuids[1]}))
    export = {
        "method": "app-store-connect", "destination": "export", "teamID": TEAM,
        "signingStyle": "manual", "signingCertificate": "Apple Distribution",
        "provisioningProfiles": {BUNDLE: uuids[0], EXTENSION: uuids[1]},
        "manageAppVersionAndBuildNumber": False,
    }
    (directory / "ExportOptions.plist").write_bytes(plistlib.dumps(export))
    print("Certificato e profili Apple verificati senza mostrare dati privati.")


def upload():
    directory = Path(os.environ["IOS_SIGNING_DIR"])
    ipas = list(Path(os.environ["IOS_EXPORT_DIR"]).glob("*.ipa"))
    if len(ipas) != 1:
        raise ValueError("Pacchetto iPhone non trovato o ambiguo.")
    # altool reads the key only from this ephemeral private directory.
    keys = directory / "private_keys"
    keys.mkdir(mode=0o700, exist_ok=True)
    (keys / ("AuthKey_" + os.environ["ASC_KEY_ID"] + ".p8")).write_bytes((directory / "api-key.p8").read_bytes())
    env = {**os.environ, "API_PRIVATE_KEYS_DIR": str(keys)}
    result = subprocess.run(["xcrun", "altool", "--upload-app", "--type", "ios", "--file", str(ipas[0]),
                             "--apiKey", os.environ["ASC_KEY_ID"], "--apiIssuer", os.environ["ASC_ISSUER_ID"]],
                            capture_output=True, env=env)
    if result.returncode:
        raise RuntimeError("Invio Apple non riuscito; verifica autorizzazioni, versione e numero compilazione in App Store Connect.")
    print("Pacchetto inviato ad Apple; TestFlight richiede l'elaborazione Apple.")


def cleanup():
    directory = Path(os.environ["IOS_SIGNING_DIR"])
    uuids_path = directory / "profile-uuids.json"
    if uuids_path.exists():
        for uuid in json.loads(uuids_path.read_text()):
            (Path.home() / "Library/MobileDevice/Provisioning Profiles" / (uuid + ".mobileprovision")).unlink(missing_ok=True)
    keychain = directory / "signing.keychain-db"
    if keychain.exists():
        subprocess.run(["security", "delete-keychain", str(keychain)], capture_output=True)
    import shutil
    shutil.rmtree(directory, ignore_errors=True)


if __name__ == "__main__":
    {"prepare": prepare, "upload": upload, "cleanup": cleanup}[sys.argv[1]]()