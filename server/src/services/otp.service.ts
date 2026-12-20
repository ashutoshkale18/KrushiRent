import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OtpCode, type OtpPurpose } from '../models/OtpCode.js';
import { config } from '../config/index.js';
import { ApiError } from '../utils/ApiError.js';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 60 * 1000; // 60 seconds between resends
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(phone: string, code: string): string {
  return crypto
    .createHmac('sha256', config.jwt.accessSecret)
    .update(`${phone}:${code}`)
    .digest('hex');
}

async function dispatchSms(phone: string, code: string): Promise<'msg91' | 'twilio' | 'dev_console'> {
  const msg91Key = process.env['MSG91_AUTH_KEY'];
  const msg91Template = process.env['MSG91_TEMPLATE_ID'];
  if (msg91Key && msg91Template) {
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: msg91Key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: msg91Template,
        mobile: `91${phone}`,
        otp: code,
      }),
    });
    if (!res.ok) {
      throw new ApiError(502, 'Failed to send SMS OTP via MSG91');
    }
    return 'msg91';
  }

  const twilioSid = process.env['TWILIO_ACCOUNT_SID'];
  const twilioToken = process.env['TWILIO_AUTH_TOKEN'];
  const twilioFrom = process.env['TWILIO_PHONE_NUMBER'];
  if (twilioSid && twilioToken && twilioFrom) {
    const body = new URLSearchParams({
      To: `+91${phone}`,
      From: twilioFrom,
      Body: `Your KrushiRent verification code is ${code}. Valid for 10 minutes.`,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    );
    if (!res.ok) {
      throw new ApiError(502, 'Failed to send SMS OTP via Twilio');
    }
    return 'twilio';
  }

  if (config.isProduction()) {
    throw new ApiError(
      503,
      'SMS OTP provider is not configured. Set MSG91_AUTH_KEY or TWILIO_* environment variables.'
    );
  }

  console.log(`📱 [DEV OTP] Phone: +91-${phone} | Code: ${code}`);
  return 'dev_console';
}

export async function sendOtp(phone: string, purpose: OtpPurpose) {
  const cleanPhone = phone.trim();
  if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
    throw new ApiError(400, 'Please provide a valid 10-digit Indian mobile number');
  }

  const existing = await OtpCode.findOne({ phone: cleanPhone, purpose }).sort({ createdAt: -1 });
  if (existing && Date.now() - existing.createdAt.getTime() < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - existing.createdAt.getTime())) / 1000);
    throw new ApiError(429, `Please wait ${waitSec}s before requesting another OTP`);
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashOtp(cleanPhone, code);

  await OtpCode.deleteMany({ phone: cleanPhone, purpose });
  await OtpCode.create({
    phone: cleanPhone,
    purpose,
    codeHash,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const provider = await dispatchSms(cleanPhone, code);

  return {
    phone: cleanPhone,
    purpose,
    expiresInSeconds: OTP_TTL_MS / 1000,
    provider,
    // Expose devOtp only in non-production environments for local testing
    ...(!config.isProduction() ? { devOtp: code } : {}),
  };
}

export async function verifyOtp(phone: string, code: string, purpose: OtpPurpose) {
  const cleanPhone = phone.trim();
  const record = await OtpCode.findOne({ phone: cleanPhone, purpose }).sort({ createdAt: -1 });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'OTP expired or not found. Please request a new code.');
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    throw new ApiError(429, 'Too many incorrect OTP attempts. Please request a new code.');
  }

  const candidateHash = hashOtp(cleanPhone, code.trim());
  const matches = crypto.timingSafeEqual(
    Buffer.from(record.codeHash, 'hex'),
    Buffer.from(candidateHash, 'hex')
  );

  if (!matches) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, 'Invalid OTP code');
  }

  record.verified = true;
  await record.save();

  const otpToken = jwt.sign(
    { phone: cleanPhone, purpose, type: 'otp_verified' },
    config.jwt.accessSecret,
    { expiresIn: '15m' }
  );

  return { verified: true, otpToken };
}

export function assertValidOtpToken(otpToken: string | undefined, phone: string, purpose: OtpPurpose) {
  const requireOtp = config.isProduction() || process.env['REQUIRE_OTP'] === 'true';
  if (!otpToken) {
    if (requireOtp) {
      throw new ApiError(400, 'Mobile OTP verification is required');
    }
    return;
  }

  let decoded: any;
  try {
    decoded = jwt.verify(otpToken, config.jwt.accessSecret);
  } catch {
    throw new ApiError(400, 'OTP verification expired. Please verify your mobile number again.');
  }

  if (decoded?.type !== 'otp_verified' || decoded?.purpose !== purpose || decoded?.phone !== phone.trim()) {
    throw new ApiError(400, 'OTP verification does not match this mobile number');
  }
}
