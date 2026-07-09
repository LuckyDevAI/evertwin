# WebToNative iOS Passkey Bridge — Reference implementation

The web app (Gemello 3AI) already calls three bridge methods on `window.WTN`.
WebToNative must expose them in the native iOS wrapper so that Face ID / Touch ID /
iCloud Keychain passkeys work inside the WKWebView.

## JS contract (already implemented in web — do NOT change)

The web calls, from `src/lib/nativePasskey.ts`:

```ts
window.WTN.isPasskeyAvailable({
  callback: (data: { available: boolean }) => void
});

window.WTN.registerPasskey({
  challenge: string,   // base64
  rpId:      string,   // e.g. "gemellodigitale.io"
  rpName:    string,   // "EternyTwin"
  userId:    string,   // Supabase user id
  userName:  string,   // email
  callback:  (data: {
    credentialId?: string,      // base64url
    publicKey?:    string,      // base64 (COSE or raw)
    attestationObject?: string, // base64
    clientDataJSON?:    string, // base64
    error?: string
  }) => void
});

window.WTN.authenticatePasskey({
  challenge: string,          // base64
  rpId:      string,
  allowCredentials?: string[],// base64url ids
  callback: (data: {
    credentialId?: string,
    signature?:    string,
    authenticatorData?: string,
    clientDataJSON?:    string,
    error?: string
  }) => void
});
```

The `callback` is a JS function reference. Standard WKWebView pattern: give it
an integer id, post it back via `webkit.messageHandlers.<handler>.postMessage`,
resolve it on the JS side with `window.WTN.__resolve(callbackId, data)`.

## Prerequisites in the iOS app

1. **Associated Domains** entitlement on the app id:
   ```
   webcredentials:gemellodigitale.io
   webcredentials:evertwin.ai
   ```
2. Host `apple-app-site-association` (already served by Lovable) at
   `https://gemellodigitale.io/.well-known/apple-app-site-association` with a
   `webcredentials` section containing the app's `TEAMID.bundleId`.
3. Deployment target iOS 16+ (ASAuthorization Passkey APIs).

## Swift reference implementation

```swift
import AuthenticationServices
import WebKit

final class PasskeyBridge: NSObject, WKScriptMessageHandler,
                          ASAuthorizationControllerDelegate,
                          ASAuthorizationControllerPresentationContextProviding {

    weak var webView: WKWebView?
    private var pendingCallbackId: Int?

    // MARK: JS -> Native

    func userContentController(_ ucc: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String,
              let cbId   = body["callbackId"] as? Int else { return }

        switch action {
        case "isPasskeyAvailable":
            // iOS 16+ always supports platform passkeys
            resolve(cbId, ["available": true])

        case "registerPasskey":
            guard let challengeB64 = body["challenge"] as? String,
                  let rpId  = body["rpId"]  as? String,
                  let uid   = body["userId"] as? String,
                  let uname = body["userName"] as? String,
                  let challenge = Data(base64Encoded: challengeB64),
                  let userIdData = uid.data(using: .utf8) else {
                resolve(cbId, ["error": "invalid_args"]); return
            }
            pendingCallbackId = cbId
            let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(
                relyingPartyIdentifier: rpId)
            let request = provider.createCredentialRegistrationRequest(
                challenge: challenge, name: uname, userID: userIdData)
            let ctrl = ASAuthorizationController(authorizationRequests: [request])
            ctrl.delegate = self
            ctrl.presentationContextProvider = self
            ctrl.performRequests()

        case "authenticatePasskey":
            guard let challengeB64 = body["challenge"] as? String,
                  let rpId = body["rpId"] as? String,
                  let challenge = Data(base64Encoded: challengeB64) else {
                resolve(cbId, ["error": "invalid_args"]); return
            }
            pendingCallbackId = cbId
            let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(
                relyingPartyIdentifier: rpId)
            let request = provider.createCredentialAssertionRequest(challenge: challenge)
            if let allow = body["allowCredentials"] as? [String] {
                request.allowedCredentials = allow.compactMap {
                    Data(base64URLEncoded: $0).map {
                        ASAuthorizationPlatformPublicKeyCredentialDescriptor(credentialID: $0)
                    }
                }
            }
            let ctrl = ASAuthorizationController(authorizationRequests: [request])
            ctrl.delegate = self
            ctrl.presentationContextProvider = self
            ctrl.performRequests()

        default: break
        }
    }

    // MARK: ASAuthorizationController delegate

    func authorizationController(controller: ASAuthorizationController,
        didCompleteWithAuthorization auth: ASAuthorization) {
        guard let cbId = pendingCallbackId else { return }
        pendingCallbackId = nil

        if let reg = auth.credential as?
            ASAuthorizationPlatformPublicKeyCredentialRegistration {
            resolve(cbId, [
                "credentialId": reg.credentialID.base64URLEncodedString(),
                "publicKey":    (reg.rawAttestationObject ?? Data()).base64EncodedString(),
                "attestationObject": (reg.rawAttestationObject ?? Data()).base64EncodedString(),
                "clientDataJSON":    reg.rawClientDataJSON.base64EncodedString(),
            ])
        } else if let asr = auth.credential as?
            ASAuthorizationPlatformPublicKeyCredentialAssertion {
            resolve(cbId, [
                "credentialId":      asr.credentialID.base64URLEncodedString(),
                "signature":         asr.signature.base64EncodedString(),
                "authenticatorData": asr.rawAuthenticatorData.base64EncodedString(),
                "clientDataJSON":    asr.rawClientDataJSON.base64EncodedString(),
            ])
        } else {
            resolve(cbId, ["error": "unknown_credential"])
        }
    }

    func authorizationController(controller: ASAuthorizationController,
                                 didCompleteWithError error: Error) {
        if let cbId = pendingCallbackId {
            pendingCallbackId = nil
            let ns = error as NSError
            let msg = ns.code == ASAuthorizationError.canceled.rawValue
                ? "canceled" : ns.localizedDescription
            resolve(cbId, ["error": msg])
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        webView?.window ?? ASPresentationAnchor()
    }

    // MARK: Native -> JS

    private func resolve(_ callbackId: Int, _ payload: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "window.WTN && window.WTN.__resolve && window.WTN.__resolve(\(callbackId), \(json));"
        DispatchQueue.main.async { self.webView?.evaluateJavaScript(js) }
    }
}
```

## JS shim installed by WebToNative

WebToNative already injects `window.WTN`. It just needs to:

1. Assign a numeric id to each `callback` passed in.
2. Post `{action, callbackId, ...args}` to `webkit.messageHandlers.passkey`.
3. Store callbacks in a `Map`, and expose:
   ```js
   window.WTN.__resolve = (id, data) => {
     const cb = window.WTN.__cbs.get(id);
     if (cb) { window.WTN.__cbs.delete(id); cb(data); }
   };
   ```

That's the entire integration — no changes required in the web app.
