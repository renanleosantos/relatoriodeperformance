# PWA Financeiro — versão organizada com mecanismo preservado

Remontada a partir do `index.html` completo e `index-extractor-core.js` originais, sem alterar a pasta-fonte anterior.

## Abrir diretamente
Abra `index.html` com duplo clique. Os scripts são clássicos, carregados sequencialmente e por caminhos relativos; portanto, não dependem de imports ES modules, que os navegadores bloqueiam em `file://`. O núcleo funcional (Controle Financeiro, Visão Geral, Patrimônio, Data Center/Clear e Performance/ledger) foi preservado.

## Executar/build com Vite
Rode `npm install`; `npm run dev` inicia desenvolvimento e `npm run build` gera `dist/`. O Vite processa o CSS e copia os scripts clássicos ao build para conservar o carregamento local.

## GitHub Pages e PWA
Para publicar sem build, envie o conteúdo desta pasta para a raiz do repositório e configure o GitHub Pages para servir a raiz. Para publicar o build, gere `dist/` com `npm run build` e configure a publicação para usar essa pasta. Os caminhos são relativos para funcionar também em repositórios de projeto.

O `manifest.json`, `sw.js` e os ícones `icon-192.png`/`icon-512.png` habilitam a instalação e o cache offline quando o app é servido por HTTPS (como no GitHub Pages) ou em `localhost`. O duplo clique em `index.html` continua funcionando para uso local, mas navegadores não ativam service worker nem instalação PWA em `file://`. Faça uma primeira visita online e depois recarregue o app para que o service worker controle a página e armazene os recursos. O app e seus arquivos locais ficam disponíveis offline; bibliotecas e fontes externas via CDN são guardadas quando carregadas online sob controle do worker.

## Estrutura
- `index.html`: UI original e carregamento do mecanismo na ordem original.
- `src/css/app.css`: CSS extraído literalmente.
- `src/js/core.js`: IIFE original, mantendo estado, Controle Financeiro, Patrimônio e IA interna no mesmo escopo lexical.
- `src/js/dados.js`: Data Center/Clear.
- `src/js/performance.js`: Performance/ledger.
- `src/js/index-extractor-core.js`: extrator Clear.

As rotinas de state, Patrimônio e IA não foram artificialmente separadas porque compartilham estado privado. A divisão respeita os limites já existentes e não reescreve cálculos nem handlers.

Os ícones PWA usam a mesma marca verde/preta já presente no HTML. Chart.js, PDF.js e fontes continuam carregados dos CDNs originais; após serem buscados online sob controle do service worker, podem ser reutilizados do cache offline.
