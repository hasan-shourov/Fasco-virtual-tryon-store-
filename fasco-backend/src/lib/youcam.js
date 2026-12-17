export const DEFAULT_YOUCAM_BASE_URL = "https://yce-api-01.makeupar.com"

export class YouCamError extends Error {
  constructor(message, { status = 502, code = "YOUCAM_ERROR" } = {}) {
    super(message)
    this.name = "YouCamError"
    this.status = status
    this.code = code
  }
}

function firstFile(payload) {
  return payload?.data?.files?.[0] || payload?.files?.[0] || null
}

function taskIdFrom(payload) {
  return payload?.data?.task_id || payload?.task_id || null
}

function taskDataFrom(payload) {
  return payload?.data && typeof payload.data === "object" ? payload.data : payload
}

export function createYouCamClient({
  apiKey = process.env.YOUCAM_API_KEY,
  baseUrl = process.env.YOUCAM_BASE_URL || DEFAULT_YOUCAM_BASE_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 30000,
} = {}) {
  if (!apiKey) {
    throw new Error("YOUCAM_API_KEY is not configured")
  }

  async function request(path, { method = "GET", body } = {}) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response

    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch {
      throw new YouCamError("The try-on service could not be reached.", {
        code: "YOUCAM_UNREACHABLE",
      })
    } finally {
      clearTimeout(timer)
    }

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
      throw new YouCamError(
        payload?.error || payload?.error_message || "The try-on service rejected the request.",
        {
          status: response.status,
          code: payload?.error_code || "YOUCAM_REQUEST_FAILED",
        },
      )
    }

    return payload
  }

  async function createFile({ buffer, contentType, fileName }) {
    const payload = await request("/s2s/v2.0/file", {
      method: "POST",
      body: {
        files: [
          {
            content_type: contentType,
            file_name: fileName,
            file_size: buffer.length,
          },
        ],
      },
    })

    const file = firstFile(payload)
    const upload = file?.requests?.[0]

    if (!file?.file_id || !upload?.url) {
      throw new YouCamError("The try-on service did not return an upload URL.", {
        code: "YOUCAM_UPLOAD_SETUP_FAILED",
      })
    }

    return {
      fileId: file.file_id,
      upload: {
        url: upload.url,
        method: upload.method || "PUT",
        headers: upload.headers || {},
      },
    }
  }

  async function uploadFile({ upload, buffer, contentType }) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response

    try {
      response = await fetchImpl(upload.url, {
        method: upload.method || "PUT",
        headers: {
          ...upload.headers,
          ...(contentType ? { "Content-Type": contentType } : {}),
        },
        body: buffer,
        signal: controller.signal,
      })
    } catch {
      throw new YouCamError("The photo could not be uploaded for try-on.", {
        code: "YOUCAM_UPLOAD_FAILED",
      })
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      throw new YouCamError("The photo could not be uploaded for try-on.", {
        code: "YOUCAM_UPLOAD_FAILED",
      })
    }
  }

  async function createTask({
    srcFileId,
    refFileUrl,
    garmentCategory,
    filterMultiPerson = "normal",
  }) {
    const payload = await request("/s2s/v2.0/task/cloth-v4", {
      method: "POST",
      body: {
        src_file_id: srcFileId,
        ref_file_url: refFileUrl,
        garment_category: garmentCategory,
        filter_multi_person: filterMultiPerson,
      },
    })

    const taskId = taskIdFrom(payload)

    if (!taskId) {
      throw new YouCamError("The try-on service did not create a task.", {
        code: "YOUCAM_TASK_NOT_CREATED",
      })
    }

    return taskId
  }

  async function getTask(taskId) {
    const payload = await request(
      `/s2s/v2.0/task/cloth-v4/${encodeURIComponent(taskId)}`,
    )
    const data = taskDataFrom(payload)

    return {
      status: data?.task_status || "running",
      resultUrl: data?.results?.url || null,
      errorCode: data?.error || null,
      errorMessage: data?.error_message || null,
    }
  }

  return {
    createFile,
    uploadFile,
    createTask,
    getTask,
  }
}
