# KeywordAlerts

A [Vencord](https://vencord.dev) plugin. Get a notification when someone says a word you care about (your name, a game, "giveaway"...) in any server.

🇧🇷 [Leia em português](#português)

## Features

- Keywords separated by commas or lines, with whole-word matching or `/regex/` patterns
- Right-click a server → **Keyword alerts here** to turn it off for that server
- Optional alerts for DMs, ignores bots and the channel you're already reading
- `/keywords` shows the last 100 matches with the word highlighted; click to jump to the message

## Installation

Third-party plugins need Vencord built from source ([official guide](https://docs.vencord.dev/installing/custom-plugins/)).

1. Clone Vencord and run `pnpm install`.
2. Put this repository's files in `Vencord/src/userplugins/keywordAlerts/`.
3. Run `pnpm build`, then `pnpm inject`.
4. Restart Discord and turn the plugin on under Settings → Vencord → Plugins.

---

## Português

Plugin para o [Vencord](https://vencord.dev). Receba uma notificação quando alguém escrever uma palavra que você escolher (seu nome, um jogo, "sorteio"...) em qualquer servidor. Clique com o botão direito num servidor para desligar nele, e use `/keywords` para ver as últimas mensagens encontradas.

### Instalação

Plugins de terceiros exigem o Vencord compilado do código-fonte ([guia oficial](https://docs.vencord.dev/installing/custom-plugins/)). Coloque os arquivos deste repositório em `Vencord/src/userplugins/keywordAlerts/`, rode `pnpm build` e `pnpm inject`, reinicie o Discord e ative o plugin em Configurações → Vencord → Plugins.

---

Made by **lucas.vmm** with help from Claude Code. More plugins: [github.com/lvmmkkj](https://github.com/lvmmkkj). Licensed under [GPL-3.0](LICENSE).

---

<!-- assinatura -->
Feito por **Lucas Vinicius de Moura Medeiros** ([lvmmkkj](https://github.com/lvmmkkj) · yngs_ · yngskkj · yangss666 · lucas.vmm) · [yngs.dev](https://yngs.dev)
