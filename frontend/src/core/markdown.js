/* AI жообун коопсуз HTML кылат: Markdown (marked), формулалар (KaTeX), код, ||жашырылган жооп||.
   Натыйжа ар дайым DOMPurify'дан өтөт: AI'дын текстиндеги <script>, onclick ж.б. сайтка кирбейт. */
import { Marked } from 'marked';
import katex from 'katex';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';

const md = new Marked({ gfm: true, breaks: true });
// Шилтемелер жаңы өтмөктө ачылат жана сайттын бетине таасир этпейт
DOMPurify.addHook('afterSanitizeAttributes', (n) => {
  if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
});

// Формуланы markdown'го тийгизбей сактоо үчүн белги (Unicode'дун жеке аймагы — текстте кездешпейт)
const MARK = (i) => `${i}`;
const MATH = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<![\\$\w])\$(?!\s)((?:\\.|[^$\n])+?)(?<!\s)\$(?![\w$])/g;

function tex(src, display) {
  try { return katex.renderToString(src, { displayMode: display, throwOnError: false, output: 'html', strict: 'ignore', trust: false }); }
  catch { return `<code>${src.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</code>`; }
}

/** Markdown + LaTeX → тазаланган HTML. Агым учурунда толук эмес текст келсе да иштейт. inline: <p>'сыз (тесттин варианттары). */
export function renderMd(text, { inline = false } = {}) {
  const math = [];
  // Код бөлүктөрүнө (```…``` жана `…`) тийбейбиз: ичиндеги $ формула эмес
  const src = String(text).split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((part, i) => {
    if (i % 2) return part;
    return part
      .replace(MATH, (m, a, b, c, d) => { math.push(tex(a ?? b ?? c ?? d, !!(a ?? b))); return MARK(math.length - 1); })
      .replace(/\|\|([^|\n]+?)\|\|/g, '<span class="spoiler" tabindex="0" role="button">$1</span>');
  }).join('');
  const html = (inline ? md.parseInline(src) : md.parse(src)).replace(/(\d+)/g, (m, i) => math[i] ?? '');
  return DOMPurify.sanitize(html, { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe'] });
}
