// A small, safe formula language for custom fields. No code runs: text is parsed into a tree and
// worked out against a trade's values.
//   {PnL R} * 2        names in braces read a trade value or another custom field
//   + - * / %          arithmetic; comparisons > < >= <= == != give 1 or 0
//   abs round min max floor ceil if and or not

export const FORMULA_FUNCTIONS = ['abs', 'round', 'min', 'max', 'floor', 'ceil', 'if', 'and', 'or', 'not'];

// Trade values a formula can read, by the name written in braces.
export const TRADE_VARIABLES = {
  'PnL R': trade => num(trade.display_pnl_r ?? trade.pnl_r),
  'PnL $': trade => num(trade.pnl_amount),
  'Risk %': trade => num(trade.risk_percent),
  'Risk $': trade => num(trade.risk_amount),
  'Commission': trade => num(trade.commission),
  'Swap': trade => num(trade.swap),
  'Trade score': trade => num(trade.trade_score),
  'Hold minutes': trade => holdMinutes(trade),
  'Hold hours': trade => { const minutes = holdMinutes(trade); return minutes === null ? null : minutes / 60; },
};

function num(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
function holdMinutes(trade) {
  const start = Date.parse(trade.entry_datetime), end = Date.parse(trade.exit_datetime);
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? (end - start) / 60000 : null;
}

export class FormulaError extends Error {}

function tokenize(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    if (/\s/.test(char)) { i++; continue; }
    if (char === '{') {
      const end = text.indexOf('}', i);
      if (end < 0) throw new FormulaError('A { has no closing }.');
      const name = text.slice(i + 1, end).trim();
      if (!name) throw new FormulaError('Write a field name between { and }.');
      tokens.push({type: 'name', value: name}); i = end + 1; continue;
    }
    const number = /^\d+(?:\.\d+)?|^\.\d+/.exec(text.slice(i));
    if (number) { tokens.push({type: 'number', value: Number(number[0])}); i += number[0].length; continue; }
    const word = /^[A-Za-z_]+/.exec(text.slice(i));
    if (word) {
      const name = word[0].toLowerCase();
      if (!FORMULA_FUNCTIONS.includes(name)) throw new FormulaError(`Put field names in braces, like {${word[0]}}.`);
      tokens.push({type: 'function', value: name}); i += word[0].length; continue;
    }
    const operator = /^(>=|<=|==|!=|[-+*/%()<>,])/.exec(text.slice(i));
    if (operator) { tokens.push({type: 'op', value: operator[0]}); i += operator[0].length; continue; }
    throw new FormulaError(`“${char}” can't be used in a formula.`);
  }
  return tokens;
}

// Recursive descent: comparison > sum > product > unary > call or value.
export function parseFormula(text) {
  if (typeof text !== 'string' || !text.trim()) throw new FormulaError('Write a formula.');
  if (text.length > 500) throw new FormulaError('Keep the formula under 500 characters.');
  const tokens = tokenize(text);
  let position = 0;
  const peek = () => tokens[position];
  const take = value => { const token = tokens[position]; if (!token || (value && token.value !== value)) throw new FormulaError(value ? `Expected “${value}”.` : 'The formula ends too early.'); position++; return token; };
  function comparison() {
    let node = sum();
    while (peek()?.type === 'op' && ['>', '<', '>=', '<=', '==', '!='].includes(peek().value)) node = {op: take().value, left: node, right: sum()};
    return node;
  }
  function sum() {
    let node = product();
    while (peek()?.type === 'op' && ['+', '-'].includes(peek().value)) node = {op: take().value, left: node, right: product()};
    return node;
  }
  function product() {
    let node = unary();
    while (peek()?.type === 'op' && ['*', '/', '%'].includes(peek().value)) node = {op: take().value, left: node, right: unary()};
    return node;
  }
  function unary() {
    if (peek()?.value === '-') { take(); return {op: 'neg', left: unary()}; }
    if (peek()?.value === '+') { take(); return unary(); }
    return primary();
  }
  function primary() {
    const token = take();
    if (token.type === 'number') return {value: token.value};
    if (token.type === 'name') return {name: token.value};
    if (token.type === 'function') {
      take('(');
      const args = [];
      if (peek()?.value !== ')') { args.push(comparison()); while (peek()?.value === ',') { take(','); args.push(comparison()); } }
      take(')');
      return {call: token.value, args};
    }
    if (token.value === '(') { const node = comparison(); take(')'); return node; }
    throw new FormulaError(`“${token.value}” is out of place.`);
  }
  const tree = comparison();
  if (position < tokens.length) throw new FormulaError(`“${tokens[position].value ?? tokens[position].type}” is out of place.`);
  return tree;
}

export function formulaNames(tree, names = new Set()) {
  if (!tree) return names;
  if (tree.name) names.add(tree.name);
  for (const child of [tree.left, tree.right, ...(tree.args ?? [])]) formulaNames(child, names);
  return names;
}

// Works out a parsed formula. Missing values make the result empty, like a blank cell.
export function evaluateFormula(tree, read) {
  const walk = node => {
    if ('value' in node) return node.value;
    if (node.name) return read(node.name);
    if (node.call) {
      const args = node.args.map(walk);
      const known = args.every(value => value !== null);
      switch (node.call) {
        case 'if': return args.length === 3 ? (args[0] === null ? null : args[0] ? args[1] : args[2]) : null;
        case 'and': return known ? Number(args.every(Boolean)) : null;
        case 'or': return known ? Number(args.some(Boolean)) : null;
        case 'not': return args.length === 1 && known ? Number(!args[0]) : null;
        case 'abs': return args.length === 1 && known ? Math.abs(args[0]) : null;
        case 'floor': return args.length === 1 && known ? Math.floor(args[0]) : null;
        case 'ceil': return args.length === 1 && known ? Math.ceil(args[0]) : null;
        case 'round': { if (!known || !args.length) return null; const places = Math.max(0, Math.min(6, Math.trunc(args[1] ?? 0))); return Math.round(args[0] * 10 ** places) / 10 ** places; }
        case 'min': return known && args.length ? Math.min(...args) : null;
        case 'max': return known && args.length ? Math.max(...args) : null;
        default: return null;
      }
    }
    if (node.op === 'neg') { const value = walk(node.left); return value === null ? null : -value; }
    const left = walk(node.left), right = walk(node.right);
    if (left === null || right === null) return null;
    switch (node.op) {
      case '+': return left + right;
      case '-': return left - right;
      case '*': return left * right;
      case '/': return right === 0 ? null : left / right;
      case '%': return right === 0 ? null : left % right;
      case '>': return Number(left > right);
      case '<': return Number(left < right);
      case '>=': return Number(left >= right);
      case '<=': return Number(left <= right);
      case '==': return Number(left === right);
      case '!=': return Number(left !== right);
      default: return null;
    }
  };
  const result = walk(tree);
  return typeof result === 'number' && Number.isFinite(result) ? result : null;
}
