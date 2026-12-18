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
- Vercel Serverless Functions (`/api`) — proxy server-to-server para fontes
  bloqueadas por CORS no navegador ou que exigem parsing de XLSX/POST

## Arquitetura de dados

SPA + Serverless Functions (Vercel). A camada de serviços
(`src/services/macro/`) tenta conectores reais — direto do browser quando a
fonte libera CORS, ou via `/api/*` (função serverless) quando não libera ou
exige parsing — e cai automaticamente para datasets mockados realistas e
datados quando a fonte falha. Cada indicador exibe, de forma auditável, sua
data de referência, periodicidade e selo de origem ("API ao vivo" ou "Dados
demonstrativos").

**Ao vivo hoje:**
- Direto do browser (BCB-SGS, BCB Olinda): Selic (meta + histórico), IPCA
  12m, Focus (Selic/IPCA), USD/BRL e EUR/BRL (PTAX), reservas internacionais,
  base monetária e M1-M4, crédito total/inadimplência/spread, resultado
  fiscal primário (Gov. Central e Setor Público) e nominal, última decisão
  do Copom (data/taxas/viés derivados da série da Selic).
- Via `/api/*` (serverless): curva ETTJ (ANBIMA), preços de 6 das 7
  commodities (Yahoo Finance), balanço físico de commodities — produção via
  IBGE-SIDRA/LSPA e exportação via Comex Stat —, composição da Dívida
  Pública Federal por indexador (planilha do Tesouro Transparente) e o
  colchão de liquidez do Tesouro (Reserva de Liquidez + Índice de Liquidez,
  Anexo 6.1 do Relatório Mensal da Dívida).

**Só funciona em produção (Vercel), não em `npm run dev`:** as rotas
`/api/*` só existem quando o Vercel builda o projeto — rodando localmente
com `vite` puro elas respondem 404 e o app cai no fallback mockado
normalmente (comportamento esperado, não é bug). Para testar as functions
localmente, use `vercel dev`.

- `services/macro/types.ts` — contratos de dados de todas as séries.
- `services/macro/connectors/` — um arquivo por fonte externa (browser).
- `services/macro/parsers/` — funções puras de parsing (CSV da ANBIMA, XLSX
  do Tesouro, respostas do IBGE/Comex Stat/Yahoo) — usadas tanto pelas
  functions em `/api` quanto testadas isoladamente em `tests/unit/parsers.test.ts`.
- `services/macro/mocks/` — um arquivo por domínio, fallback determinístico.
- `services/macro/repository.ts` — 1 função por domínio: tenta o conector,
  cai no mock em qualquer falha, nunca rejeita a Promise.
- `services/macro/rules.ts` — motor de regras/limiares → nível de alerta.
- `services/macro/agents/` — motor do "cabo de guerra" (score por agente).
- `api/` — as 5 serverless functions (`ettj`, `commodity-prices`,
  `commodity-balance`, `dpf-composition`, `liquidity-cushion`).

## Rodando localmente

```bash
npm install
npm run dev      # http://localhost:5173 — /api/* não existe aqui, ver nota acima
npm run test     # unitários + integração (Vitest)
npm run build    # type-check + build de produção
```

## Limitações conhecidas

- CNY/BRL e o índice DXY não têm fonte gratuita com CORS aberto nem endpoint
  server-side simples encontrado — permanecem sempre demonstrativos.
- Celulose não tem ticker público/gratuito de preço encontrado (Yahoo
  Finance não cobre) — preço sempre demonstrativo; produção/exportação
  física tem exportação ao vivo (Comex Stat), produção estimada.
- Produção física de açúcar, minério de ferro, celulose e petróleo é
  estimada (IBGE-SIDRA só cobre lavouras — soja, milho e café têm produção
  ao vivo; açúcar processado, minério, celulose e petróleo exigiriam
  CONAB/ANM/ANP, não integrados). Exportação é ao vivo (Comex Stat) para as
  7 commodities.
- O balanço de riscos/vetores citados do Copom (a ata em si) não tem API
  estruturada — só os números da decisão (data/taxas/viés) vêm ao vivo.
- Colchão de liquidez, dinâmica da dívida (emissão/resgates/juros) e fluxo
  cambial seguem demonstrativos — exigiriam parsing de outros relatórios do
  Tesouro/BCB não investigados ainda.
- A cotação de commodities via Yahoo Finance usa um endpoint não-documentado
  (decisão explícita do usuário) — pode mudar ou parar de funcionar sem
  aviso; o fallback mockado cobre esse cenário automaticamente.

## Deployment Protection (ação necessária no Vercel)

O projeto importado pelo dashboard do Vercel vem, por padrão, com
**Vercel Authentication** habilitada em todos os deployments (inclusive
produção) — isso faz a URL pública exigir login na Vercel antes de mostrar
o site, o que contradiz o objetivo de "dashboard público". Para corrigir:
**Project Settings → Deployment Protection** e desabilite a proteção (ou
mude para "Only Preview Deployments", deixando produção sempre pública).
