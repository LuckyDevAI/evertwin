"""Offline validation; no credentials or Mac tools required."""
import json
import plistlib
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEAM = "HU4W662PZQ"
BUNDLE = "com.lucadev3ai.gemellodigitale"
EXTENSION = BUNDLE + ".OneSignalNotificationServiceExtension"
GROUP = "group." + BUNDLE + ".onesignal"


def read_plist(path):
    with (ROOT / path).open("rb") as handle:
        return plistlib.load(handle)


def validate():
    app = read_plist("ios/App/App/App.entitlements")
    assert app["com.apple.developer.associated-domains"] == [
        "webcredentials:gemellodigitale.io", "applinks:gemellodigitale.io"
    ]
    assert app["aps-environment"] == "production"
    assert app["com.apple.developer.applesignin"] == ["Default"]
    assert app["com.apple.security.application-groups"] == [GROUP]
    extension = read_plist("ios/App/OneSignalNotificationServiceExtension/OneSignalNotificationServiceExtension.entitlements")
    assert extension["com.apple.security.application-groups"] == [GROUP]
    extension_info = read_plist("ios/App/OneSignalNotificationServiceExtension/Info.plist")
    assert extension_info["OneSignal_app_groups_key"] == GROUP
    assert extension_info["NSExtension"]["NSExtensionPrincipalClass"] == "$(PRODUCT_MODULE_NAME).NotificationService"
    info = read_plist("ios/App/App/Info.plist")
    assert info["UIRequiredDeviceCapabilities"] == ["arm64"]
    assert info["UIBackgroundModes"] == ["remote-notification"]
    assert info["OneSignal_app_groups_key"] == GROUP
    privacy = read_plist("ios/App/App/PrivacyInfo.xcprivacy")
    assert privacy["NSPrivacyAccessedAPITypes"] == [{
        "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryUserDefaults",
        "NSPrivacyAccessedAPITypeReasons": ["CA92.1"]
    }]
    aasa = json.loads((ROOT / "public/.well-known/apple-app-site-association").read_text())
    assert aasa["webcredentials"]["apps"] == [TEAM + "." + BUNDLE]
    js = """
      const p = require('xcode').project('ios/App/App.xcodeproj/project.pbxproj');
      p.parseSync(); console.log(JSON.stringify(p.hash.project.objects));
    """
    objects = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
    clean = lambda value: str(value).strip('"')
    targets = {clean(value["name"]): (key, value) for key, value in objects["PBXNativeTarget"].items()
               if not key.endswith("_comment")}
    assert set(targets) == {"App", "OneSignalNotificationServiceExtension"}
    for name, bundle in [("App", BUNDLE), ("OneSignalNotificationServiceExtension", EXTENSION)]:
        _, target = targets[name]
        configs = objects["XCConfigurationList"][target["buildConfigurationList"]]["buildConfigurations"]
        for config in configs:
            settings = objects["XCBuildConfiguration"][config["value"]]["buildSettings"]
            assert clean(settings["PRODUCT_BUNDLE_IDENTIFIER"]) == bundle
            assert clean(settings["DEVELOPMENT_TEAM"]) == TEAM
        if name == "App":
            resources = [objects["PBXResourcesBuildPhase"][phase["value"]] for phase in target["buildPhases"]
                         if phase["value"] in objects["PBXResourcesBuildPhase"]]
            assert any("PrivacyInfo.xcprivacy" in item["comment"] for phase in resources for item in phase["files"])
            assert len(target["dependencies"]) == 1
            dependency = objects["PBXTargetDependency"][target["dependencies"][0]["value"]]
            assert dependency["target"] == targets["OneSignalNotificationServiceExtension"][0]
            embed = [objects["PBXCopyFilesBuildPhase"][phase["value"]] for phase in target["buildPhases"]
                     if phase["value"] in objects.get("PBXCopyFilesBuildPhase", {})]
            assert any(any("OneSignalNotificationServiceExtension" in item["comment"] for item in phase["files"]) for phase in embed)
    print("Verifica iOS superata: identità, domini, notifiche e dichiarazione privacy.")


if __name__ == "__main__":
    validate()