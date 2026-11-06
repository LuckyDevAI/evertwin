"""Exercise the generated CocoaPods copy function without Mac tools or credentials."""
import importlib.util
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
COPY_SCRIPT = '''#!/bin/bash
set -euo pipefail
copy_dir()
{
  local source="$1"
  local destination="$2"

  rsync --delete -av "${source}"/* "${destination}"
}
copy_dir "$SOURCE" "$DESTINATION"
'''


class FrameworkCopyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "source"
        self.destination = self.root / "shared OneSignalCore"
        self.source.mkdir()
        (self.source / "framework").touch()
        self.destination.mkdir()
        self.bin = self.root / "bin"
        self.bin.mkdir()
        # A shared destination rejects concurrent writers just like the failing
        # rsync staging operation. The first copy holds it until released.
        fake_rsync = self.bin / "rsync"
        fake_rsync.write_text('''#!/usr/bin/env python3
import os, pathlib, sys, time
root = pathlib.Path(os.environ['FIXTURE'])
destination = pathlib.Path(sys.argv[-1])
try:
    (destination / '.active').mkdir()
except FileExistsError:
    print('rsync: error: renameat: No such file or directory', file=sys.stderr)
    sys.exit(23)
try:
    if os.environ.get('FIRST') == 'yes':
        (root / 'started').touch()
        deadline = time.monotonic() + 5
        while not (root / 'release').exists():
            if time.monotonic() > deadline:
                sys.exit(24)
            time.sleep(0.01)
    sys.exit(int(os.environ.get('COPY_EXIT', '0')))
finally:
    (destination / '.active').rmdir()
''')
        fake_rsync.chmod(0o755)
        # Signal the attempted second writer deterministically, even when it
        # correctly waits for the destination lock before calling rsync.
        fake_mkdir = self.bin / "mkdir"
        fake_mkdir.write_text('''#!/bin/bash
if [[ "${FIRST:-}" != yes ]]; then touch "$FIXTURE/second-attempt"; fi
exec /bin/mkdir "$@"
''')
        fake_mkdir.chmod(0o755)
        self.env = {**os.environ, "PATH": f"{self.bin}:{os.environ['PATH']}",
                    "FIXTURE": str(self.root), "SOURCE": str(self.source),
                    "DESTINATION": str(self.destination)}

    def module(self):
        spec = importlib.util.spec_from_file_location(
            "framework_copy_locks", ROOT / "scripts/ios/lock_xcframework_copies.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    def run_pair(self, text):
        script = self.root / "copy.sh"
        script.write_text(text)
        first = subprocess.Popen(["bash", str(script)], env={**self.env, "FIRST": "yes"},
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(lambda: first.poll() is None and first.kill())
        self.wait_for(self.root / "started")
        second = subprocess.Popen(["bash", str(script)], env=self.env,
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(lambda: second.poll() is None and second.kill())
        # With no lock, the second writer exits with the observed rsync error.
        # With a lock, the intercepted mkdir proves it has attempted entry.
        import time
        deadline = time.monotonic() + 5
        while second.poll() is None and not (self.root / "second-attempt").exists():
            if time.monotonic() > deadline:
                self.fail("Second writer did not attempt copying")
            time.sleep(0.01)
        (self.root / "release").touch()
        first_output = first.communicate(timeout=10)
        second_output = second.communicate(timeout=10)
        return first.returncode, second.returncode, first_output, second_output

    def wait_for(self, path):
        import time
        deadline = time.monotonic() + 5
        while not path.exists():
            if time.monotonic() > deadline:
                self.fail(f"Fixture did not reach {path.name}")
            time.sleep(0.01)

    def test_reproduces_unprotected_shared_destination_failure(self):
        first, second, _, output = self.run_pair(COPY_SCRIPT)
        self.assertEqual(first, 0)
        self.assertEqual(second, 23)
        self.assertIn("renameat: No such file or directory", output[1])

    def test_two_protected_writers_both_complete(self):
        protected = self.module().protect_script(COPY_SCRIPT)
        first, second, _, _ = self.run_pair(protected)
        self.assertEqual((first, second), (0, 0))
        self.assertFalse(Path(str(self.destination) + ".evertwin-copy-lock").exists())

    def test_preserves_rsync_failure_and_releases_owned_lock(self):
        script = self.root / "copy.sh"
        script.write_text(self.module().protect_script(COPY_SCRIPT))
        result = subprocess.run(["bash", str(script)], env={**self.env, "COPY_EXIT": "23"},
                                capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 23)
        self.assertFalse(Path(str(self.destination) + ".evertwin-copy-lock").exists())

    def test_second_sync_does_not_add_another_lock(self):
        module = self.module()
        once = module.protect_script(COPY_SCRIPT)
        self.assertEqual(module.protect_script(once), once)

    def test_refuses_unknown_generated_script_layout(self):
        with self.assertRaises(ValueError):
            self.module().protect_script("#!/bin/bash\nrsync from to\n")

    def test_existing_lock_times_out_without_removing_another_writers_lock(self):
        protected = self.module().protect_script(COPY_SCRIPT)
        # Shorten only the fixture deadline; production allows 120 seconds.
        script = self.root / "copy.sh"
        script.write_text(protected.replace("SECONDS + 120", "SECONDS + 1"))
        lock = Path(str(self.destination) + ".evertwin-copy-lock")
        lock.mkdir()
        result = subprocess.run(["bash", str(script)], env=self.env,
                                capture_output=True, text=True, timeout=5)
        self.assertEqual(result.returncode, 1)
        self.assertIn("copy lock unavailable", result.stderr)
        self.assertTrue(lock.exists())

    def test_refuses_all_changes_if_one_writer_has_unknown_layout(self):
        module = self.module()
        folder = self.root / "OneSignalXCFramework"
        folder.mkdir()
        valid = folder / "app-xcframeworks.sh"
        valid.write_text(COPY_SCRIPT)
        (folder / "extension-xcframeworks.sh").write_text("unknown template")
        with self.assertRaises(ValueError):
            module.patch_support_files(self.root)
        self.assertEqual(valid.read_text(), COPY_SCRIPT)

    def test_patches_all_onesignal_writers_but_no_other_pods(self):
        module = self.module()
        scripts = []
        for name in ["OneSignalXCFramework-App", "OneSignalXCFramework-Extension", "OtherPod"]:
            folder = self.root / name
            folder.mkdir()
            script = folder / f"{name}-xcframeworks.sh"
            script.write_text(COPY_SCRIPT)
            script.chmod(0o755)
            scripts.append(script)
        self.assertEqual(module.patch_support_files(self.root), 2)
        for script in scripts[:2]:
            self.assertEqual(script.read_text(), module.protect_script(COPY_SCRIPT))
            self.assertEqual(script.stat().st_mode & 0o777, 0o755)
        self.assertEqual(scripts[2].read_text(), COPY_SCRIPT)


if __name__ == "__main__":
    unittest.main()