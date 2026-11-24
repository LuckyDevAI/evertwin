// Evaluate before App imports initialize the auth client and its URL detector.
import { captureOAuthReturn } from "@/lib/oauthReturn";
import { handoffAndroidReturnInBrowser } from "@/lib/androidOAuth";

// Chrome landing of an Android app sign-in: hand tokens to the app, never sign Chrome in.
if (!handoffAndroidReturnInBrowser()) captureOAuthReturn();
