# 🃏 YGO Card Bot v2

Bot de Discord estilo Mudae para sortear cartas Yu-Gi-Oh.

## ⚡ Instalação

### 1. Node.js 18+
Baixe em https://nodejs.org

### 2. Crie o bot no Discord
1. Acesse https://discord.com/developers/applications
2. New Application → Bot → Add Bot
3. Ative **Message Content Intent** e **Server Members Intent**
4. Copie o **Token**
5. OAuth2 → URL Generator → Scopes: `bot` + `applications.commands`
6. Permissões: `Send Messages`, `Embed Links`
7. Cole o link gerado no navegador para convidar ao servidor

### 3. Configure
Edite `config.json`:
```json
{
  "token": "SEU_TOKEN_AQUI",
  "adminRoleId": "ID_DO_CARGO_ADMIN"
}
```

### 4. Instale e inicie
```bash
npm install
node index.js
```

---

## 🎮 Comandos

### Jogadores
| Comando | Descrição |
|---------|-----------|
| `/roll` | Sorteia 1 carta (seleciona pacote primeiro) |
| `/pack` | Abre pacote completo |
| `/useticket` | Usa um bilhete |
| `/colecao` | Sua coleção de cartas |
| `/tickets` | Seus bilhetes |
| `/stats` | Estatísticas |
| `/packs` | Lista pacotes disponíveis |

### Admins
| Comando | Descrição |
|---------|-----------|
| `/admin addpack` | Cria um pacote |
| `/admin addcard` | Adiciona carta ao pacote |
| `/admin editcard` | Edita imagem/descrição de carta |
| `/admin listcards` | Lista cartas de um pacote com IDs |
| `/admin allcards` | **TODAS as cartas de todos os pacotes** |
| `/admin removecard` | Remove carta |
| `/admin removepack` | Remove pacote |
| `/admin giveticket` | Dá bilhetes a um usuário |

---

## 🖼️ Como adicionar imagens nas cartas
```
/admin addcard pacote:classic nome:Blue-Eyes raridade:ur imagem:https://url-da-imagem.jpg
```
Ou edite uma carta existente:
```
/admin editcard id:dm_blueyes imagem:https://url-da-imagem.jpg
```

## 🎲 Raridades (sem cooldown!)
| Raridade | Chance |
|----------|--------|
| ⚪ Comum | 73.3% |
| 🔵 Rara | 22.0% |
| ⭐ Super Rara | 3.7% |
| 💎 Ultra Rara | 1.0% |
| 🌟 Secreta | 0.06% |

## 🎫 Bilhetes
Admins dão com `/admin giveticket @user tipo:ur quantidade:1`
Players usam com `/useticket tipo:ur`
