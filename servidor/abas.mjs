// As abas da planilha: nome de cada coluna, formato e, quando é conta, a fórmula.
// O site acha as colunas pelo título da primeira linha, em qualquer ordem.
// Formatos: t texto, n número, $ reais, d data, h data e hora.
const S = ';' // aceito pelo Google em qualquer idioma da planilha
const doc = {
  'Inscrições': [
    ['id_inscricao', 't'], ['data_inscricao', 'h'], ['nome', 't'], ['situacao', 't', 'f'], ['valor_total', '$'], ['valor_pago', '$', 'f'], ['saldo', '$', 'f'],
    ['recebeu_de', 't', 'f'], ['transferiu_para', 't', 'f'], ['situacao_manual', 't'], ['forma_pagamento', 't'], ['numero_parcelas', 'n'], ['dia_vencimento', 'n'],
    ['documento_tipo', 't'], ['documento_numero', 't'], ['email', 't'], ['cod_pais', 't'], ['telefone', 't'], ['cidade_pais', 't'], ['grupo_escolha', 't'], ['csa', 't'],
    ['possui_deficiencia', 't'], ['descricao_necessidades', 't'], ['interesse_transfer', 't'], ['grupo_pessoas_observacoes', 't'],
    ['como_soube', 't'], ['como_soube_dia_whatsapp', 't'], ['indicado_por', 't'], ['maior_idade', 't'], ['aceite_lgpd', 't'], ['aceite_desistencia', 't'],
    ['teste', 't'],
  ],
  'Parcelas': [
    ['id_parcela', 't'], ['id_inscricao', 't'], ['nome', 't'], ['numero', 'n'], ['total_parcelas', 'n'], ['vencimento', 'd'], ['valor', '$'], ['falta', '$', 'f'], ['situacao', 't', 'f'], ['cancelada', 't'], ['teste', 't'],
  ],
  'Pagamentos': [
    ['id_pagamento', 't'], ['pago_em', 'h'], ['id_inscricao', 't'], ['nome', 't'], ['forma', 't'], ['credito', '$'], ['valor_cobrado', '$'], ['juros_comprador', '$'],
    ['taxa_prevista', '$'], ['liquido_previsto', '$'], ['parcela_pedida', 'n'], ['parcelas_cartao', 'n'], ['bandeira', 't'], ['cartao_final', 't'], ['pagador_nome', 't'], ['pagador_documento', 't'],
    ['situacao_pagbank', 't'], ['codigo_resposta', 't'], ['mensagem_resposta', 't'], ['referencia_pagbank', 't'], ['autorizacao', 't'], ['nsu', 't'],
    ['pix_end_to_end', 't'], ['pix_notificacao', 't'], ['order_id', 't'], ['charge_id', 't'], ['referencia_pedido', 't'], ['criado_em', 'h'], ['registrado_em', 'h'], ['registrado_por', 't'], ['observacao', 't'], ['teste', 't'],
  ],
  'Transferências': [
    ['id_transferencia', 't'], ['data_hora', 'h'], ['de_id', 't'], ['de_nome', 't'], ['para_id', 't'], ['para_nome', 't'], ['para_documento', 't'], ['tipo', 't'], ['valor', '$'], ['situacao', 't'],
    ['gratuidade', 't'], ['feita_por', 't'], ['aval_de', 't'], ['data_aval', 'h'], ['concluida_em', 'h'], ['observacao', 't'],
  ],
  'Pedidos': [
    ['data_hora', 'h'], ['referencia', 't'], ['order_id', 't'], ['id_inscricao', 't'], ['nome', 't'], ['forma', 't'], ['parcela_pedida', 'n'], ['credito', '$'], ['valor_cobrado', '$'], ['juros_comprador', '$'],
    ['parcelas_cartao', 'n'], ['taxa_prevista', '$'], ['vence_em', 'h'], ['situacao', 't'], ['conferido_em', 'h'], ['aviso_em', 'h'],
  ],
  'Histórico': [['data_hora', 'h'], ['id_inscricao', 't'], ['nome', 't'], ['acao', 't'], ['detalhes', 't'], ['feito_por', 't']],
  // A chave de liga e desliga mora aqui. A página da equipe muda; o site só obedece.
  'Configuração': [['chave', 't'], ['valor', 't'], ['alterado_em', 'h'], ['alterado_por', 't']],
  // Campos com o nome que o PagBank dá no extrato oficial (EDI)
  'Extrato PagBank': [
    ['chave', 't'], ['dia', 'd'], ['extrato', 't'], ['id_inscricao', 't'], ['charge_id', 't'],
    ...['codigo_transacao', 'codigo_venda', 'tx_id', 'data_inicial_transacao', 'hora_inicial_transacao', 'data_venda_ajuste', 'hora_venda_ajuste', 'data_prevista_pagamento', 'data_movimentacao',
      'tipo_evento', 'tipo_transacao', 'status_pagamento', 'meio_pagamento', 'instituicao_financeira', 'parcela', 'quantidade_parcelas', 'plano', 'nsu', 'codigo_autorizacao', 'cartao_bin', 'cartao_holder',
      'data_cashout', 'codigo_cashout', 'tipo_cashout', 'arranjo_pagamento', 'arranjo_ur', 'codigo_ur', 'movimento_api_codigo'].map(c => [c, 't']),
    ...['valor_total_transacao', 'valor_original_transacao', 'valor_parcela', 'taxa_intermediacao', 'tarifa_intermediacao', 'taxa_antecipacao', 'valor_liquido_antecipacao', 'valor_liquido_transacao', 'valor_cashout'].map(c => [c, '$']),
    ['completo', 't'],
  ],
}
export default doc

