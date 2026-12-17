# Termômetro Macro BR — O Cabo de Guerra

Dashboard público, interativo e responsivo que traduz a tensão estrutural da
economia brasileira entre Política Fiscal (Governo/Tesouro), Política
Monetária (Banco Central/Copom), Sistema Financeiro/Crédito e Setor Externo
(Câmbio/Commodities) — incluindo um palco visual de "cabo de guerra" com 4
agentes (Governo, Mercado/Credores, Empresários, Clientes/Famílias), cada um
com uma força calculada a partir dos dados reais.

## Stack

- Vite + React 19 + TypeScript (strict)
- Tailwind CSS (tema escuro, paleta semântica verde/âmbar/vermelho)
- TanStack Query (cache, retry, estado de loading)
- Recharts (séries temporais, composição da dívida, curva de juros)
- Vitest + Testing Library (unitários + integração)

## Arquitetura de dados

SPA 100% client-side, sem backend/proxy. A camada de serviços
(`src/services/macro/`) tenta conectores reais com CORS liberado no browser
(BCB-SGS, BCB Olinda/Expectativas, frankfurter.app) e cai automaticamente
para datasets mockados realistas e datados quando a fonte falha, está fora
do ar ou bloqueia a requisição (CORS). Cada indicador exibe, de forma
auditável, sua data de referência, periodicidade e selo de origem ("API ao
vivo" ou "Dados demonstrativos").

- `services/macro/types.ts` — contratos de dados de todas as séries.
- `services/macro/connectors/` — um arquivo por fonte externa.
- `services/macro/mocks/` — um arquivo por domínio, fallback determinístico.
- `services/macro/repository.ts` — 1 função por domínio: tenta o conector,
  cai no mock em qualquer falha, nunca rejeita a Promise.
- `services/macro/rules.ts` — motor de regras/limiares → nível de alerta.
- `services/macro/agents/` — motor do "cabo de guerra" (score por agente).

## Rodando localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm run test     # unitários + integração (Vitest)
npm run build    # type-check + build de produção
```

## Limitações conhecidas

- `frankfurter.app` e o CKAN do Tesouro Transparente bloqueiam CORS para
  origens arbitrárias no navegador — por design da arquitetura 100%
  client-side, esses domínios sempre caem para o fallback mockado (rotulado
  na UI).
- ETTJ/DI futuro, resumo do Copom, colchão de liquidez, dinâmica da dívida,
  commodities e fluxo cambial não têm API pública simples para fetch direto
  do browser — são sempre dados demonstrativos, claramente rotulados.
