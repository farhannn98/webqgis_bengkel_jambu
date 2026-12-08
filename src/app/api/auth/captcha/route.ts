import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";

const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_COOKIE = "admin_captcha_nonce";
const CAPTCHA_TTL_MS = 5 * 60 * 1000; // 5 menit

function getCaptchaSecret(): string {
  return (
    process.env.CAPTCHA_SECRET ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "webgis-bengkel-jambu-captcha-key"
  );
}

function generateCaptchaCode(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CAPTCHA_CHARS[bytes[i] % CAPTCHA_CHARS.length];
  }
  return code;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getCaptchaSecret())
    .update(payloadB64)
    .digest("base64url");
}

function hashAnswer(nonce: string, code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${nonce}:${code.toUpperCase()}`)
    .digest("hex");
}

function buildCaptchaSvg(code: string): string {
  const width = 220;
  const height = 64;
  const colors = ["#FAFAFA", "#E4E4E7", "#22D3EE", "#34D399", "#FBBF24"];

  // Noise lines
  const lines: string[] = [];
  for (let i = 0; i < 6; i++) {
    const x1 = crypto.randomInt(0, 40);
    const y1 = crypto.randomInt(8, height - 8);
    const x2 = crypto.randomInt(width - 40, width);
    const y2 = crypto.randomInt(8, height - 8);
    const cx = crypto.randomInt(50, width - 50);
    const cy = crypto.randomInt(4, height - 4);
    const opacity = (0.18 + crypto.randomInt(0, 20) / 100).toFixed(2);
    const strokeColor = colors[crypto.randomInt(0, colors.length)];
    lines.push(
      `<path d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${strokeColor}" stroke-width="1.4" stroke-opacity="${opacity}" />`,
    );
  }

  // Noise dots
  const dots: string[] = [];
  for (let i = 0; i < 36; i++) {
    const cx = crypto.randomInt(4, width - 4);
    const cy = crypto.randomInt(4, height - 4);
    const r = (0.8 + crypto.randomInt(0, 12) / 10).toFixed(1);
    const opacity = (0.2 + crypto.randomInt(0, 35) / 100).toFixed(2);
    dots.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#A1A1AA" fill-opacity="${opacity}" />`,
    );
  }

  // Characters
  const charSvg = code
    .split("")
    .map((char, idx) => {
      const x = 22 + idx * 31 + crypto.randomInt(-3, 4);
      const y = 41 + crypto.randomInt(-5, 6);
      const rotate = crypto.randomInt(-18, 19);
      const fontSize = crypto.randomInt(24, 29);
      const color = colors[idx % colors.length];
      return `<text x="${x}" y="${y}" transform="rotate(${rotate} ${x} ${y})" fill="${color}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="${fontSize}" font-weight="800" letter-spacing="1">${char}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="10" fill="#141417" />
  <path d="M0 16 H${width} M0 32 H${width} M0 48 H${width} M44 0 V${height} M88 0 V${height} M132 0 V${height} M176 0 V${height}" stroke="#27272A" stroke-width="1" stroke-opacity="0.6" />
  ${dots.join("")}
  ${lines.join("")}
  ${charSvg}
</svg>`;
}

export async function GET(request: NextRequest) {
  const code = generateCaptchaCode(6);
  const nonce = crypto.randomBytes(16).toString("hex");
  const exp = Date.now() + CAPTCHA_TTL_MS;

  const payloadB64 = Buffer.from(
    JSON.stringify({
      h: hashAnswer(nonce, code),
      exp,
    }),
  ).toString("base64url");

  const sig = signPayload(payloadB64);
  const token = `${payloadB64}.${sig}`;
  const svg = buildCaptchaSvg(code);
  const imageDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  const cookieStore = await cookies();
  cookieStore.set(CAPTCHA_COOKIE, nonce, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(CAPTCHA_TTL_MS / 1000),
    secure: isHttps,
  });

  return NextResponse.json(
    { token, imageDataUrl },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const nonce = cookieStore.get(CAPTCHA_COOKIE)?.value;

  // Hapus nonce setelah satu kali percobaan agar tidak dapat di-replay
  cookieStore.delete(CAPTCHA_COOKIE);

  try {
    const body = await request.json();
    const captchaToken =
      typeof body?.captchaToken === "string" ? body.captchaToken.trim() : "";
    const captchaCode =
      typeof body?.captchaCode === "string" ? body.captchaCode.trim() : "";

    if (!captchaCode) {
      return NextResponse.json(
        { valid: false, error: "Kode CAPTCHA wajib diisi." },
        { status: 400 },
      );
    }

    // Tolak karakter non-alfanumerik untuk mencegah input injeksi
    if (!/^[A-Za-z0-9]{4,8}$/.test(captchaCode)) {
      return NextResponse.json(
        {
          valid: false,
          error: "Format kode CAPTCHA tidak valid. Gunakan huruf/angka yang tertera.",
        },
        { status: 400 },
      );
    }

    if (!nonce || !captchaToken || !captchaToken.includes(".")) {
      return NextResponse.json(
        {
          valid: false,
          error: "Sesi CAPTCHA kedaluwarsa. Silakan muat ulang kode CAPTCHA.",
        },
        { status: 400 },
      );
    }

    const [payloadB64, sig] = captchaToken.split(".");
    if (!payloadB64 || !sig) {
      return NextResponse.json(
        { valid: false, error: "Token CAPTCHA tidak valid." },
        { status: 400 },
      );
    }

    const expectedSig = signPayload(payloadB64);
    const sigBuf = Buffer.from(sig);
    const expectedSigBuf = Buffer.from(expectedSig);

    if (
      sigBuf.length !== expectedSigBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedSigBuf)
    ) {
      return NextResponse.json(
        { valid: false, error: "Verifikasi token CAPTCHA gagal." },
        { status: 400 },
      );
    }

    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { h: string; exp: number };

    if (!parsed.exp || Date.now() > parsed.exp) {
      return NextResponse.json(
        {
          valid: false,
          error: "Kode CAPTCHA telah kedaluwarsa. Silakan muat ulang.",
        },
        { status: 400 },
      );
    }

    const candidateHash = hashAnswer(nonce, captchaCode);
    const hashBuf = Buffer.from(parsed.h);
    const candidateBuf = Buffer.from(candidateHash);

    if (
      hashBuf.length !== candidateBuf.length ||
      !crypto.timingSafeEqual(hashBuf, candidateBuf)
    ) {
      return NextResponse.json(
        {
          valid: false,
          error: "Kode CAPTCHA tidak sesuai. Silakan periksa kembali.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({ valid: true });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Gagal memverifikasi CAPTCHA." },
      { status: 400 },
    );
  }
}
