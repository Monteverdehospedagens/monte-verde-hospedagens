// Esta é a aba "Mapeamento": um guia dentro do próprio sistema, escrito em
// português simples, para a Brenda (e qualquer outra pessoa da recepção)
// saber como usar o app. O conteúdo vai crescendo conforme cada etapa
// do sistema for sendo construída.

interface Secao {
  titulo: string;
  itens: string[];
}

const SECOES: Secao[] = [
  {
    titulo: "Como entrar no sistema",
    itens: [
"Desde a Etapa 9, o endereço é o domínio próprio: monteverdehospedagens.com.br mostra o site público, que qualquer visitante vê sem precisar entrar com senha.",
      "O seu painel (o que só a pousada usa) fica em monteverdehospedagens.com.br/admin. Se o atalho salvo na tela inicial do seu celular ainda aponta pro endereço antigo (monte-verde-gestao.vercel.app/admin), apague esse atalho e crie um novo com o endereço certo.",
      "Em /admin, digite o e-mail e a senha cadastrados.",
      "Se errar a senha, não tem problema: tente de novo com calma.",
    ],
  },
  {
    titulo: "Onde fica cada coisa (dentro de /admin)",
    itens: [
      "Painel: visão geral do mês (hoje, alertas, ocupação dos quartos, ranking e previsão).",
      "Calendário: quartos e kitnetes dia a dia, com as cores de disponível/ocupado/check-in/check-out.",
      "Reservas: cadastrar reservas, calcular o valor automaticamente e fazer check-in, check-out e pagamento.",
      "Indicadores: números do negócio mês a mês e previsão para o ano que vem, só para quem é administrador.",
      "Hóspedes: cadastro, frequência e histórico de visitas de cada pessoa.",
      "Financeiro: o livro-caixa — entradas, saídas, retiradas e poupança, só para administrador.",
      "Quartos: cadastro e preços dos quartos/kitnetes.",
      "Mensagens: edite aqui os dados da pousada (WhatsApp, e-mail, Pix, endereço) e os textos das mensagens automáticas de WhatsApp, sem precisar entrar no Supabase. Só para administrador.",
      "Mapeamento: esta página — o guia de uso.",
    ],
  },
  {
    titulo: "Site público e pré-reservas (Etapa 6)",
    itens: [
      "O site público (endereço principal, sem /admin) tem as páginas Início, Quartos, Disponibilidade, Como chegar, Contato e Ficha de cadastro — qualquer visitante vê, sem precisar de login.",
      "Importante: nenhum quarto aparece no site sozinho. Vá em Quartos, abra cada quarto que quiser oferecer pela internet e marque a opção 'Publicar no site público' (dá pra escolher quais sim e quais não).",
      "Ainda em Quartos, dá pra escrever as comodidades de cada um (ex.: Wi-Fi, Ar-condicionado), separadas por vírgula — elas aparecem como selinhos na página do quarto no site.",
      "Na página Disponibilidade, o hóspede escolhe as datas e quantas pessoas, vê os quartos livres com o preço já calculado e pode 'Pedir reserva' preenchendo nome, WhatsApp, CPF, e-mail e cidade.",
      "Esse pedido entra no seu painel (em Reservas) como 'Pré-reserva', com a tag 'Pedido pelo site'. Abra a reserva e toque em 'Confirmar pré-reserva' para virar uma reserva confirmada de verdade.",
      "As datas do pedido ficam seguras por um tempo (24 horas, configurável) enquanto você não confirma. Se ninguém confirmar a tempo, o sistema cancela sozinho e libera as datas de novo.",
      "A Ficha de cadastro do site é a mesma de sempre, só que o hóspede preenche pela internet e os dados já chegam direto no seu cadastro de Hóspedes.",
      "As fotos dos quartos no site ainda não foram implementadas — por enquanto aparece um ícone no lugar da foto; isso pode ser adicionado depois, se você quiser.",
      "O aviso automático no seu WhatsApp toda vez que chegar um pedido pelo site só chega na Etapa 8 — até lá, é preciso abrir o painel de vez em quando pra ver se chegou pedido novo.",
    ],
  },
  {
    titulo: "Sincronização com o Airbnb (Etapa 7)",
    itens: [
      "Pra cada quarto que você também anuncia no Airbnb, abra o quarto em Quartos e cole o link do calendário do Airbnb no campo 'Link do calendário do Airbnb (importar)'. No Airbnb: Calendário → Disponibilidade → Conectar calendários → Exportar calendário.",
      "No mesmo quarto (depois de salvo uma vez) aparece um link pra copiar e colar no Airbnb, em 'Importar calendário' — isso bloqueia lá as datas que você já vendeu direto ou pelo site, pra não dar reserva dupla.",
      "As reservas que vêm do Airbnb chegam no seu painel com o nome 'Reserva Airbnb' e uma tag amarela 'Completar nome, hóspedes e valor' — o Airbnb só manda as datas, não manda nome nem valor. Abra a reserva e preencha o resto, igual você já faz com qualquer reserva.",
      "Tem um botão '🔄 Sincronizar Airbnb' no topo da página Quartos — toque nele quando quiser forçar uma atualização na hora, em vez de esperar.",
      "Fora isso, o sistema tenta sincronizar sozinho uma vez por dia (de madrugada). O ideal seria a cada 30 minutos, mas isso só é possível num plano pago da Vercel — por enquanto, use o botão de sincronizar quando precisar ter certeza.",
      "O próprio Airbnb demora até umas 3 horas pra atualizar o calendário que você colou lá. Nesse intervalo existe um pequeno risco de alguém reservar o mesmo quarto nos dois lugares ao mesmo tempo — é raro, mas pode acontecer.",
      "Pra isso tudo funcionar, duas 'senhas' novas precisam ser configuradas na Vercel (Settings → Environment Variables) — se aparecer erro ao sincronizar, é sinal de que falta configurar isso; me chama que eu te explico o passo a passo.",
    ],
  },
  {
    titulo: "WhatsApp automático e avisos por e-mail (Etapa 8)",
    itens: [
      "O sistema prepara sozinho mensagens de WhatsApp pro hóspede: confirmação da reserva, lembrete de pagamento pendente na véspera do check-in (com a chave Pix, só se ainda estiver 'pendente' na reserva), boas-vindas no dia da chegada (já com as instruções de check-in que você cadastrar no quarto) e agradecimento no dia da saída.",
      "Quando você toca em 'Confirmar pré-reserva' em Reservas, já aparece na hora uma telinha com a mensagem pronta e um botão 'Abrir no WhatsApp' pra mandar pro hóspede. Lembrete, chegada e despedida são checados sozinhos uma vez por dia, de manhã — só funcionam se o 'WhatsApp' do hóspede estiver preenchido na reserva.",
      "Os avisos que são só pra você (pedido novo pelo site, e um resumo de manhã com quem chega hoje, quem sai hoje e quantas reservas confirmadas tem no total) vão por e-mail, pro endereço monteverde487@gmail.com, assim que a conta da Resend (resend.com) estiver configurada — é de graça e simples de criar, sem precisar de WhatsApp Business API.",
      "Enquanto a Resend não estiver configurada, esses dois avisos (pedido novo e resumo) caem numa caixinha '📨 Mensagens de WhatsApp pra enviar' no topo da página Reservas, com um botão 'Abrir' e um ✓ pra marcar como enviado — assim nada se perde.",
      "Se um dia você quiser que as mensagens pro hóspede também saiam 100% sozinhas (sem abrir o WhatsApp manualmente), dá pra conectar uma conta de verdade na API do WhatsApp (Z-API ou Meta) — me chama que eu te explico o passo a passo.",
      "Os textos de cada mensagem, e os dados da pousada (WhatsApp, e-mail, Pix, endereço), dá pra editar direto na aba Mensagens — sem precisar entrar no Supabase.",
    ],
  },
  {
    titulo: "Como usar o Painel",
    itens: [
      "Use as setinhas (‹ ›) no topo para trocar de mês.",
      "O cartão 'Hoje' mostra quem chega e quem sai hoje, e quantos quartos estão ocupados ou livres.",
      "Os alertas avisam check-in amanhã, pagamento pendente, quarto de diária sem reserva na próxima semana e aluguel mensal atrasado.",
      "A lista de quartos mostra a ocupação de cada um no mês — toque num quarto pra ver o histórico dos últimos 6 meses dele.",
      "Mais embaixo: ranking dos quartos mais reservados no ano, de onde vem a receita (por canal), evolução do lucro mês a mês, maiores despesas e a previsão de ocupação/receita dos próximos dias.",
    ],
  },
  {
    titulo: "Como usar os Indicadores",
    itens: [
      "Esta página é só para administrador — pensada pra apresentar os números do negócio (tem um botão 'Modo apresentação' que esconde o menu e usa a tela toda).",
      "Só entram nos números os meses já fechados (o mês atual, ainda em andamento, não entra — só aparece como estimativa lá na previsão).",
      "Logo no topo: faturamento, despesas, lucro e margem do período todo, com a média por mês.",
      "'Divisão do lucro' mostra quanto foi pra cada sócio e quanto foi pra poupança, e quantos dias de despesa a poupança cobre.",
      "A barra de atalhos (os mesinhos) leva direto pro bloco daquele mês, mais embaixo na página.",
      "Cada mês tem um bloco com os números dele e um resumo em frases, tipo um texto pronto pra explicar o mês.",
      "No fim da página: previsão para o ano que vem, em 3 cenários (conservador, realista, otimista) — dá pra mudar o IPCA usado na conta.",
    ],
  },
  {
    titulo: "Como usar o Financeiro",
    itens: [
      "Use as setinhas (‹ ›) no topo para ver outro mês. O histórico de janeiro a novembro de 2026 já está todo lançado.",
      "Os 4 cartões de cima mostram faturamento, despesas, lucro e margem do mês escolhido.",
      "O quadro amarelo sugere como dividir o lucro em 3 partes (dois sócios + poupança).",
      "Use os botões '+ Saída', '+ Entrada avulsa', '+ Retirada' e '+ Poupança' para lançar algo novo — a categoria/canal já vem sugerido pelo que você escreve na descrição, mas pode mudar se precisar.",
      "Quando uma reserva é marcada como paga, o lançamento de entrada aparece aqui sozinho — não precisa lançar de novo.",
      "'Importar planilha (CSV)' serve para trazer de uma vez um mês inteiro vindo do Excel/Google Sheets: salve a planilha como CSV com as colunas data, descricao, entrada, saida e envie o arquivo.",
      "Toque em qualquer lançamento da lista para editar ou excluir.",
    ],
  },
  {
    titulo: "Como usar Hóspedes",
    itens: [
      "Os números do topo mostram quantas pessoas já se hospedaram, quantas voltaram, quantos cadastros existem e a média de vezes por hóspede.",
      "O selo mostra se a pessoa é Nova (1ª vez), Voltou (2 a 4 vezes) ou Fiel (5 vezes ou mais).",
      "Os nomes vêm tanto das reservas feitas no sistema quanto do histórico antigo da planilha — mesmo quem nunca teve cadastro aparece na lista, marcado como 'sem cadastro'.",
      "Toque no nome de alguém pra ver todas as visitas dela, o quarto preferido e o canal mais usado.",
      "Use 'Criar cadastro' pra completar a ficha de alguém que ainda não tem uma (CPF, WhatsApp, data de nascimento etc.).",
      "Se a mesma pessoa aparecer duas vezes com o nome escrito diferente (ex.: 'Rafafel' e 'Rafael Fioravante'), use 'Mesclar hóspedes' pra juntar os dois em um só.",
    ],
  },
  {
    titulo: "Se aparecer 'sem conexão'",
    itens: [
      "Verifique se o celular/computador está com internet (Wi-Fi ou dados móveis).",
      "Espere alguns segundos e tente recarregar a página.",
      "Se o problema continuar, me avise (Claude) para a gente verificar juntos.",
    ],
  },
  {
    titulo: "As contas por trás do sistema",
    itens: [
      "GitHub (conta Monteverdehospedagens): é onde o código do sistema fica guardado, como um cofre. Entrar é feito com e-mail/senha ou 'Continuar com GitHub'.",
      "Vercel (projeto chamado 'monte-verde-gestao'): é quem pega o código do GitHub e publica o site, deixando ele no ar. Login também é 'Continuar com GitHub'.",
      "Supabase (projeto chamado 'Monte Verde Gestão'): é o banco de dados — onde ficam guardados reservas, hóspedes, financeiro etc. Login também é 'Continuar com GitHub'.",
      "Resend (resend.com): manda os e-mails de aviso pra você (pedido novo, resumo do dia). Login com o Google, usando monteverde487@gmail.com.",
      "KingHost (revenda do domínio .com.br): onde o domínio monteverdehospedagens.com.br foi registrado e onde ficam as configurações de DNS dele, caso precise mexer de novo um dia.",
      "As contas da GitHub, Vercel e Supabase foram criadas com o login do GitHub da pousada, então entrar em qualquer uma delas usa a mesma conta. Resend e KingHost têm login próprio.",
      "Se o site parecer 'travado' numa versão antiga depois de uma mudança, normalmente é só esperar 1 ou 2 minutos: a Vercel publica uma versão nova sozinha sempre que o código muda.",
    ],
  },
  {
    titulo: "Domínio próprio (Etapa 9)",
    itens: [
      "O site e o painel agora vivem em monteverdehospedagens.com.br (o painel em /admin), registrado na KingHost e apontado pra Vercel.",
      "O endereço antigo (monte-verde-gestao.vercel.app) continua funcionando do mesmo jeito — é só um apelido a mais pro mesmo sistema — mas o oficial agora é o domínio próprio.",
      "O domínio foi registrado por 2 anos. Perto do vencimento (22/12/2028), a KingHost avisa por e-mail pra renovar, pra não perder o endereço.",
    ],
  },
];

export default function MapeamentoPage() {
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="titulo-secao text-2xl text-olive mb-1">Mapeamento</h1>
      <p className="text-sm text-ink-light/70 mb-6">
        Guia simples de como usar o sistema da Monte Verde Hospedagens.
      </p>

      <div className="flex flex-col gap-5">
        {SECOES.map((secao) => (
          <div
            key={secao.titulo}
            className="bg-card-light rounded-xl p-5 border border-black/5"
          >
            <h2 className="font-medium text-olive mb-3">{secao.titulo}</h2>
            <ul className="list-disc list-inside space-y-1.5 text-sm text-ink-light/90">
              {secao.itens.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
