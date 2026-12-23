const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

const span = (cls: string, text: string): string => `<span class="${cls}">${esc(text)}</span>`;

const GD_KW = new Set(
  'class_name extends func var const signal enum static if elif else for in while return pass continue break and or not as is await set get true false null self match when void'.split(
    ' '
  )
);
const GD_BUILTIN = new Set(['float', 'int', 'bool', 'String', 'Dictionary', 'Array']);

const CS_KW = new Set(
  'using public private protected internal partial interface class enum const readonly static override virtual delegate void new get set value if else while for foreach out var return true false null int float double ulong bool string this base'.split(
    ' '
  )
);

const SHADER_KW = new Set(
  'shader_type render_mode uniform varying void int float vec2 vec3 vec4 sampler2D if else return for const'.split(' ')
);

const SH_KW = new Set('if then else fi for in do done set echo mkdir export bash'.split(' '));

const CPP_KW = new Set(
  'alignas alignof auto bool break case catch char class const constexpr const_cast continue default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept nullptr operator override private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this throw true try typedef typeid typename union unsigned using virtual void volatile while uint8_t uint16_t uint32_t uint64_t int32_t int64_t size_t'.split(
    ' '
  )
);

const CMAKE_KW = new Set(
  'cmake_minimum_required project set option add_library add_executable target_include_directories target_compile_options target_compile_definitions target_link_libraries find_package if elseif else endif message install'.split(
    ' '
  )
);

