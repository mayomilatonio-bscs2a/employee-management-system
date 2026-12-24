
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!

const NEW_KEY = Deno.env.get("PHONE_ENCRYPTION_KEY")
const OLD_KEY = Deno.env.get("OLD_PHONE_ENCRYPTION_KEY")

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function encodeBase64(value: Uint8Array): string {
  let binary = ""
  for (const byte of value) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

async function importEncryptionKey(
  encoded: string | undefined
): Promise<CryptoKey> {
  if (!encoded) throw new Error("Encryption key is not configured.")

  const raw = decodeBase64(encoded)

  if (raw.length !== 32) {
    throw new Error("Encryption key must contain exactly 32 bytes.")
  }

  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  )
}

async function encryptPhone(
  phone: string,
  key: CryptoKey
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(phone)
  )

  return `enc:v2:${encodeBase64(iv)}:${encodeBase64(
    new Uint8Array(ciphertext)
  )}`
}

async function decryptPhone(
  value: string,
  oldKey: CryptoKey,
  newKey: CryptoKey
): Promise<string> {
  if (!value.startsWith("enc:")) return value

  const parts = value.split(":")
  const version = parts[1]
  const ivText = parts[2]
  const cipherText = parts[3]

  if (!ivText || !cipherText) {
    throw new Error("Invalid encrypted phone format.")
  }

  const key =
    version === "v1"
      ? oldKey
      : version === "v2"
        ? newKey
        : null

  if (!key) throw new Error("Unsupported encryption version.")

  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: decodeBase64(ivText),
    },
    key,
    decodeBase64(cipherText)
  )

  return new TextDecoder().decode(plaintext)
}

// Verify the caller using Supabase Auth.
// Check the user's Admin role using the server-only service role key.
async function verifyAdmin(request: Request): Promise<boolean> {
  const authorization = request.headers.get("Authorization")

  if (!authorization?.startsWith("Bearer ")) return false

  const authResponse = await fetch(
    `${SUPABASE_URL}/auth/v1/user`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: authorization,
      },
    }
  )

  if (!authResponse.ok) return false

  const user = await authResponse.json()

  if (!user.email) return false

  const profileUrl = new URL(
    `${SUPABASE_URL}/rest/v1/ems-users`
  )

  profileUrl.searchParams.set("select", "is_admin")
  profileUrl.searchParams.set(
    "email",
    `eq.${user.email.toLowerCase()}`
  )

  const profileResponse = await fetch(profileUrl, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    },
  })

  if (!profileResponse.ok) return false

  const profiles = await profileResponse.json()

  return profiles.some(
    (profile: { is_admin: boolean }) => profile.is_admin === true
  )
}

// Re-encrypt existing records using the new key.
// Existing v2 records are skipped, so the migration is repeatable.
async function migrateExistingPhones(
  oldKey: CryptoKey,
  newKey: CryptoKey
): Promise<number> {
  const pageSize = 500
  let offset = 0
  let migrated = 0

  while (true) {
    const url = new URL(
      `${SUPABASE_URL}/rest/v1/ems-employees`
    )

    url.searchParams.set("select", "id,phone")
    url.searchParams.set("order", "id.asc")

    const response = await fetch(url, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        Range: `${offset}-${offset + pageSize - 1}`,
      },
    })

    if (!response.ok) {
      throw new Error("Unable to retrieve employee records.")
    }

    const rows = await response.json()

    for (const row of rows) {
      if (!row.phone || row.phone.startsWith("enc:v2:")) {
        continue
      }

      const plaintext = await decryptPhone(
        row.phone,
        oldKey,
        newKey
      )

      const encrypted = await encryptPhone(plaintext, newKey)

      const updateUrl = new URL(
        `${SUPABASE_URL}/rest/v1/ems-employees`
      )

      updateUrl.searchParams.set("id", `eq.${row.id}`)

      const updateResponse = await fetch(updateUrl, {
        method: "PATCH",
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ phone: encrypted }),
      })

      if (!updateResponse.ok) {
        throw new Error("Unable to migrate an employee phone record.")
      }

      migrated++
    }

    if (rows.length < pageSize) break

    offset += pageSize
  }

  return migrated
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405)
  }

  if (
    !SUPABASE_URL ||
    !SUPABASE_ANON_KEY ||
    !SUPABASE_SERVICE_ROLE_KEY
  ) {
    return jsonResponse({ error: "Server configuration is incomplete." }, 500)
  }

  try {
    if (!(await verifyAdmin(request))) {
      return jsonResponse({ error: "Unauthorized. Admin access required." }, 403)
    }

    if (!NEW_KEY || !OLD_KEY) {
      return jsonResponse({ error: "Encryption keys are not configured." }, 500)
    }

    const oldKey = await importEncryptionKey(OLD_KEY)
    const newKey = await importEncryptionKey(NEW_KEY)

    const body = await request.json()
    const action = body.action

    if (action === "encrypt") {
      if (typeof body.phone !== "string" || !body.phone.trim()) {
        return jsonResponse({ error: "A valid phone number is required." }, 400)
      }

      const encrypted = await encryptPhone(body.phone, newKey)

      return jsonResponse({ encrypted })
    }

    if (action === "decrypt") {
      const phones: string[] = Array.isArray(body.phones)
        ? body.phones
        : typeof body.phone === "string"
          ? [body.phone]
          : []

      if (phones.length > 500 || phones.some((p) => typeof p !== "string")) {
        return jsonResponse({ error: "Invalid phone list." }, 400)
      }

      const decrypted = await Promise.all(
        phones.map((phone) => decryptPhone(phone, oldKey, newKey))
      )

      return jsonResponse({ decrypted })
    }

    if (action === "migrate") {
      const migrated = await migrateExistingPhones(oldKey, newKey)

      return jsonResponse({
        success: true,
        migrated,
        message: "Phone encryption migration completed.",
      })
    }

    return jsonResponse({ error: "Unknown action." }, 400)
  } catch {
    return jsonResponse({ error: "The phone encryption operation failed." }, 500)
  }
})
