export class TryOnError extends Error {
  constructor(message, { status = 400, code = "TRY_ON_ERROR" } = {}) {
    super(message)
    this.name = "TryOnError"
    this.status = status
    this.code = code
    this.expose = true
  }
}
