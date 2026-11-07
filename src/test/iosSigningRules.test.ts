import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function check(change: string) {
  const script = `
import datetime, importlib.util, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('signing_rules', 'scripts/ios/signing.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
profile = {
    'TeamIdentifier': ['HU4W662PZQ'], 'UUID': 'public-fixture',
    'ExpirationDate': datetime.datetime(2099, 1, 1),
    'Entitlements': {
        'application-identifier': 'HU4W662PZQ.com.lucadev3ai.gemellodigitale',
        'get-task-allow': False, 'aps-environment': 'production',
        'com.apple.developer.associated-domains': ['*'],
        'com.apple.developer.applesignin': ['Default'],
        'com.apple.security.application-groups': ['group.com.lucadev3ai.gemellodigitale.onesignal']
    }
}
${change}
try:
    module.validate_profile(profile, 'com.lucadev3ai.gemellodigitale', True)
    print('accepted')
except ValueError:
    print('rejected')
`;
  return execFileSync('python3', ['-c', script], { encoding: 'utf8' }).trim();
}

function decode(value: string) {
  const script = `
import importlib.util, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('signing_rules', 'scripts/ios/signing.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
try:
    print(module.decode_secret('IOS_APP_PROFILE_BASE64', ${value}).decode())
except ValueError as error:
    print('rejected:IOS_APP_PROFILE_BASE64' if 'IOS_APP_PROFILE_BASE64' in str(error) else 'rejected')
`;
  return execFileSync('python3', ['-c', script], { encoding: 'utf8' }).trim();
}

describe('Firma Apple senza cambiare identità', () => {
  it('accetta il profilo distribuzione per il Team e Bundle ID forniti', () => {
    expect(check('')).toBe('accepted');
  });
  it('rifiuta un altro Team', () => {
    expect(check("profile['TeamIdentifier'] = ['OTHERTEAM']")).toBe('rejected');
  });
  it('rifiuta il package Android per firmare iPhone', () => {
    expect(check("profile['Entitlements']['application-identifier'] = 'HU4W662PZQ.com.wnapp.id1771341379219'")).toBe('rejected');
  });
  it('rifiuta profili scaduti', () => {
    expect(check("profile['ExpirationDate'] = datetime.datetime(2020, 1, 1)")).toBe('rejected');
  });
  it('rifiuta profili di sviluppo', () => {
    expect(check("profile['Entitlements']['get-task-allow'] = True")).toBe('rejected');
  });
  it('rifiuta profili senza domini associati', () => {
    expect(check("profile['Entitlements'].pop('com.apple.developer.associated-domains')")).toBe('rejected');
  });
  it('rifiuta profili senza gruppo condiviso delle notifiche', () => {
    expect(check("profile['Entitlements'].pop('com.apple.security.application-groups')")).toBe('rejected');
  });
  it('rifiuta profili notifiche di sviluppo per TestFlight', () => {
    expect(check("profile['Entitlements']['aps-environment'] = 'development'")).toBe('rejected');
  });
  it('accetta Base64 con a-capo, spazi e BOM copiati da Windows', () => {
    expect(decode("'\\ufeffaGVs\\r\\nbG8g\\n d29y bGQ=\\r\\n'")).toBe('hello world');
  });
  it('rifiuta un segreto che contiene il comando PowerShell invece del Base64', () => {
    expect(decode("'[Convert]::ToBase64String([IO.File]::ReadAllBytes(\"x.p8\"))'")).toBe('rejected:IOS_APP_PROFILE_BASE64');
  });
  it('accetta un numero compilazione Apple entro quattro cifre', () => {
    const output = execFileSync('python3', ['scripts/ios/validate-inputs.py'], {
      encoding: 'utf8', env: { ...process.env, IOS_VERSION: '1.20.10', IOS_BUILD_NUMBER: '9999' },
    });
    expect(output).toContain('Versione e numero compilazione validi');
  });
  it('rifiuta un numero compilazione oltre quattro cifre prima di spendere minuti Mac', () => {
    expect(() => execFileSync('python3', ['scripts/ios/validate-inputs.py'], {
      env: { ...process.env, IOS_VERSION: '1.20.10', IOS_BUILD_NUMBER: '10000' }, stdio: 'pipe',
    })).toThrow();
  });
});