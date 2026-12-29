import { ProjectFile } from '@/types/appforge';

const ERROR_BRIDGE_SCRIPT = `<script>
(function() {
  function send(type, payload) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ source: 'appforge-preview', type: type, payload: payload }));
      }
    } catch (e) {}
  }
  window.addEventListener('error', function(e) {
    send('runtime-error', {
      message: e.message || String(e.error || 'Unknown script error'),
      line: e.lineno || 0
    });
  });
  window.addEventListener('unhandledrejection', function(e) {
    var msg = e.reason && e.reason.message ? e.reason.message : String(e.reason || 'Unhandled promise rejection');
    send('runtime-error', { message: msg, line: 0 });
  });
})();
</script>`;

export function bundleProjectToHtml(files: ProjectFile[]): string {
  const htmlFile = files.find((f) => f.path.toLowerCase() === 'index.html');
  const cssFiles = files.filter((f) => f.language === 'css');
  const jsFiles = files.filter((f) => f.language === 'js');

  let html =
    htmlFile?.content ||
    `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0"><title>App</title></head><body><div id="app"></div></body></html>`;

  const inlinedCss = cssFiles.map((f) => `/* ${f.path} */\n${f.content}`).join('\n\n');
  html = html.replace(
    /<link[^>]+rel=["']stylesheet["'][^>]*href=["'](?!https?:|\/\/)([^"']+)["'][^>]*\/?>/gi,
    ''
  );

  if (/<\/head>/i.test(html)) {
    html = html.replace(
      /<\/head>/i,
      `${ERROR_BRIDGE_SCRIPT}\n${inlinedCss ? `<style>\n${inlinedCss}\n</style>\n` : ''}</head>`
    );
  } else {
    html = `${ERROR_BRIDGE_SCRIPT}\n${inlinedCss ? `<style>\n${inlinedCss}\n</style>\n` : ''}${html}`;
  }

  const inlinedJs = jsFiles
    .map((f) => `// ${f.path}\n${f.content.replace(/<\/script>/gi, '<\\/script>')}`)
    .join('\n\n');
  html = html.replace(
    /<script[^>]+src=["'](?!https?:|\/\/)([^"']+)["'][^>]*>\s*<\/script>/gi,
    ''
  );

  if (inlinedJs) {
    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, `<script>\n${inlinedJs}\n</script>\n</body>`);
    } else {
      html += `\n<script>\n${inlinedJs}\n</script>`;
    }
  }

  return html;
}

