import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// httpClient.ts tenta retry com backoff (até ~1,5s) antes de cair no
// fallback quando o `fetch` global está indisponível — o timeout padrão de
// 1s do testing-library é curto demais para isso em testes de integração.
configure({ asyncUtilTimeout: 5000 })

