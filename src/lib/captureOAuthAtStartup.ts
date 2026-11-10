// Evaluate before App imports initialize the auth client and its URL detector.
import { captureOAuthReturn } from "@/lib/oauthReturn";

captureOAuthReturn();