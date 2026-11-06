import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const xcode = require('xcode');
const previousPlatform = process.env.CAPACITOR_PLATFORM;
afterEach(() => {
  if (previousPlatform === undefined) delete process.env.CAPACITOR_PLATFORM;
  else process.env.CAPACITOR_PLATFORM = previousPlatform;
});

describe('Identità separate iPhone e Android', () => {
  it('usa il Bundle ID Apple esistente quando viene selezionato iOS', async () => {
    process.env.CAPACITOR_PLATFORM = 'ios';
    const { vi } = await import('vitest');
    vi.resetModules();
    const { default: config } = await import('../../capacitor.config');
    expect(config.appId).toBe('com.lucadev3ai.gemellodigitale');
  });

  it('preserva il package Android senza selezione iOS', async () => {
    delete process.env.CAPACITOR_PLATFORM;
    const { vi } = await import('vitest');
    vi.resetModules();
    const { default: config } = await import('../../capacitor.config');
    expect(config.appId).toBe('com.wnapp.id1771341379219');
  });

  it('entrambi i target Apple mantengono Team e Bundle ID corretti', () => {
    const project = xcode.project('ios/App/App.xcodeproj/project.pbxproj');
    project.parseSync();
    const objects = project.hash.project.objects;
    const unquote = (value: unknown) => String(value).replace(/^"|"$/g, '');
    const identities: Record<string, string> = {
      App: 'com.lucadev3ai.gemellodigitale',
      OneSignalNotificationServiceExtension: 'com.lucadev3ai.gemellodigitale.OneSignalNotificationServiceExtension',
    };
    const targets = Object.entries(objects.PBXNativeTarget).filter(([key]) => !key.endsWith('_comment'));
    expect(targets).toHaveLength(2);
    for (const [, target] of targets as [string, any][]) {
      const name = unquote(target.name);
      const list = objects.XCConfigurationList[target.buildConfigurationList];
      for (const config of list.buildConfigurations) {
        const settings = objects.XCBuildConfiguration[config.value].buildSettings;
        expect(unquote(settings.DEVELOPMENT_TEAM)).toBe('HU4W662PZQ');
        expect(unquote(settings.PRODUCT_BUNDLE_IDENTIFIER)).toBe(identities[name]);
      }
    }
  });

  it('il sito collegato non punta più all’anteprima e usa HTTPS', async () => {
    const { default: config } = await import('../../capacitor.config');
    expect(config.server?.url).toBe('https://gemellodigitale.io');
    expect(config.server?.cleartext).toBe(false);
  });

  it('verifica realmente i domini firmati e l’estensione notifiche', () => {
    const output = execFileSync('python3', ['scripts/ios/check_project.py'], { encoding: 'utf8' });
    expect(output).toContain('Verifica iOS superata');
  });

  it('il materiale di firma non si trova nei file registrati del progetto', () => {
    const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
    expect(files.filter(file => /\.(p12|p8|mobileprovision|keychain-db)$/.test(file))).toEqual([]);
  });
});