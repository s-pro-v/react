// Inicjalizacja ikon
lucide.createIcons();

// Domyślny kod startowy
const INITIAL_CODE = `import React, { useState } from 'react';

// Edytor wykrywa tryb automatycznie!
// 1. React: Zostaw 'function App'
// 2. Czysty HTML: Zacznij od <!DOCTYPE html>


`;

// Referencje do elementów DOM
const toggleEditorButton = document.getElementById('toggleEditorButton');
const editorPanel = document.getElementById('editorPanel');
const previewPanel = document.getElementById('previewPanel');
const resizer = document.getElementById('resizer');
const content = document.getElementById('mainContent');
const previewFrame = document.getElementById('previewFrame');
const rulerIndicator = document.getElementById('rulerIndicator');
const bottomRuler = document.getElementById('bottomRuler');
const rulerMarks = document.getElementById('rulerMarks');
const rulerIndicatorBottom = document.getElementById('rulerIndicatorBottom');
const statusIndicator = document.getElementById('statusIndicator');

// Zmienne edytora
let editorInstance = null;
let debounceTimer;

// --- OBSŁUGA MODALA I TOASTA ---
const confirmModal = document.getElementById('confirmModal');
const confirmResetAction = document.getElementById('confirmResetAction');
const successToast = document.getElementById('successToast');

window.closeModal = function () {
    confirmModal.classList.remove('active');
};

function showModal() {
    confirmModal.classList.add('active');
}

function showToast() {
    successToast.classList.add('show');
    setTimeout(() => {
        successToast.classList.remove('show');
    }, 3000);
}
// Zamykanie modala po kliknięciu w overlay (poza modalem)
confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) {
        closeModal();
    }
});
// --- USTAWIENIA RESIZERA I SNAP POINTS ---
const snapPoints = [25, 50, 75];
const snapThreshold = 2;

function updateStatus(text) {
    statusIndicator.textContent = text;
}

function generateRulerMarks() {
    rulerMarks.innerHTML = '';
    for (let i = 0; i <= 100; i += 5) {
        const mark = document.createElement('div');
        mark.className = `ruler-mark ${i % 25 === 0 ? 'major' : ''}`;
        mark.style.left = `${i}%`;

        if (i % 25 === 0) {
            const label = document.createElement('span');
            label.className = 'ruler-label';
            label.textContent = `${i}%`;
            mark.appendChild(label);
        }
        rulerMarks.appendChild(mark);
    }
}
generateRulerMarks();


// --- 5. Przycisk ukrywania edytora ---
toggleEditorButton.addEventListener('click', () => {
    const isHidden = editorPanel.classList.toggle('hidden');
    resizer.classList.toggle('hidden');
    previewPanel.classList.toggle('full-width');
    toggleEditorButton.classList.toggle('is-collapsed', isHidden);
    toggleEditorButton.title = isHidden ? "Pokaż edytor" : "Ukryj edytor";

    if (editorInstance) editorInstance.layout();
});

// Przywróć zapisaną szerokość edytora
const savedEditorWidth = localStorage.getItem('editor-width');
if (savedEditorWidth) {
    editorPanel.style.width = savedEditorWidth;
}

// --- 6. Logika Resizera ---
let isDragging = false;

function findSnapPoint(percent) {
    for (let snapPoint of snapPoints) {
        if (Math.abs(percent - snapPoint) < snapThreshold) {
            return snapPoint;
        }
    }
    return percent;
}

resizer.addEventListener('mousedown', (e) => {
    isDragging = true;
    resizer.classList.add('is-dragging');
    document.body.classList.add('is-resizing');
    rulerIndicator.classList.add('active');
    bottomRuler.classList.add('active');
    e.preventDefault();
});

document.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false;
        resizer.classList.remove('is-dragging');
        document.body.classList.remove('is-resizing');
        rulerIndicator.classList.remove('active');
        bottomRuler.classList.remove('active');
        if (editorInstance) editorInstance.layout();
        localStorage.setItem('editor-width', editorPanel.style.width);
        updateStatus('Gotowy');
    }
});

