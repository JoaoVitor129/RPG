# A Última Colheita · Central do Mestre

Ferramenta estática para consultar Santa Aurora e apresentar as 14 evidências originais da campanha. A interface tem três abas, **Mapa**, **Pistas** e **Fotos**.

## Executar

Requisitos: Node.js 22 e npm. No diretório do repositório:

```sh
npm ci
npm run dev
```

Abra o endereço informado pelo Vite. Para gerar e inspecionar o build estático:

```sh
npm run build
npm run preview
```

## Usar em mesa

- Em **Mapa**, alterne entre dia e noite, aproxime e arraste a ilustração original. Selecione um dos 14 locais numerados.
- Na entrada, no cemitério e na árvore ancestral, abra pistas complementares e itens direto pelo painel do mapa. Cada achado traz onde procurar, teste sugerido e dificuldade. O progresso é salvo junto com os achados opcionais das plantas.
- Em **Pistas**, busque pelo nome ou código P01 a P14. O filtro de descoberta usa o mesmo progresso do mapa. **Redefinir descobertas** pede confirmação.
- Consulte as conversas com NPCs pelo local no **Mapa** ou pela seção **Consultar NPCs e testes** em **Pistas**. Cada conversa traz abordagem, teste, DT sugerida, sucesso, falha e atalhos às pistas relacionadas.
- Em **Fotos**, abra e apresente as cinco plantas e a imagem do espantalho. Cada imagem também está disponível no painel do local correspondente.
- Em **Fotos → Mestre**, abra uma planta e toque no código sobre o local da pista para abrir a evidência. Os pontos são referências para a mesa e aparecem somente na visão do mestre.
- Marque a descoberta no próprio visualizador. Os marcadores verdes com ✓ indicam pistas ou achados encontrados. Os achados opcionais dos interiores têm progresso separado das 14 evidências originais.
- Abra uma evidência para vê-la em fundo preto. Use os controles de zoom, reposicione a imagem ampliada e feche com Esc. **Apresentar aos jogadores** abre uma janela que exibe apenas o arquivo enviado. Use o botão de monitor riscado para apagar essa janela. A apresentação do mapa pede confirmação, pois a legenda impressa faz parte da imagem.
- O progresso de descoberta e o período do mapa ficam no localStorage deste navegador. O histórico da antiga aplicação continua no IndexedDB, fora do fluxo da nova interface. A lista nova começa a partir das descobertas registradas nesta versão.

## Acervo e referências

| Material                     | Origem                                                              | Estado                                      |
| ---------------------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| Mapa diurno de Santa Aurora  | PNG original fornecido, 1536 × 1024                                 | `public/assets/maps/santa-aurora-dia.png`   |
| Mapa noturno de Santa Aurora | PNG original fornecido, 1536 × 1024                                 | `public/assets/maps/santa-aurora-noite.png` |
| P01 a P14                    | WebP individuais extraídos sem recodificação do acervo já existente | `public/assets/clues/`                      |
| PDF do mestre                | Referência esperada em `referencias/`                               | Pendente                                    |
| PDF dos jogadores            | Referência esperada em `referencias/`                               | Pendente                                    |

O vínculo de cada pista com os locais está em `src/investigation/data.ts`, com base no cadastro anterior. Os dez primeiros marcadores seguem os números das duas imagens originais. Os pontos 11 a 14 são referências aproximadas para a casa abandonada, entrada da cidade, cemitério e árvore ancestral. As informações oficiais da campanha devem ser conferidas com os PDFs.

A janela dos jogadores recebe apenas o identificador do mapa ou da evidência. Como o site é estático, os arquivos publicados podem ser lidos por quem acessar o endereço. Para manter as referências e notas privadas, execute o app localmente e compartilhe somente a janela de apresentação. Mantenha os PDFs fora de `public/` e de commits para repositórios públicos.

## Verificar

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Para usar o Edge instalado no Windows, defina `$env:ORDO_BROWSER_CHANNEL = 'msedge'` antes de rodar o Playwright. O Playwright executa `e2e/investigacao.spec.ts`. Os testes de versões anteriores permanecem como referência.

## Publicar no GitHub Pages

1. Em **Settings → Pages**, escolha **GitHub Actions** como origem.
2. Depois de autorizar a publicação, envie as alterações para `main`. O workflow `.github/workflows/deploy.yml` executa as validações, o Playwright e o build antes de publicar `dist/`.
3. O mesmo workflow pode ser acionado em **Actions → GitHub Pages → Run workflow**. O Vite usa base relativa e as duas telas usam URLs com hash, adequadas ao subdiretório do repositório.

## Arquivos principais

- `src/investigation/` reúne dados, mapa, galeria, apresentação, preferências e estilos.
- `public/assets/` reúne os PNGs originais e as 14 imagens individuais.
- `e2e/investigacao.spec.ts` cobre mapa, galeria, descoberta e apresentação.
- `src/main.tsx`, `index.html`, `vite.config.ts` e `.github/workflows/deploy.yml` conectam a nova interface ao projeto existente.
- `SPEC.md` contém a especificação desta versão.
