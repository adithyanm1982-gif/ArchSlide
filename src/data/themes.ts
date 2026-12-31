export type ThemeId = 'minimal' | 'electric' | 'slate' | 'paper';

export interface SlideTheme {
  id: ThemeId;
  name: string;
  background: string;
  nodeFill: string;
  nodeBorder: string;
  text: string;
  line: string;
  groupFill: string;
  groupBorder: string;
  accentFill: string;
}

export const THEMES: Record<ThemeId, SlideTheme> = {
  minimal: {
    id: 'minimal', name: 'Clean Minimal Light',
    background: '#ffffff', nodeFill: '#ffffff', nodeBorder: '#2f2f2f', text: '#191919',
    line: '#555555', groupFill: '#f7f7f5', groupBorder: '#d9d9d4', accentFill: '#f1f1ef',
  },
  electric: {
    id: 'electric', name: 'Electric Blue SaaS',
    background: '#f7faff', nodeFill: '#e5efff', nodeBorder: '#2563eb', text: '#0b1f4d',
    line: '#2563eb', groupFill: '#ffffff', groupBorder: '#a9c6ff', accentFill: '#d3e3ff',
  },
  slate: {
    id: 'slate', name: 'Crisp Slate',
    background: '#f8fafc', nodeFill: '#e2e8f0', nodeBorder: '#334155', text: '#0f172a',
    line: '#475569', groupFill: '#ffffff', groupBorder: '#94a3b8', accentFill: '#cbd5e1',
  },
  paper: {
    id: 'paper', name: 'Warm Paper',
    background: '#fbf6ec', nodeFill: '#fffaf0', nodeBorder: '#9a6b3f', text: '#3b2a1a',
    line: '#8a6444', groupFill: '#f3e9d6', groupBorder: '#d5bd97', accentFill: '#f6e3c1',
  },
};

export const THEME_ORDER: ThemeId[] = ['minimal', 'electric', 'slate', 'paper'];
