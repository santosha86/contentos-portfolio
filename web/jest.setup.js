import '@testing-library/jest-dom'

// Polyfill Web APIs for Next.js API route testing
import { TextEncoder, TextDecoder } from 'util'
global.TextEncoder = TextEncoder
global.TextDecoder = TextDecoder

// Polyfill Request/Response for Next.js API route testing
const { Request, Response, Headers } = require('node-fetch')
global.Request = Request
global.Response = Response
global.Headers = Headers

// Mock environment variables for testing
process.env.GOOGLE_SHEET_ID = 'test-sheet-id'
process.env.GOOGLE_CREDENTIALS_FILE = './test-credentials.json'
process.env.CLAUDE_API_KEY = 'test-claude-key'
process.env.TYPEFULLY_API_KEY = 'test-typefully-key'
process.env.NEXT_PUBLIC_APP_NAME = 'ContentOS'
process.env.NEXT_PUBLIC_CLAUDE_CONFIGURED = 'true'
process.env.NEXT_PUBLIC_TYPEFULLY_CONFIGURED = 'true'

// Mock fetch globally
global.fetch = jest.fn()

// Reset mocks before each test
beforeEach(() => {
  jest.clearAllMocks()
})
