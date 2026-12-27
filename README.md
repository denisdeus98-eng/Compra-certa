# Compra Certa — PWA inicial

Aplicativo web instalável (PWA), sem assinatura e sem dependências externas.

## Funcionalidades
- Criar várias listas, renomear e excluir.
- Adicionar produtos, quantidade, unidade, categoria e preço unitário.
- Marcar/desmarcar produtos e acompanhar progresso.
- Calcular total estimado.
- Filtrar por categoria.
- Compartilhar lista pelo menu nativo quando disponível.
- Salvar dados localmente no aparelho e cache offline via Service Worker.

## Como publicar gratuitamente
Hospede todos os arquivos desta pasta em um serviço de hospedagem estática com HTTPS. Exemplos: GitHub Pages ou Cloudflare Pages. Depois abra o endereço HTTPS no Chrome Android e escolha Menu > Adicionar à tela inicial / Instalar app.

## Limitações
Os dados ficam no armazenamento local do navegador. Não há login, nuvem, sincronização familiar nem backup automático nesta versão. Limpar os dados do navegador pode apagar listas. O histórico é a própria coleção de listas salvas; a aba Histórico é apenas indicativa nesta versão.

Para publicar como app nativo nas lojas, será necessária uma etapa posterior de empacotamento, testes e contas de desenvolvedor.
