import type { VercelRequest, VercelResponse } from '@vercel/node'
import { trivialValue } from './_test-helper.ts'

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.status(200).json({ ok: true, value: trivialValue() })
}
