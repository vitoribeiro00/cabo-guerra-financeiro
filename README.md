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
(BCB-SGS, BCB Olinda/Expectativas e Olinda/PTAX) e cai automaticamente para
datasets mockados realistas e datados quando a fonte falha, está fora do ar
ou bloqueia a requisição (CORS). Cada indicador exibe, de forma auditável,
sua data de referência, periodicidade e selo de origem ("API ao vivo" ou
"Dados demonstrativos").

Ao vivo hoje: Selic (meta + histórico), IPCA 12m, Focus (Selic/IPCA),
USD/BRL e EUR/BRL (PTAX), reservas internacionais, base monetária e M1-M4,
crédito total/inadimplência/spread, resultado fiscal primário (Gov. Central
e Setor Público) e nominal, e os números da última decisão do Copom
(derivados da própria série da Selic — data, taxas, viés). Tudo com fallback
automático quando a fonte falha.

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

- O CKAN do Tesouro Transparente (composição da DPF) bloqueia CORS para
  origens arbitrárias no navegador — por design da arquitetura 100%
  client-side, esse domínio sempre cai para o fallback mockado (rotulado na
  UI). CNY/BRL e o índice DXY também não têm fonte gratuita com CORS aberto
  encontrada — permanecem sempre demonstrativos.
- ETTJ/DI futuro, o balanço de riscos/vetores citados do Copom (a ata em si
  não tem API estruturada — só os números da decisão vêm ao vivo), colchão
  de liquidez, dinâmica da dívida, commodities e fluxo cambial não têm API
  pública simples para fetch direto do browser — são sempre dados
  demonstrativos, claramente rotulados.
