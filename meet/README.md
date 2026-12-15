# Unifique Meet

Frontend Next.js para o LiveKit self-hosted. As cinco salas usam os identificadores `privado`, `analistas`, `war-room`, `suporte` e `reuniao-geral`.

## Desenvolvimento

```bash
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000). Para usar um LiveKit local, defina `NEXT_PUBLIC_WS_URL=ws://127.0.0.1:7880` em `.env.development.local`.

## Configuração do container do frontend

Defina as variáveis públicas antes de executar `npm run build`. O Next.js insere os valores no bundle entregue ao navegador.

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_WS_URL` | URL do LiveKit acessível pelo navegador para acesso por código. Por padrão, usa a origem do Meet. O Nginx encaminha `/rtc` para o LiveKit. |
| `NEXT_PUBLIC_LIVEKIT_TOKEN_ENDPOINT` | Endpoint autenticado opcional, de preferência publicado na mesma origem do Meet. Quando configurado, o lobby pede o nome e solicita o token ao endpoint. |

Sem endpoint, o código de acesso é um JWT LiveKit emitido para o participante e a sala escolhida. Com endpoint, o frontend envia um POST JSON com `room_name` e `participant_name` e espera receber `server_url` e `participant_token`. O backend autentica a sessão, autoriza o acesso à sala e emite um token de curta duração. As credenciais de assinatura ficam no backend.

Depois de compilar, inicie o frontend com `npm run start`.

[Autenticação no LiveKit](https://docs.livekit.io/frontends/build/authentication/)
