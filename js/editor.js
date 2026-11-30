// Python-Editor auf Basis von CodeMirror 6 mit Eingabeleiste für iPads.
import { el } from "./ui.js";
const CM = window.CM;

const setzeMarke = CM.StateEffect.define();
const markenFeld = CM.StateField.define({
  create() { return CM.Decoration.none; },
  update(deko, tr) {
    deko = deko.map(tr.changes);
    for (const e of tr.effects) if (e.is(setzeMarke)) {
      const { zeile, klasse } = e.value;
      if (!zeile) return CM.Decoration.none;
      const n = Math.min(Math.max(1, zeile), tr.state.doc.lines);
      const l = tr.state.doc.line(n);
      return CM.Decoration.set([CM.Decoration.line({ class: klasse }).range(l.from)]);
    }
    return deko;
  },
  provide: f => CM.EditorView.decorations.from(f),
});

const stil = CM.HighlightStyle.define([
  { tag: CM.tags.keyword, color: "#1F3864", fontWeight: "600" },
  { tag: [CM.tags.definitionKeyword, CM.tags.controlKeyword], color: "#1F3864", fontWeight: "600" },
  { tag: CM.tags.string, color: "#0B6E4F" },
  { tag: CM.tags.comment, color: "#6B7280", fontStyle: "italic" },
  { tag: CM.tags.number, color: "#9A3412" },
  { tag: [CM.tags.function(CM.tags.definition(CM.tags.variableName)), CM.tags.definition(CM.tags.className)], color: "#7C2D12", fontWeight: "600" },
  { tag: CM.tags.className, color: "#7C2D12" },
  { tag: CM.tags.self, color: "#6D28D9" },
  { tag: CM.tags.bool, color: "#9A3412" },
  { tag: CM.tags.operator, color: "#374151" },
]);

export function erzeugeEditor({ eltern, code = "", beiAenderung, nurLesen = false, hoehe = null, leiste = true }) {
  const ext = [
    CM.lineNumbers(), CM.highlightActiveLineGutter(), CM.highlightActiveLine(), CM.drawSelection(), CM.history(),
    CM.indentOnInput(), CM.bracketMatching(), CM.indentUnit.of("    "),
    CM.syntaxHighlighting(stil), CM.syntaxHighlighting(CM.defaultHighlightStyle, { fallback: true }),
    CM.python(), markenFeld,
    CM.keymap.of([CM.indentWithTab, ...CM.defaultKeymap, ...CM.historyKeymap]),
    CM.EditorView.lineWrapping,
    CM.EditorView.contentAttributes.of({ autocapitalize: "off", autocorrect: "off", spellcheck: "false", "aria-label": "Python-Editor" }),
    CM.EditorView.updateListener.of(u => { if (u.docChanged && beiAenderung) beiAenderung(u.state.doc.toString()); }),
  ];
  if (nurLesen) ext.push(CM.EditorState.readOnly.of(true));
  const huelle = el("div", { class: "editor-huelle" });
  const flaeche = el("div", { class: "editor-flaeche" });
  if (hoehe) flaeche.style.height = hoehe;
  const view = new CM.EditorView({ state: CM.EditorState.create({ doc: code, extensions: ext }), parent: flaeche });

  const einfuegen = (t) => { view.dispatch(view.state.replaceSelection(t)); view.focus(); };
  if (leiste && !nurLesen) {
    const k = (label, fn, titel) => el("button", { type: "button", class: "taste", title: titel || label, "aria-label": titel || label, onmousedown: (e) => e.preventDefault(), onclick: fn }, label);
    huelle.appendChild(el("div", { class: "editor-leiste", role: "toolbar", "aria-label": "Eingabehilfen" },
      k("Einrücken →", () => { CM.indentMore(view); view.focus(); }, "Zeile einrücken"),
      k("← Ausrücken", () => { CM.indentLess(view); view.focus(); }, "Einrückung verringern"),
      k(":", () => einfuegen(":")), k("( )", () => { einfuegen("()"); const p = view.state.selection.main.head; view.dispatch({ selection: { anchor: p - 1 } }); }, "Klammern"),
      k("self.", () => einfuegen("self.")), k("_", () => einfuegen("_")), k("\"", () => einfuegen("\"")), k("=", () => einfuegen(" = ")),
      k("[ ]", () => { einfuegen("[]"); const p = view.state.selection.main.head; view.dispatch({ selection: { anchor: p - 1 } }); }, "eckige Klammern"),
      k("#", () => einfuegen("# ")),
      el("span", { class: "leiste-trenner" }),
      k("↶", () => { CM.undo(view); view.focus(); }, "Rückgängig"), k("↷", () => { CM.redo(view); view.focus(); }, "Wiederholen")));
  }
  huelle.appendChild(flaeche);
  eltern.appendChild(huelle);
  return {
    view, huelle,
    code: () => view.state.doc.toString(),
    setze: (t) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: t } }),
    einfuegenAmCursor: einfuegen,
    markiere: (zeile, klasse = "cm-fehlerzeile") => {
      view.dispatch({ effects: setzeMarke.of({ zeile, klasse }) });
      if (zeile) { const n = Math.min(Math.max(1, zeile), view.state.doc.lines); view.dispatch({ effects: CM.EditorView.scrollIntoView(view.state.doc.line(n).from, { y: "center" }) }); }
    },
    fokus: () => view.focus(),
  };
}
