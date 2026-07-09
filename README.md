# Easy Booking - Painel de Controle e Link do Cliente

Este projeto é um sistema completo e moderno de reservas (**Easy Booking**) desenvolvido com **React (Vite) + Tailwind CSS** no frontend, e um servidor robusto em **Node.js (Express)** no backend, sincronizado em tempo real com o **Firebase Firestore**.

## 🚀 Como subir no seu GitHub e implantar (Deploy)

O código foi totalmente otimizado para que você possa exportá-lo e implantá-lo com extrema facilidade em plataformas como **Render** (recomendado para servidores persistentes de forma gratuita) ou **Vercel**.

### Passo 1: Baixar e Enviar para o GitHub

1. Baixe os arquivos do projeto (ou exporte diretamente do AI Studio para o GitHub).
2. Se estiver subindo manualmente no seu terminal, navegue até a pasta do projeto e execute:
   ```bash
   git init
   git add .
   git commit -m "feat: easy booking completo com qr code e painel verde"
   git branch -M main
   git remote add origin <LINK_DO_SEU_REPOSITORIO_GITHUB>
   git push -u origin main
   ```

---

### Passo 2: Hospedagem Recomendada (Render) - Gratuito e Persistente

O **Render** é ideal para este projeto pois ele mantém o servidor Express rodando de forma contínua em segundo plano.

1. Crie uma conta gratuita em [render.com](https://render.com).
2. Clique em **New** e selecione **Web Service**.
3. Conecte sua conta do GitHub e selecione o repositório do **Easy Booking**.
4. Configure os campos de Deploy assim:
   - **Language/Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
5. No painel de configurações do seu serviço no Render, clique em **Environment** e adicione as seguintes variáveis de ambiente:
   - `NODE_ENV`: `production`
   - `GEMINI_API_KEY`: *(Opcional)* Sua chave de API da Gemini (para o assistente de IA).
   - *(Opcional)* Se você não quiser expor o arquivo `firebase-applet-config.json` no GitHub, você pode excluí-lo do commit e colar todo o conteúdo dele na variável de ambiente `FIREBASE_CONFIG`. O servidor está programado para ler automaticamente dessa variável se o arquivo não estiver presente!

---

### Passo 3: Hospedagem Alternativa (Vercel)

Se você preferir hospedar na **Vercel**, você precisará configurar o backend como uma Serverless Function ou hospedar somente a parte estática do frontend de forma totalmente gratuita.

Para o frontend puro (Visualização e Reserva do Cliente):
1. Importe o projeto no painel da [Vercel](https://vercel.com).
2. A Vercel detectará que é um projeto Vite e aplicará as configurações ideais automaticamente.
3. Adicione suas variáveis de ambiente caso necessário.

---

## 🎨 Características do Projeto
- **Visual Verde Elegante**: Interface personalizada com tons sofisticados de verde folha e areia, alinhados com o tema de chácaras e refúgios.
- **Gerador de QR Code Embutido**: O painel administrativo gera e permite baixar dinamicamente um QR Code exclusivo para cada imóvel, facilitando o acesso direto dos clientes pelo celular.
- **Sincronização Cloud Real-time**: Reservas, avaliações, mensagens do chat, datas de calendário bloqueadas e preços sazonais são armazenados diretamente no **Firebase Firestore**, garantindo que nenhum dado seja perdido.
- **Compilação Monolítica Otimizada**: Utiliza `esbuild` para empacotar o backend de forma limpa no formato CommonJS, mitigando problemas comuns de importação de módulos ES na nuvem.