document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const contentRect = content.getBoundingClientRect();
    const newEditorWidth = e.clientX - contentRect.left;
    const containerWidth = contentRect.width;
    let newEditorWidthPercent = (newEditorWidth / containerWidth) * 100;

    const snappedPercent = findSnapPoint(newEditorWidthPercent);
    const isSnapped = snappedPercent !== newEditorWidthPercent;

    if (isSnapped) {
        newEditorWidthPercent = snappedPercent;
    }

    if (newEditorWidthPercent > 15 && newEditorWidthPercent < 85) {
        editorPanel.style.width = `${newEditorWidthPercent}%`;

        const actualWidthPx = (newEditorWidthPercent / 100) * containerWidth;
        rulerIndicator.style.left = `${contentRect.left + actualWidthPx}px`;
        rulerIndicator.setAttribute('data-width',
            `${newEditorWidthPercent.toFixed(1)}% ${isSnapped ? '📍' : ''}`);

        rulerIndicatorBottom.style.left = `${newEditorWidthPercent}%`;
        rulerIndicatorBottom.setAttribute('data-percentage',
            `${newEditorWidthPercent.toFixed(1)}% ${isSnapped ? '📍' : ''}`);

        const snapIndicator = isSnapped ? ' 📍 SNAP' : '';
        updateStatus(`Szerokość: ${newEditorWidthPercent.toFixed(1)}%${snapIndicator}`);
        if (editorInstance) editorInstance.layout();
    }
});

// --- KONFIGURACJA MONACO EDITOR ---
require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs' } });

require(["vs/editor/editor.main"], function () {

    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
        jsx: monaco.languages.typescript.JsxEmit.React,
        allowNonTsExtensions: true,
        target: monaco.languages.typescript.ScriptTarget.ES2015
    });

    if (typeof window.defineMonacoThemes === 'function') {
        window.defineMonacoThemes();
    }

    const startMonacoTheme = document.documentElement.getAttribute('theme') === 'dark' ? 'terminal-dark' : 'terminal-light';

    const monacoSettings = {
        theme: startMonacoTheme,
        fontSize: 14,
        fontFamily: 'JetBrains Mono, Fira Code, Source Code Pro, IBM Plex Mono, Inconsolata, monospace',
        lineHeight: 21,
        minimap: { enabled: true },
        wordWrap: 'on',
        lineNumbers: 'on',
        matchBrackets: 'always',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
        folding: true,
        tabSize: 4,
        automaticLayout: true,
        padding: { top: 16, bottom: 16 },
        roundedSelection: true,
        quickSuggestions: { other: true, comments: false, strings: true },
        suggestOnTriggerCharacters: true,
        snippetSuggestions: 'top',
        scrollbar: { useShadows: false, verticalScrollbarSize: 10 }
    };

    // Podpowiedzi React / JSX (uzupełniają podpowiedzi HTML/CSS/JS z monaco-kit)
    monaco.languages.registerCompletionItemProvider('javascript', {
        provideCompletionItems: (model, position) => {
            const word = model.getWordUntilPosition(position);
            const range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn
            };

            const snippets = [
                {
                    label: 'rafc',
                    detail: 'React App Component',
                    insertText: 'function App() {\n\tconst [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:0});\n\n\treturn (\n\t\t<div className="${3:p-4}">\n\t\t\t$0\n\t\t</div>\n\t);\n}',
                    documentation: 'Tworzy główny komponent function App()'
                },
                {
                    label: 'useState',
                    detail: 'React Hook',
                    insertText: 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:initialValue});',
                    documentation: 'React useState hook'
                },
                {
                    label: 'useEffect',
                    detail: 'React Hook',
                    insertText: 'useEffect(() => {\n\t$1\n}, [${2}]);',
                    documentation: 'React useEffect hook'
                },
                {
                    label: 'useRef',
                    detail: 'React Hook',
                    insertText: 'const ${1:ref} = useRef(${2:null});',
                    documentation: 'React useRef hook'
                },
                {
                    label: 'useMemo',
                    detail: 'React Hook',
                    insertText: 'const ${1:memoized} = useMemo(() => ${2:compute}, [${3}]);',
                    documentation: 'React useMemo hook'
                },
                {
                    label: 'useCallback',
                    detail: 'React Hook',
                    insertText: 'const ${1:handler} = useCallback((${2}) => {\n\t$3\n}, [${4}]);',
                    documentation: 'React useCallback hook'
                },
                {
                    label: 'className',
                    detail: 'JSX attribute',
                    insertText: 'className="$1"',
                    documentation: 'Atrybut className w JSX'
                },
                {
                    label: 'onClick',
                    detail: 'JSX event',
                    insertText: 'onClick={() => $1}',
                    documentation: 'Obsługa zdarzenia onClick w JSX'
                },
                {
                    label: 'onChange',
                    detail: 'JSX event',
                    insertText: 'onChange={(e) => $1}',
                    documentation: 'Obsługa zdarzenia onChange w JSX'
                },
                {
                    label: 'map',
                    detail: 'JSX list render',
                    insertText: '{${1:items}.map((${2:item}, ${3:index}) => (\n\t<div key={${3:index}}>$0</div>\n))}',
                    documentation: 'Renderowanie listy elementów w JSX'
                }
            ];

            return {
                suggestions: snippets.map((s) => ({
                    label: s.label,
                    kind: monaco.languages.CompletionItemKind.Snippet,
                    detail: s.detail,
                    documentation: s.documentation,
                    insertText: s.insertText,
                    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                    range
                }))
            };
        }
    });

    // Sprawdź czy jest zapisany kod w localStorage
    const savedCode = localStorage.getItem('editor-content');

    editorInstance = monaco.editor.create(document.getElementById('monacoEditorContainer'), {
        value: savedCode || INITIAL_CODE, // Użyj zapisanego lub domyślnego
        language: 'javascript',
        ...monacoSettings
    });

    const registerEditorWithSettings = (editor) => {
        if (window.MonacoEditorSettings && typeof window.MonacoEditorSettings.init === 'function') {
            window.MonacoEditorSettings.init(editor);
        } else {
            const waitForSettings = setInterval(() => {
                if (window.MonacoEditorSettings && typeof window.MonacoEditorSettings.init === 'function') {
                    clearInterval(waitForSettings);
                    window.MonacoEditorSettings.init(editor);
                }
            }, 50);
            setTimeout(() => clearInterval(waitForSettings), 10000);
        }
    };
    registerEditorWithSettings(editorInstance);

    const currentTheme = localStorage.getItem('app-theme') || 'dark';
    setTheme(currentTheme);

    window.addEventListener('resize', () => {
        editorInstance.layout();
    });

    editorInstance.onDidChangeModelContent(() => {
        updateStatus('Analiza...');
        statusIndicator.classList.add('status-analyzing');
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleContentChange, 800);
    });

    // Skróty klawiszowe: Ctrl+S (uruchom teraz) i Ctrl+Shift+F (formatuj)
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        clearTimeout(debounceTimer);
        handleContentChange();
    });

    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, () => {
        editorInstance.getAction('editor.action.formatDocument')?.run();
    });

    handleContentChange();
});

