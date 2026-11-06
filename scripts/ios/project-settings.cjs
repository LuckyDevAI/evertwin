// Build-time only: never imported into the website.
const fs = require('node:fs');
const xcode = require('xcode');

const projectPath = 'ios/App/App.xcodeproj/project.pbxproj';
const project = xcode.project(projectPath);
project.parseSync();

const unquote = value => String(value ?? '').replace(/^"|"$/g, '');
const objects = project.hash.project.objects;
const targets = Object.entries(objects.PBXNativeTarget)
  .filter(([key, value]) => !key.endsWith('_comment') && value.isa === 'PBXNativeTarget');

for (const [id, target] of targets) {
  const name = unquote(target.name);
  const isApp = name === 'App';
  if (!isApp && name !== 'OneSignalNotificationServiceExtension') {
    throw new Error('Unexpected iOS target; refusing to change signing.');
  }
  const list = objects.XCConfigurationList[target.buildConfigurationList];
  for (const { value } of list.buildConfigurations) {
    const config = objects.XCBuildConfiguration[value];
    const settings = config.buildSettings;
    settings.DEVELOPMENT_TEAM = 'HU4W662PZQ';
    settings.CODE_SIGN_ENTITLEMENTS = isApp
      ? 'App/App.entitlements'
      : 'OneSignalNotificationServiceExtension/OneSignalNotificationServiceExtension.entitlements';
    settings.IPHONEOS_DEPLOYMENT_TARGET = '15.0';
    settings.SWIFT_VERSION = '5.0';
    settings.MARKETING_VERSION = process.env.IOS_VERSION || '1.20.10';
    settings.CURRENT_PROJECT_VERSION = process.env.IOS_BUILD_NUMBER || '1';
    settings.TARGETED_DEVICE_FAMILY = '"1,2"';
    settings.PRODUCT_BUNDLE_IDENTIFIER = isApp
      ? 'com.lucadev3ai.gemellodigitale'
      : 'com.lucadev3ai.gemellodigitale.OneSignalNotificationServiceExtension';
    if (!isApp) {
      settings.INFOPLIST_FILE = 'OneSignalNotificationServiceExtension/Info.plist';
      settings.APPLICATION_EXTENSION_API_ONLY = 'YES';
      settings.SKIP_INSTALL = 'YES';
      settings.CLANG_ENABLE_MODULES = 'YES';
    }
    if (process.env.IOS_SIGNING_DIR && fs.existsSync(`${process.env.IOS_SIGNING_DIR}/signing.json`)) {
      const signing = JSON.parse(fs.readFileSync(`${process.env.IOS_SIGNING_DIR}/signing.json`, 'utf8'));
      settings.CODE_SIGN_STYLE = 'Manual';
      settings.CODE_SIGN_IDENTITY = '"Apple Distribution"';
      settings.PROVISIONING_PROFILE_SPECIFIER = `"${isApp ? signing.appProfile : signing.extensionProfile}"`;
    }
  }
  const capabilities = isApp
    ? {
        'com.apple.AssociatedDomains': { enabled: 1 },
        'com.apple.SignInWithApple': { enabled: 1 },
        'com.apple.Push': { enabled: 1 },
        'com.apple.BackgroundModes': { enabled: 1 },
        'com.apple.InAppPurchase': { enabled: 1 },
        'com.apple.ApplicationGroups.iOS': { enabled: 1 },
      }
    : { 'com.apple.ApplicationGroups.iOS': { enabled: 1 } };
  project.addTargetAttribute('DevelopmentTeam', 'HU4W662PZQ', { uuid: id });
  project.addTargetAttribute('SystemCapabilities', capabilities, { uuid: id });
}
fs.writeFileSync(projectPath, project.writeSync());