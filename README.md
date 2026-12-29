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


## Identidade visual e marca
- A logo oficial usada no portal fica centralizada em `assets/brand/sampa-logo.webp`.
- Para trocar a marca futuramente, substitua esse arquivo mantendo o mesmo caminho e nome. Cabeçalho, tela de acesso, avatar padrão, favicon e destaque do painel usam esse ativo compartilhado.
- Elementos sazonais devem ser mantidos em classes próprias no fim de `assets/css/style.css`, sem alterar a identidade-base nem duplicar arquivos de logo.
- A decoração de Ano Novo 2027 está isolada nas classes `.new-year-banner` e nos refinamentos de tema associados, facilitando sua remoção ou substituição após a campanha.
