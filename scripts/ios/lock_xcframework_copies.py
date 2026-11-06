"""Guard OneSignal's shared CocoaPods staging destinations after pod integration."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MARKER = "# evertwin: serialize shared XCFramework destination copies v1"
COPY_FUNCTION = re.compile(r"^copy_dir\(\)\n[\{(]\n(?P<body>.*?)^[\})]\n", re.MULTILINE | re.DOTALL)


def protect_script(text):
    match = COPY_FUNCTION.search(text)
    if match is None or len(COPY_FUNCTION.findall(text)) != 1:
        raise ValueError("Struttura copy_dir CocoaPods inattesa: copia OneSignal non protetta.")
    body = match.group("body")
    if MARKER in body:
        if "local lock_dir=\"${destination}.evertwin-copy-lock\"" not in body:
            raise ValueError("Protezione OneSignal incompleta.")
        return text
    source = '  local source="$1"\n'
    destination = '  local destination="$2"\n'
    if source not in body or destination not in body or not re.search(r"^  rsync ", body, re.MULTILINE):
        raise ValueError("Formato rsync CocoaPods cambiato: controllare la copia OneSignal.")
    # A subshell scopes the exit trap to this copy. Every generated OneSignal
    # writer uses the same atomic lock for the same actual destination, even
    # when CocoaPods generated separate app and service-extension pod targets.
    guarded = '''copy_dir()
(
  local source="$1"
  local destination="$2"
  ''' + MARKER + '''
  local lock_dir="${destination}.evertwin-copy-lock"
  local deadline=$((SECONDS + 120))
  local owns_lock=0
  trap 'if [[ "$owns_lock" == 1 ]]; then rmdir "$lock_dir"; fi' EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM
  while ! mkdir "$lock_dir" 2>/dev/null; do
    if (( SECONDS >= deadline )); then
      echo "error: OneSignal XCFramework copy lock unavailable: $destination" >&2
      exit 1
    fi
    sleep 0.1
  done
  owns_lock=1
''' + body.replace(source, "", 1).replace(destination, "", 1) + ")\n"
    return text[:match.start()] + guarded + text[match.end():]


def patch_support_files(support_dir):
    scripts = sorted(support_dir.glob("OneSignal*/**/*-xcframeworks.sh"))
    if not scripts:
        raise ValueError("Nessuno script XCFramework OneSignal trovato dopo CocoaPods.")
    # Validate every writer before changing any file. Never half-protect a
    # shared destination if a future CocoaPods version changes the template.
    updates = [(path, protect_script(path.read_text())) for path in scripts]
    for path, protected in updates:
        path.write_text(protected)
    return len(updates)


if __name__ == "__main__":
    count = patch_support_files(ROOT / "ios/App/Pods/Target Support Files")
    print(f"Copia XCFramework OneSignal protetta: {count} script.")