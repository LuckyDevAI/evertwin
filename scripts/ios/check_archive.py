"""Inspect processed metadata in the actual archive before exporting to Apple."""
import os
import plistlib
from pathlib import Path

BUNDLE = "com.lucadev3ai.gemellodigitale"
GROUP = "group." + BUNDLE + ".onesignal"


def validate(root, version, number):
    app = Path(root) / "Products/Applications/App.app"
    with (app / "Info.plist").open("rb") as handle:
        info = plistlib.load(handle)
    assert info["CFBundleIdentifier"] == BUNDLE
    assert info["CFBundleShortVersionString"] == version
    assert info["CFBundleVersion"] == number
    assert info["UIRequiredDeviceCapabilities"] == ["arm64"]
    assert info["OneSignal_app_groups_key"] == GROUP
    extension = app / "PlugIns/OneSignalNotificationServiceExtension.appex"
    with (extension / "Info.plist").open("rb") as handle:
        info = plistlib.load(handle)
    assert info["CFBundleIdentifier"] == BUNDLE + ".OneSignalNotificationServiceExtension"
    assert info["CFBundleShortVersionString"] == version
    assert info["CFBundleVersion"] == number
    assert info["OneSignal_app_groups_key"] == GROUP
    assert "$(" not in info["NSExtension"]["NSExtensionPrincipalClass"]
    assert (app / "PrivacyInfo.xcprivacy").is_file()
    print("Archivio iPhone verificato: identità, versione e notifiche.")


if __name__ == "__main__":
    validate(Path(os.environ["RUNNER_TEMP"]) / "GemelloAGI.xcarchive",
             os.environ["IOS_VERSION"], os.environ["IOS_BUILD_NUMBER"])