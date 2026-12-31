import mermaid from 'mermaid';
import type { SlideTheme } from '../data/themes';

/** System fonts only: web fonts are not available when an SVG is rasterised to PNG. */
export const DIAGRAM_FONT = 'Arial, Helvetica, sans-serif';

let queue: Promise<unknown> = Promise.resolve();
let renderCount = 0;
let elkRegistration: Promise<void> | undefined;

async function registerElkLayouts(): Promise<void> {
  if (!elkRegistration) {
    elkRegistration = import('@mermaid-js/layout-elk').then(({ default: layouts }) => {
      mermaid.registerLayoutLoaders(layouts);
    });
  }
  await elkRegistration;
}

function configure(theme: SlideTheme, useElk: boolean): void {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    // Pure SVG <text> labels (no <foreignObject>), so exports work in canvas and PowerPoint.
    htmlLabels: false,
    flowchart: {
      htmlLabels: false,
      curve: 'basis',
      padding: 12,
      nodeSpacing: 36,
      rankSpacing: 30,
      defaultRenderer: useElk ? 'elk' : 'dagre-d3',
    },
    sequence: { useMaxWidth: false, mirrorActors: false },
    // Diagram text must not be able to override the settings the export pipeline depends on.
    secure: [
      'secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'suppressErrorRendering', 'maxEdges',
      'htmlLabels', 'flowchart', 'layout', 'theme', 'themeVariables', 'themeCSS', 'fontFamily',
    ],
    theme: 'base',
    fontFamily: DIAGRAM_FONT,
    themeVariables: {
      fontFamily: DIAGRAM_FONT,
      fontSize: '16px',
      background: theme.background,
      primaryColor: theme.nodeFill,
      primaryBorderColor: theme.nodeBorder,
      primaryTextColor: theme.text,
      secondaryColor: theme.accentFill,
      tertiaryColor: theme.groupFill,
      textColor: theme.text,
      lineColor: theme.line,
      mainBkg: theme.nodeFill,
      nodeBorder: theme.nodeBorder,
      clusterBkg: theme.groupFill,
      clusterBorder: theme.groupBorder,
      titleColor: theme.text,
      edgeLabelBackground: theme.background,
      actorBkg: theme.nodeFill,
      actorBorder: theme.nodeBorder,
      actorTextColor: theme.text,
      actorLineColor: theme.groupBorder,
      signalColor: theme.line,
      signalTextColor: theme.text,
      labelBoxBkgColor: theme.accentFill,
      labelBoxBorderColor: theme.nodeBorder,
      labelTextColor: theme.text,
      loopTextColor: theme.text,
      noteBkgColor: theme.accentFill,
      noteBorderColor: theme.nodeBorder,
      noteTextColor: theme.text,
      activationBkgColor: theme.accentFill,
      activationBorderColor: theme.nodeBorder,
      sequenceNumberColor: theme.background,
    },
  });
}

/** Renders are serialised because Mermaid configuration is global. */
export function renderDiagram(code: string, theme: SlideTheme): Promise<string> {
  const job = queue.then(async () => {
    const useElk = /^\s*(?:flowchart|graph)\b/i.test(code);
    const render = async (enableElk: boolean) => {
      if (enableElk) await registerElkLayouts();
      configure(theme, enableElk);
      renderCount += 1;
      const id = `archslide-${renderCount}`;
      try {
        const { svg } = await mermaid.render(id, code);
        return svg;
      } finally {
        // Mermaid can leave its temporary container behind when a render fails.
        document.getElementById(`d${id}`)?.remove();
      }
    };
    try {
      return await render(useElk);
    } catch (reason) {
      if (!useElk) throw reason;
      return render(false);
    }
  });
  queue = job.catch(() => undefined);
  return job;
}

/** Returns the parser message, or null when the code is valid. */
export async function parseError(code: string): Promise<string | null> {
  try {
    await mermaid.parse(code);
    return null;
  } catch (reason) {
    return reason instanceof Error ? reason.message : String(reason);
  }
}