// Kopiowanie kodu i ręczne odświeżenie podglądu
const copyCodeBtn = document.getElementById('copyCodeBtn');
if (copyCodeBtn) {
    copyCodeBtn.addEventListener('click', () => {
        if (!editorInstance) return;
        navigator.clipboard.writeText(editorInstance.getValue()).then(() => {
            updateStatus('Skopiowano!');
            setTimeout(() => updateStatus('Gotowy'), 1500);
        });
    });
}

const refreshPreviewBtn = document.getElementById('refreshPreviewBtn');
if (refreshPreviewBtn) {
    refreshPreviewBtn.addEventListener('click', () => {
        if (editorInstance) handleContentChange();
    });
}

// --- OBSŁUGA MOTYWU ---
const themeToggleBtn = document.getElementById('themeToggleBtn');

function applyMonacoTheme(themeName) {
    const monacoTheme = themeName === 'dark' ? 'terminal-dark' : 'terminal-light';
    if (typeof monaco !== 'undefined' && monaco.editor) {
        if (typeof window.defineMonacoThemes === 'function') {
            window.defineMonacoThemes();
            monaco.editor.setTheme(monacoTheme);
        } else {
            monaco.editor.setTheme(themeName === 'dark' ? 'vs-dark' : 'vs');
            const waitForThemes = setInterval(() => {
                if (typeof window.defineMonacoThemes === 'function') {
                    clearInterval(waitForThemes);
                    window.defineMonacoThemes();
                    const active = document.documentElement.getAttribute('theme') === 'dark' ? 'terminal-dark' : 'terminal-light';
                    monaco.editor.setTheme(active);
                }
            }, 50);
            setTimeout(() => clearInterval(waitForThemes), 10000);
        }
    }
}

function setTheme(themeName) {
    document.documentElement.setAttribute('theme', themeName);
    localStorage.setItem('app-theme', themeName);
    localStorage.setItem('cyber-refactor-theme', themeName);

    const iconName = themeName === 'dark' ? 'sun' : 'moon';
    themeToggleBtn.innerHTML = `<i data-lucide="${iconName}" width="14"></i>`;
    lucide.createIcons();

    applyMonacoTheme(themeName);
    if (editorInstance) handleContentChange();
}

