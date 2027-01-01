// Google OAuth is not configured on this backend; exact UI shows its own fallback copy.
export async function openPreviewOAuth(): Promise<string> { throw new Error("unavailable"); }
export async function waitForPreviewOAuthSession(_secret?: string, _signal?: AbortSignal): Promise<string> { return "expired"; }
export async function startPreviewOAuthBridge(): Promise<void> {}
export async function completePreviewOAuthCallback(): Promise<void> {}
