# Mercadinho da Granja — Controle de Fiado

PWA instalável (React + Vite + Firebase) para controle de fiado. Doc ID do cliente = CPF (só dígitos); login do cliente usa e-mail fictício `{cpf}@mercadinho.app`.

## Rodar local
```
npm install
npm run dev
```

## Criar o 1º admin (uma vez, manual)
1. Firebase Console → Authentication → cadastrar um usuário com e-mail/senha real do admin.
2. Firestore → criar documento em `admins/{uid}` (uid copiado do Authentication), com qualquer campo, ex: `{ nome: "Admin" }`.

## Regras Firestore
Publicar o conteúdo de `firestore.rules` no console (Firestore → Regras).

## Deploy (Firebase Hosting)
```
npm run build
firebase deploy --only hosting
```
Ou publique `dist/` em Vercel/Netlify.

## Fluxo
- **Admin** cadastra cliente (nome + CPF) → cria login do cliente automaticamente, senha inicial = 6 primeiros dígitos do CPF (mostrada na tela para repassar ao cliente).
- Admin lança compras (soma) e pagamentos (abate) por cliente.
- Cliente loga com CPF + senha e só visualiza seu saldo/histórico (somente leitura).

## Instalar como app
No navegador (celular ou desktop), abrir o site e usar "Instalar app" / "Adicionar à tela inicial". O ícone é a logo do Mercadinho.
