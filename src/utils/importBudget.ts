import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { parseBudget } from './parseBudget';

GlobalWorkerOptions.workerSrc = workerUrl;
export async function importBudget(file: File) {
  if (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024) throw new Error('Selecione um PDF de até 10 MB.');
  const task = getDocument({data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false});
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 30) throw new Error('Orçamento excede 30 páginas.');
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      pages.push(content.items.map(i => 'str' in i ? i.str : '').join(' '));
    }
    return parseBudget(pages.join(' '));
  } finally { await task.destroy(); }
}
