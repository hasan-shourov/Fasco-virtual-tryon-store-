// Server-only PayStation client.
//
// Sandbox is the default. Live charging stays disabled unless an operator
// explicitly sets PAYSTATION_ALLOW_LIVE=true *and* points the base URL at the
// production host. Never expose the merchant password to the Vite app.

const SANDBOX_BASE_URL = "https://sandbox.paystation.com.bd"
const LIVE_BASE_URL = "https://api.paystation.com.bd"

export class PayStationError extends Error {
  constructor(message, { code, status, raw } = {}) {
    super(message)
    this.name = "PayStationError"
    this.code = code
    this.status = status
    this.raw = raw
  }
}

export function readPayStationConfig(env = process.env) {
  const merchantId = env.PAYSTATION_MERCHANT_ID || ""
  const password = env.PAYSTATION_PASSWORD || ""
  const allowLive = env.PAYSTATION_ALLOW_LIVE === "true"

  let baseUrl = (env.PAYSTATION_BASE_URL || SANDBOX_BASE_URL).replace(
    /\/+$/,
    "",
  )

  // Hard guard: production host is ignored unless live charging is enabled.
  if (!allowLive && baseUrl.includes("api.paystation.com.bd")) {
    baseUrl = SANDBOX_BASE_URL
  }

  return {
    merchantId,
    password,
    baseUrl,
    allowLive,
    isSandbox: baseUrl !== LIVE_BASE_URL,
  }
}

export function isPayStationConfigured(env = process.env) {
  const { merchantId, password } = readPayStationConfig(env)
  return Boolean(merchantId && password)
}

function toFormBody(values) {
  const body = new URLSearchParams()

  for (const [key, value] of Object.entries(values)) {
    if (value == null) continue
    body.set(key, String(value))
  }

  return body
}

export function createPayStationClient({
  env = process.env,
  fetchImpl = globalThis.fetch,
  config = readPayStationConfig(env),
} = {}) {
  async function readJson(response) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }

  async function initiatePayment({
    invoiceNumber,
    amountBDT,
    currency = "BDT",
    reference,
    customer,
    callbackUrl,
    checkoutItems,
  }) {
    if (!config.merchantId || !config.password) {
      throw new PayStationError("PayStation is not configured.", {
        code: "NOT_CONFIGURED",
      })
    }

    const body = toFormBody({
      merchantId: config.merchantId,
      password: config.password,
      invoice_number: invoiceNumber,
      currency,
      payment_amount: Math.round(Number(amountBDT)),
      pay_with_charge: 0,
      reference,
      cust_name: customer?.name,
      cust_phone: customer?.phone,
      cust_email: customer?.email,
      cust_address: customer?.address,
      callback_url: callbackUrl,
      checkout_items:
        typeof checkoutItems === "string"
          ? checkoutItems
          : JSON.stringify(checkoutItems || []),
    })

    let response

    try {
      response = await fetchImpl(`${config.baseUrl}/initiate-payment`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      })
    } catch (error) {
      throw new PayStationError(
        "Could not reach PayStation. Please try again.",
        { code: "NETWORK_ERROR", raw: error },
      )
    }

    const data = await readJson(response)

    if (!response.ok || !data) {
      throw new PayStationError("PayStation rejected the payment request.", {
        code: "GATEWAY_HTTP_ERROR",
        status: response.status,
        raw: data,
      })
    }

    if (String(data.status_code) !== "200" || data.status !== "success") {
      throw new PayStationError(
        data.message || "PayStation could not create the payment session.",
        {
          code: String(data.status_code || "INITIATE_FAILED"),
          status: response.status,
          raw: data,
        },
      )
    }

    if (!data.payment_url) {
      throw new PayStationError("PayStation did not return a payment URL.", {
        code: "MISSING_PAYMENT_URL",
        raw: data,
      })
    }

    return {
      paymentUrl: data.payment_url,
      invoiceNumber: data.invoice_number || invoiceNumber,
      raw: data,
    }
  }

  async function getTransactionStatus(invoiceNumber) {
    if (!config.merchantId) {
      throw new PayStationError("PayStation is not configured.", {
        code: "NOT_CONFIGURED",
      })
    }

    const body = toFormBody({ invoice_number: invoiceNumber })

    let response

    try {
      response = await fetchImpl(`${config.baseUrl}/transaction-status`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
          merchantId: config.merchantId,
        },
        body,
      })
    } catch (error) {
      throw new PayStationError("Could not reach PayStation.", {
        code: "NETWORK_ERROR",
        raw: error,
      })
    }

    const data = await readJson(response)

    if (!response.ok || !data) {
      throw new PayStationError("PayStation status check failed.", {
        code: "GATEWAY_HTTP_ERROR",
        status: response.status,
        raw: data,
      })
    }

    return data
  }

  return {
    config,
    initiatePayment,
    getTransactionStatus,
  }
}