const letra = n => (n > 26 ? letra(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26)
export const cabecalhos = Object.fromEntries(Object.entries(doc).map(([a, c]) => [a, c.map(x => x[0])]))

// Recebe os títulos como estão na planilha e devolve as fórmulas de cada aba.
// ROW() deixa a fórmula igual em todas as linhas: a linha nova entra inteira, de uma vez só.
export function formulas(tit) {
  const col = (aba, c) => { const l = letra(tit[aba].indexOf(c) + 1); return `'${aba}'!$${l}:$${l}` }
  const aqui = (aba, c) => `INDEX(${col(aba, c)}${S}ROW())`
  const f = (nome, ...a) => `${nome}(${a.join(S)})`
  const I = c => col('Inscrições', c), i = c => aqui('Inscrições', c), T = c => col('Transferências', c), P = c => col('Parcelas', c), p = c => aqui('Parcelas', c)
  const id = i('id_inscricao'), feita = [T('situacao'), '"Concluída"']
  const nomes = (ponta, nome) => f('IFERROR', f('TEXTJOIN', '", "', 'TRUE', f('FILTER', T(nome), `${T(ponta)}=${id}`, `${T('situacao')}="Concluída"`)), '""')
  const da = c => f('INDEX', I(c), f('MATCH', p('id_inscricao'), I('id_inscricao'), '0'))
  const fora = x => f('OR', `${x}="Transferida"`, `${x}="Cancelada"`)
  return {
    'Inscrições': {
      valor_pago: f('ROUND', f('SUMIFS', col('Pagamentos', 'credito'), col('Pagamentos', 'id_inscricao'), id) + '+' + f('SUMIFS', T('valor'), T('para_id'), id, ...feita) + '-' + f('SUMIFS', T('valor'), T('de_id'), id, ...feita), '2'),
      situacao: f('IF', `${i('situacao_manual')}<>""`, i('situacao_manual'), f('IF', `${i('valor_pago')}>=${i('valor_total')}`, '"Quitada"', f('IF', `${i('valor_pago')}>0`, '"Confirmada"',
        f('IF', f('COUNTIFS', T('de_id'), id, ...feita, T('tipo'), '"Vaga e valor"') + '>0', '"Transferida"', '"Aguardando pagamento"')))),
      saldo: f('IF', fora(i('situacao')), '0', f('MAX', '0', f('ROUND', `${i('valor_total')}-${i('valor_pago')}`, '2'))),
      recebeu_de: nomes('para_id', 'de_nome'),
      transferiu_para: nomes('de_id', 'para_nome'),
    },
    'Parcelas': {
      falta: f('IF', `${p('cancelada')}="Sim"`, '0', f('MAX', '0', f('MIN', p('valor'), f('ROUND', f('SUMIFS', P('valor'), P('id_inscricao'), p('id_inscricao'), P('numero'), `"<="&${p('numero')}`, P('cancelada'), '"<>Sim"') + '-' + f('IFERROR', da('valor_pago'), '0'), '2')))),
      situacao: f('IF', f('OR', `${p('cancelada')}="Sim"`, fora(f('IFERROR', da('situacao'), '""'))), '"Encerrada"', f('IF', `${p('falta')}=0`, '"Paga"', f('IF', `${p('vencimento')}<TODAY()`, '"Atrasada"', '"Em aberto"'))),
    },
  }
}
