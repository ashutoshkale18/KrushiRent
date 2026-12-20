import { config } from '../config/index.js';
import { ApiError } from './ApiError.js';

/**
 * Verifies a Cloudflare Turnstile CAPTCHA token against Cloudflare's siteverify API.
 * Enforced whenever TURNSTILE_SECRET_KEY is configured (or in production).
 */
export async function verifyCaptchaToken(
  token: string | undefined,
  remoteIp?: string
): Promise<void> {
  const secret = process.env['TURNSTILE_SECRET_KEY'];

  // Skip when Turnstile is not configured in local/test environments
  if (!secret) {
    if (config.isProduction() && process.env['REQUIRE_CAPTCHA'] === 'true') {
      throw new ApiError(503, 'CAPTCHA verification is not configured on the server');
    }
    return;
  }

  if (!token || !token.trim()) {
    throw new ApiError(400, 'Please complete the CAPTCHA verification');
  }

  const body = new URLSearchParams({
    secret,
    response: token.trim(),
  });
  if (remoteIp) {
    body.set('remoteip', remoteIp);
  }

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!res.ok) {
    throw new ApiError(502, 'CAPTCHA verification service unavailable');
  }

  const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
  if (!data.success) {
    throw new ApiError(400, 'CAPTCHA verification failed. Please try again.');
  }
}
