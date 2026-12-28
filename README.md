# Central da Staff | Sampa

Portal interno da equipe Staff da Sampa, com autenticação Discord e integração com a API hospedada.

## Tecnologias
- HTML sem framework
- CSS responsivo com temas escuro e claro
- JavaScript puro
- API do Assistente Sampa hospedada em Bot-Hosting
- Publicação estática pelo GitHub Pages

## Estrutura
- `index.html`: estrutura, navegação e páginas do portal
- `assets/css/style.css`: identidade visual, componentes, temas e responsividade
- `assets/js/app.js`: autenticação, navegação, dados, gráficos e operações da Central
- `assets/js/config.js`: URL pública da API (não contém credenciais)

## Áreas
- Meu Painel, atividade pessoal e comunicados
- Central de Tickets, estatísticas e rankings
- Auditoria e diretório da equipe
- Sugestões para o bot e avaliações
- Funções administrativas e ferramentas de autoridade, conforme as permissões retornadas pela API

## Segurança
O navegador não é a fonte de autorização. Toda rota administrativa deve validar a sessão e as permissões no backend. Não armazene tokens, chaves, senhas ou credenciais neste repositório. A sessão atual é mantida no armazenamento local do navegador; proteja todos os pontos de entrada contra XSS e mantenha validação e autorização no servidor.

## Publicação
O GitHub Pages publica a branch `Botsampa`, pasta raiz. A URL da API é pública e não deve conter segredos.
