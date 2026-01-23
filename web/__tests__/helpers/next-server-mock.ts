/**
 * Helper functions for mocking Next.js server components in tests
 */

// Mock NextRequest class
export class MockNextRequest {
  url: string
  method: string
  private _body: string | null
  nextUrl: { searchParams: URLSearchParams }

  constructor(url: string, init?: { method?: string; body?: string }) {
    this.url = url
    this.method = init?.method || 'GET'
    this._body = init?.body || null
    this.nextUrl = {
      searchParams: new URL(url).searchParams,
    }
  }

  async json() {
    if (!this._body) return null
    return JSON.parse(this._body)
  }
}

// Mock NextResponse class
export class MockNextResponse {
  private _body: unknown
  status: number

  constructor(body: unknown, init?: { status?: number }) {
    this._body = body
    this.status = init?.status || 200
  }

  async json() {
    return this._body
  }

  static json(data: unknown, init?: { status?: number }) {
    return new MockNextResponse(data, init)
  }
}

// Create mock request helper
export function createMockRequest(
  url: string,
  options?: { method?: string; body?: unknown }
) {
  return new MockNextRequest(url, {
    method: options?.method,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  })
}
