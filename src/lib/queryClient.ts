import { QueryClient } from '@tanstack/react-query'

// `repository.ts` nunca rejeita (sempre resolve com source:'live'|'fallback'),
// então o React Query não precisa de retry próprio — duplicar retry aqui
// só atrasaria a exibição do fallback na tela.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
    },
  },
})
