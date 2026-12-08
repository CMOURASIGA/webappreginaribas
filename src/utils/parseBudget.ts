import type { OrderItem } from '../types';

const money = (s: string) => Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 100);
export function parseBudget(text: string) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!/\bORÇAMENTO\b/i.test(t) || /CONTRATO DE PRESTAÇÃO DE SERVIÇOS/i.test(t)) throw new Error('Selecione um orçamento emitido pelo sistema.');
  const header = t.match(/DADOS DO CLIENTE\s+(.*?)\s+PRODUTOS E VALORES/i)?.[1];
  if (!header) throw new Error('Não foi possível identificar os dados do orçamento.');
  const field = (name: string) => header.match(new RegExp(name + ':\\s*(.*?)(?=\\s+(?:Cliente|Evento|Data|Local|Telefone|CPF|Forma de Pagamento):|$)', 'i'))?.[1]?.trim().replace(/^N\/A$/i, '') || '';
  const date = field('Data').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const dataEvento = date ? date[3] + '-' + date[2] + '-' + date[1] : '';
  const table = t.match(/PRODUTO\s+QTD\.\s+VALOR UNIT\.\s+TOTAL\s+(.*?)(?:SUBTOTAL DOS PRODUTOS|VALOR TOTAL)/i)?.[1];
  if (!table) throw new Error('Tabela de produtos não reconhecida.');
  const items: OrderItem[] = [];
  const row = /(.+?)\s+(\d+)\s+R\$\s*([\d.]+,\d{2})\s+R\$\s*([\d.]+,\d{2})(?:\s+|$)/gy;
  let m: RegExpExecArray | null, end = 0;
  while ((m = row.exec(table))) {
    const quantity = Number(m[2]), unit = money(m[3]), total = money(m[4]);
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(unit) || !Number.isSafeInteger(total) || quantity * unit !== total) throw new Error('Valores divergentes na tabela.');
    items.push({id: 'import-' + items.length, productName: m[1].trim(), quantity, unitPrice: unit / 100, total: total / 100});
    end = row.lastIndex;
  }
  const declared = t.match(/VALOR TOTAL\s+R\$\s*([\d.]+,\d{2})/i);
  if (!items.length || table.slice(end).trim() || !declared || items.reduce((s, i) => s + Math.round(i.total * 100), 0) !== money(declared[1])) throw new Error('Não foi possível conciliar todos os itens com o valor total do PDF.');
  const telefone = field('Telefone');
  const contact = t.match(/Contato:\s*(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/i)?.[1];
  return {nomeCliente: field('Cliente'), cpfCliente: field('CPF'), formaPagamento: field('Forma de Pagamento'), telefone, evento: field('Evento'), localEvento: field('Local'), dataEvento, items, samePhone: !!contact && contact.replace(/\D/g, '') === telefone.replace(/\D/g, '')};
}