themeToggleBtn.addEventListener('click', (e) => {
    e.stopImmediatePropagation();
    document.documentElement.classList.add('theme-switching');

    const current = document.documentElement.getAttribute('theme');
    setTheme(current === 'dark' ? 'light' : 'dark');

    window.getComputedStyle(document.documentElement).cssText;

    setTimeout(() => {
        document.documentElement.classList.remove('theme-switching');
    }, 50);
});

// --- RESET Z WŁASNYM POTWIERDZENIEM ---
const resetBtn = document.getElementById('resetBtn');

resetBtn.addEventListener('click', () => {
    // Zamiast systemowego confirm(), otwieramy nasz modal
    showModal();
});

// Obsługa kliknięcia "Resetuj" w modalu
confirmResetAction.addEventListener('click', () => {
    editorInstance.setValue(INITIAL_CODE);
    closeModal();
});

// --- DETEKCJA I RENDEROWANIE ---
const errorMessage = document.getElementById('errorMessage');
const errorContainer = document.getElementById('errorContainer');
const languageLabel = document.getElementById('languageLabel');
const modeDisplay = document.getElementById('modeDisplay');

function detectLanguage(code) {
    const trimmed = code.trim();
    const hasReactApp = /function\s+App|class\s+App|const\s+App|export\s+default|import\s+React/.test(code);
    const isFullHtml = /^\s*<!DOCTYPE html/i.test(code) || /^\s*<html/i.test(code);
    if (isFullHtml) return { mode: 'html', type: 'full' };
    if (hasReactApp) return { mode: 'javascript', type: 'react' };
    return { mode: 'javascript', type: 'react' };
}

function handleContentChange() {
    if (!editorInstance) return;
    const code = editorInstance.getValue();

    // Zapisz do localStorage przy każdej zmianie
    localStorage.setItem('editor-content', code);

    const detection = detectLanguage(code);

    const model = editorInstance.getModel();
    if (model.getLanguageId() !== detection.mode) {
        monaco.editor.setModelLanguage(model, detection.mode);
    }

    updateStatus('Gotowy');
    statusIndicator.classList.remove('status-analyzing', 'status-error');
    if (typeof monaco !== 'undefined' && model) {
        monaco.editor.setModelMarkers(model, 'live-preview', []);
    }

    if (detection.mode === 'javascript') {
        languageLabel.textContent = "JSX / React";
        modeDisplay.innerHTML = '<i data-lucide="layers" width="14"></i><span>React</span>';
    } else {
        languageLabel.textContent = "HTML";
        modeDisplay.innerHTML = '<i data-lucide="file-code" width="14"></i><span>HTML</span>';
    }
    lucide.createIcons();

    updatePreview(code, detection);
}

