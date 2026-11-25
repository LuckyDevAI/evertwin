import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  recordSessionStart: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
    },
    from: () => ({ update: () => ({ eq: vi.fn() }) }),
  },
}));
vi.mock("@/integrations/lovable", () => ({
  lovable: { auth: { signInWithOAuth: vi.fn() } },
}));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}));
vi.mock("@/hooks/useIsNativeApp", () => ({
  useIsNativeApp: () => false,
  useIsNativeIOS: () => false,
}));
vi.mock("@/lib/webauthn", () => ({
  browserSupportsWebAuthn: () => false,
  isPlatformAuthenticatorAvailable: () => Promise.resolve(false),
  authenticateWithBiometric: vi.fn(),
}));
vi.mock("@/lib/nativePasskey", () => ({ hasNativePasskeySupport: () => false }));
vi.mock("@/lib/authSession", () => ({
  OAUTH_PENDING_KEY: "eterny_oauth_pending",
  recordSessionStart: mocks.recordSessionStart,
}));
vi.mock("@/components/PhoneInput", () => ({
  default: () => null,
  validatePhone: () => ({ valid: true }),
}));
vi.mock("@/components/TermsAcceptanceDialog", () => ({ default: () => null }));

import AuthForm from "@/components/AuthForm";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.signInWithPassword.mockResolvedValue({ error: null });
});
afterEach(cleanup);

describe("Email and password sign-in without the robot checkbox", () => {
  it("renders no robot-confirmation checkbox in the web sign-in form", () => {
    render(<AuthForm />);
    expect(screen.queryByText("Non sono un robot")).toBeNull();
    expect(screen.queryByText("Spunta questa casella per continuare")).toBeNull();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });

  it("signs in straight away with email and password, with no checkbox to tick first", async () => {
    render(<AuthForm />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "luca.algeri@gmail.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password-segreta" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Accedi$/ }));

    await waitFor(() =>
      expect(mocks.signInWithPassword).toHaveBeenCalledWith({
        email: "luca.algeri@gmail.com",
        password: "password-segreta",
      }),
    );
    expect(mocks.recordSessionStart).toHaveBeenCalledWith(true);
    expect(mocks.toastError).not.toHaveBeenCalledWith("Conferma di non essere un robot");
  });
});