function hlCpp(line: string): string {
  if (/^\s*#/.test(line)) {
    const m = /^(\s*#\s*[a-zA-Z_]+)(.*)$/.exec(line);
    if (m) return span('a', m[1]) + hlValue(m[2]);
    return span('a', line);
  }
  return hlCsOrShader(line, CPP_KW);
}

function hlCmake(line: string): string {
  if (/^\s*#/.test(line)) return span('c', line);
  let out = '';
  let i = 0;
  const n = line.length;
  while (i < n) {
    const ch = line[i];
    const rest = line.slice(i);
    if (ch === '#') {
      out += span('c', rest);
      break;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < n && line[j] !== '"') {
        if (line[j] === '\\') j++;
        j++;
      }
      out += span('s', line.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^\$\{[A-Za-z0-9_]+\}/.exec(rest))) {
      out += span('a', m[0]);
      i += m[0].length;
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      const w = m[0];
      out += CMAKE_KW.has(w.toLowerCase()) ? span('k', w) : /^[A-Z0-9_]{3,}$/.test(w) ? span('t', w) : esc(w);
      i += w.length;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

function hlGd(line: string): string {
  let out = '';
  let i = 0;
  const n = line.length;
  while (i < n) {
    const ch = line[i];
    const rest = line.slice(i);
    if (ch === '#') {
      out += span('c', rest);
      break;
    }
    if (ch === '"' || ch === "'" || (ch === '&' && line[i + 1] === '"')) {
      const q = ch === '&' ? '"' : ch;
      let j = i + (ch === '&' ? 2 : 1);
      while (j < n && line[j] !== q) {
        if (line[j] === '\\') j++;
        j++;
      }
      out += span('s', line.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    let m: RegExpExecArray | null;
    if (ch === '@' && (m = /^@[A-Za-z_]+/.exec(rest))) {
      out += span('a', m[0]);
      i += m[0].length;
      continue;
    }
    if (ch === '%' && (m = /^%[A-Z][A-Za-z0-9_]*/.exec(rest))) {
      out += span('a', m[0]);
      i += m[0].length;
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      const w = m[0];
      const next = line[i + w.length];
      out += GD_KW.has(w)
        ? span('k', w)
        : next === '('
          ? span('f', w)
          : /^[A-Z]/.test(w) || GD_BUILTIN.has(w)
            ? span('t', w)
            : esc(w);
      i += w.length;
      continue;
    }
    if ((m = /^[0-9][0-9_]*(\.[0-9]+)?/.exec(rest))) {
      out += span('n', m[0]);
      i += m[0].length;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

function hlCsOrShader(line: string, keywords: Set<string>): string {
  let out = '';
  let i = 0;
  const n = line.length;
  while (i < n) {
    const ch = line[i];
    const rest = line.slice(i);
    let m: RegExpExecArray | null;
    if (ch === '/' && line[i + 1] === '/') {
      out += span('c', rest);
      break;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < n && line[j] !== '"') {
        if (line[j] === '\\') j++;
        j++;
      }
      out += span('s', line.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    if (ch === '[' && (m = /^\[[A-Z][A-Za-z]*/.exec(rest))) {
      out += '[' + span('a', m[0].slice(1));
      i += m[0].length;
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      const w = m[0];
      const next = line[i + w.length];
      out += keywords.has(w)
        ? span('k', w)
        : next === '('
          ? span('f', w)
          : /^[A-Z]/.test(w)
            ? span('t', w)
            : esc(w);
      i += w.length;
      continue;
    }
    if ((m = /^[0-9][0-9_]*(\.[0-9]+)?f?/.exec(rest))) {
      out += span('n', m[0]);
      i += m[0].length;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

function hlXml(line: string): string {
  return esc(line)
    .replace(/(&lt;\/?)([A-Za-z][\w.]*)/g, '$1<span class="k">$2</span>')
    .replace(/([A-Za-z]+)=(&quot;[^&]*&quot;)/g, '<span class="f">$1</span>=<span class="s">$2</span>');
}

function hlValue(text: string, keys = false): string {
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    const rest = text.slice(i);
    let m: RegExpExecArray | null;
    if (ch === '"' || (ch === '&' && text[i + 1] === '"')) {
      let j = i + (ch === '&' ? 2 : 1);
      while (j < n && text[j] !== '"') {
        if (text[j] === '\\') j++;
        j++;
      }
      const str = text.slice(i, j + 1);
      const isKey = keys && /^\s*:/.test(text.slice(j + 1));
      out += span(isKey ? 'f' : 's', str);
      i = j + 1;
      continue;
    }
    if ((m = /^-?[0-9][0-9]*(\.[0-9]+)?(e-?[0-9]+)?/.exec(rest)) && !/[A-Za-z_]/.test(text[i - 1] || '')) {
      out += span('n', m[0]);
      i += m[0].length;
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      const w = m[0];
      out += /^(true|false|null)$/.test(w) ? span('k', w) : text[i + w.length] === '(' ? span('t', w) : esc(w);
      i += w.length;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

function hlCfg(line: string): string {
  if (/^\s*;/.test(line)) return span('c', line);
  let m = /^\[([a-z_0-9.]+)(.*)\]\s*$/i.exec(line);
  if (m) return '[' + span('k', m[1]) + hlValue(m[2]) + ']';
  m = /^([A-Za-z_][A-Za-z0-9_/.-]*)(\s*=\s*)(.*)$/.exec(line);
  if (m) return span('f', m[1]) + esc(m[2]) + hlValue(m[3]);
  return esc(line);
}

function hlSh(line: string): string {
  if (/^\s*#/.test(line)) return span('c', line);
  let out = '';
  let i = 0;
  const n = line.length;
  while (i < n) {
    const ch = line[i];
    const rest = line.slice(i);
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < n && line[j] !== ch) {
        if (line[j] === '\\') j++;
        j++;
      }
      out += span('s', line.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^\$\{?[A-Za-z_][A-Za-z0-9_]*\}?/.exec(rest))) {
      out += span('a', m[0]);
      i += m[0].length;
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_-]*/.exec(rest))) {
      const w = m[0];
      out += SH_KW.has(w) ? span('k', w) : esc(w);
      i += w.length;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

export function highlightLines(path: string, content: string): string[] {
  const base = path.split('/').pop() || '';
  const extn = base.split('.').pop()?.toLowerCase() || '';
  const lines = content.replace(/\n$/, '').split('\n');
  let fence = false;
  return lines.map((line) => {
    if (base === 'CMakeLists.txt') return hlCmake(line);
    if (extn === 'h' || extn === 'hpp' || extn === 'cpp' || extn === 'cc' || extn === 'c') return hlCpp(line);
    if (extn === 'gd') return hlGd(line);
    if (extn === 'cs') return hlCsOrShader(line, CS_KW);
    if (extn === 'gdshader') return hlCsOrShader(line, SHADER_KW);
    if (extn === 'csproj' || extn === 'svg') return hlXml(line);
    if (extn === 'tscn' || extn === 'tres' || extn === 'godot' || extn === 'cfg' || extn === 'gdextension') return hlCfg(line);
    if (extn === 'json') return hlValue(line, true);
    if (extn === 'sh') return hlSh(line);
    if (extn === 'md') {
      if (/^```/.test(line)) {
        fence = !fence;
        return span('c', line);
      }
      return fence
        ? span('s', line)
        : /^#/.test(line)
          ? span('k', line)
          : esc(line).replace(/`([^`]+)`/g, '<span class="s">`$1`</span>');
    }
    return esc(line);
  });
}
