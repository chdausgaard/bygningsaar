// Pure WebCrypto helpers shared by the browser app and code/08_build_site.mjs.
// No DOM and no Node-only APIs; relies solely on globalThis.crypto.subtle.

export const LOCK_VERSION = 1;
export const PBKDF2_ITERATIONS = 600_000;
export const SALT_BYTES = 16;
export const IV_BYTES = 12;
export const TAG_BYTES = 16;
export const LENGTH_PREFIX_BYTES = 4;
export const PAD_BLOCK_BYTES = 262_144;

const MAX_RANDOM_CHUNK = 65_536;

function getSubtle() {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error('WebCrypto subtle API is not available');
  }
  return globalThis.crypto.subtle;
}

function toUint8Array(input) {
  if (input instanceof Uint8Array) {
    return input;
  }
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  throw new TypeError('Expected Uint8Array, ArrayBufferView, or ArrayBuffer');
}

function fillRandomBytes(target) {
  for (let offset = 0; offset < target.byteLength; offset += MAX_RANDOM_CHUNK) {
    const end = Math.min(offset + MAX_RANDOM_CHUNK, target.byteLength);
    globalThis.crypto.getRandomValues(target.subarray(offset, end));
  }
}

/**
 * Normalise a passphrase identically at build time and in the browser:
 * Unicode NFKC, trim ends, collapse whitespace runs to a single ASCII space.
 * Letter case is preserved.
 */
export function normalisePassphrase(passphrase) {
  if (typeof passphrase !== 'string') {
    throw new TypeError('Passphrase must be a string');
  }
  return passphrase.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

/**
 * Frame bytes as 4-byte big-endian length || bytes || random padding up to
 * the next multiple of blockSize (default 262,144 bytes).
 */
export function padBytes(bytes, blockSize = PAD_BLOCK_BYTES) {
  const payload = toUint8Array(bytes);
  if (!Number.isInteger(blockSize) || blockSize < LENGTH_PREFIX_BYTES) {
    throw new RangeError('blockSize must be an integer >= 4');
  }
  if (payload.byteLength > 0xffffffff) {
    throw new RangeError('Payload exceeds 4-byte length prefix');
  }

  const minLen = LENGTH_PREFIX_BYTES + payload.byteLength;
  const paddedLen = Math.max(1, Math.ceil(minLen / blockSize)) * blockSize;
  const out = new Uint8Array(paddedLen);

  new DataView(out.buffer, out.byteOffset, out.byteLength).setUint32(
    0,
    payload.byteLength,
    false,
  );
  out.set(payload, LENGTH_PREFIX_BYTES);

  if (paddedLen > minLen) {
    fillRandomBytes(out.subarray(minLen));
  }

  return out;
}

/**
 * Strip 4-byte big-endian length framing and trailing padding produced by padBytes.
 */
export function unpadBytes(bytes) {
  const framed = toUint8Array(bytes);
  if (framed.byteLength < LENGTH_PREFIX_BYTES) {
    throw new Error('Framed payload is too short');
  }

  const length = new DataView(
    framed.buffer,
    framed.byteOffset,
    framed.byteLength,
  ).getUint32(0, false);

  if (LENGTH_PREFIX_BYTES + length > framed.byteLength) {
    throw new Error('Framed payload length exceeds buffer size');
  }

  return framed.subarray(LENGTH_PREFIX_BYTES, LENGTH_PREFIX_BYTES + length);
}

/**
 * Derive an AES-256-GCM CryptoKey from a passphrase using PBKDF2-HMAC-SHA-256.
 */
export async function deriveKey(
  passphrase,
  salt,
  iterations = PBKDF2_ITERATIONS,
  extractable = false,
  usages = ['encrypt', 'decrypt'],
) {
  const subtle = getSubtle();
  const normalised = normalisePassphrase(passphrase);
  const saltBytes = toUint8Array(salt);

  if (saltBytes.byteLength === 0) {
    throw new RangeError('Salt must not be empty');
  }
  if (!Number.isInteger(iterations) || iterations <= 0) {
    throw new RangeError('Iterations must be a positive integer');
  }

  const passphraseBytes = new TextEncoder().encode(normalised);
  try {
    const baseKey = await subtle.importKey(
      'raw',
      passphraseBytes,
      'PBKDF2',
      false,
      ['deriveKey'],
    );

    return await subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations,
        hash: 'SHA-256',
      },
      baseKey,
      {
        name: 'AES-GCM',
        length: 256,
      },
      Boolean(extractable),
      usages,
    );
  } finally {
    passphraseBytes.fill(0);
  }
}

/**
 * Encrypt bytes with AES-256-GCM using a fresh random 96-bit IV.
 * Output layout: 12-byte IV || ciphertext || 16-byte GCM tag.
 */
export async function encryptBytes(key, bytes) {
  const subtle = getSubtle();
  const plainBytes = toUint8Array(bytes);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));

  const cipherBuf = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      tagLength: TAG_BYTES * 8,
    },
    key,
    plainBytes,
  );

  const cipherBytes = new Uint8Array(cipherBuf);
  const out = new Uint8Array(IV_BYTES + cipherBytes.byteLength);
  out.set(iv, 0);
  out.set(cipherBytes, IV_BYTES);
  return out;
}

/**
 * Decrypt bytes produced by encryptBytes (12-byte IV || ciphertext || 16-byte tag).
 * Rejects if the key is wrong or any byte in IV, ciphertext, or tag was altered.
 */
export async function decryptBytes(key, bytes) {
  const subtle = getSubtle();
  const data = toUint8Array(bytes);

  if (data.byteLength < IV_BYTES + TAG_BYTES) {
    throw new Error('Encrypted payload is too short');
  }

  const iv = data.subarray(0, IV_BYTES);
  const ciphertext = data.subarray(IV_BYTES);

  const plainBuf = await subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
      tagLength: TAG_BYTES * 8,
    },
    key,
    ciphertext,
  );

  return new Uint8Array(plainBuf);
}

/**
 * Encode bytes as standard base64 (compatible with browsers and Node).
 */
export function bytesToBase64(bytes) {
  const data = toUint8Array(bytes);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < data.length; i += chunkSize) {
    binary += String.fromCharCode(...data.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Decode standard base64 to Uint8Array (compatible with browsers and Node).
 */
export function base64ToBytes(b64) {
  if (typeof b64 !== 'string') {
    throw new TypeError('Base64 input must be a string');
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