function createIframeContent(userCode, detection) {
    const currentTheme = document.documentElement.getAttribute('theme') || 'dark';
    const rootStyle = getComputedStyle(document.documentElement);
    const v = (name, fallback) => rootStyle.getPropertyValue(name).trim() || fallback;

    const iframeCss = `
        :root {
            --bg: ${v('--bg', '#121212')};
            --text-color: ${v('--text-color', '#ffffff')};
            --text-muted: ${v('--text-muted', '#8d8d8d')};
            --card-bg: ${v('--card-bg', '#1a1a1a')};
            --border-color: ${v('--border-color', '#242424')};
            --highlight-color: ${v('--highlight-color', '#ff7300')};
        }
        body.preview-iframe-body {
            font-family: "JetBrains Mono", sans-serif;
            background-color: var(--bg);
            color: var(--text-color);
            transition: background-color 0.3s ease, color 0.3s ease;
            margin: 0;
            min-height: 100vh;
            overflow: auto;
        }
        body.preview-iframe-body #root {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        .empty-app-state {
            display: flex;
            justify-content: center;
            align-items: center;
            flex: 1;
            height: 100%;
            color: var(--text-muted);
            font-size: 0.9rem;
            flex-direction: column;
            gap: 10px;
            text-align: center;
        }
        .empty-app-title {
            font-weight: bold;
            font-size: 1.2rem;
            color: var(--text-color);
        }
        .empty-app-code {
            background-color: var(--card-bg);
            color: var(--text-color);
            font-family: monospace;
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid var(--border-color);
            font-weight: bold;
        }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: var(--bg); }
        ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
    `;

    if (detection.type === 'full') return userCode;

    const headContent = `
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.development.min.js"><\/script>
                <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.development.min.js"><\/script>
                <script crossorigin src="https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.23.5/babel.min.js"><\/script>
                <script src="https://cdn.tailwindcss.com"><\/script>
                <style>${iframeCss}</style>
            `;

    const escapedCode = userCode.replace(/<\/script>/g, '<\\/script>');
    return `
            <!DOCTYPE html>
            <html lang="pl" theme="${currentTheme}">
            <head>${headContent}</head>
            <body class="preview-iframe-body">
                <div id="root"></div>
                <script type="text/plain" id="user-source">${escapedCode}<\/script>
                <script>
                    window.require = function(m) { if (m === 'react') return window.React; if (m === 'react-dom') return window.ReactDOM; return window[m] || {}; };
                    window.exports = {}; window.module = { exports: window.exports };
                    window.onerror = function(msg, src, line, col) {
                        window.parent.postMessage({ type: 'ERROR', message: msg, line: line, column: col }, '*');
                        return true;
                    };
                    window.onunhandledrejection = function(e) {
                        window.parent.postMessage({ type: 'ERROR', message: String(e.reason || 'Unhandled Promise Rejection') }, '*');
                    };
                    window.onload = function() {
                        try {
                            const code = Babel.transform(document.getElementById('user-source').textContent, { presets: ['react', 'env'] }).code;
                            (new Function(code))();
                            const root = ReactDOM.createRoot(document.getElementById('root'));
                            const AppToRender = typeof App !== 'undefined' ? App : (window.exports.default || window.module.exports.default);
                            if (AppToRender) {
                                root.render(React.createElement(AppToRender));
                                // Wysyłamy wiadomość o sukcesie
                                window.parent.postMessage({ type: 'SUCCESS' }, '*');
                            } else {
                                root.render(
                                    React.createElement('div', { className: 'empty-app-state' }, [
                                        React.createElement('div', { key: 1, className: 'empty-app-title' }, "Brak komponentu App"),
                                        React.createElement('div', { key: 2 }, [
                                            "Zdefiniuj ",
                                            React.createElement('span', { key: 'highlight', className: 'empty-app-code' }, "function App()"),
                                            " aby zobaczyć wynik."
                                        ])
                                    ])
                                );
                            }
                        } catch (err) {
                            const loc = err && err.loc ? { line: err.loc.line, column: err.loc.column + 1 } : {};
                            window.parent.postMessage({ type: 'ERROR', message: err.toString(), line: loc.line, column: loc.column }, '*');
                        }
                    };
                <\/script>
            </body>
            </html>
            `;
}

function updatePreview(code, detection) {
    errorContainer.classList.remove('visible');
    previewFrame.srcdoc = createIframeContent(code, detection);
}

let lastErrorLine = null;

const closeErrorBtn = document.getElementById('closeErrorBtn');
if (closeErrorBtn) {
    closeErrorBtn.addEventListener('click', () => {
        errorContainer.classList.remove('visible');
    });
}

errorMessage.addEventListener('click', () => {
    if (editorInstance && lastErrorLine) {
        editorInstance.revealLineInCenter(lastErrorLine);
        editorInstance.setPosition({ lineNumber: lastErrorLine, column: 1 });
        editorInstance.focus();
    }
});

function parseErrorLocation(data) {
    if (data.line) return { line: data.line, column: data.column || 1 };
    const match = String(data.message || '').match(/\((\d+):(\d+)\)/);
    if (match) return { line: parseInt(match[1], 10), column: parseInt(match[2], 10) };
    return null;
}

window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'ERROR') {
        errorMessage.textContent = event.data.message;
        errorContainer.classList.add('visible');
        updateStatus('Błąd');
        statusIndicator.classList.remove('status-analyzing');
        statusIndicator.classList.add('status-error');

        const loc = parseErrorLocation(event.data);
        lastErrorLine = loc ? loc.line : null;

        if (editorInstance && typeof monaco !== 'undefined' && loc) {
            const model = editorInstance.getModel();
            if (model) {
                const safeLine = Math.min(Math.max(1, loc.line), model.getLineCount());
                monaco.editor.setModelMarkers(model, 'live-preview', [{
                    severity: monaco.MarkerSeverity.Error,
                    message: event.data.message,
                    startLineNumber: safeLine,
                    startColumn: loc.column || 1,
                    endLineNumber: safeLine,
                    endColumn: model.getLineMaxColumn(safeLine)
                }]);
            }
        }
    }
    // Obsługa potwierdzenia wykonania (Toast)
    if (event.data && event.data.type === 'SUCCESS') {
        lastErrorLine = null;
        errorContainer.classList.remove('visible');
        statusIndicator.classList.remove('status-error');
        showToast();
    }
});