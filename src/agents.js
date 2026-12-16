import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Supported AI agent definitions and their global detection/skills paths.
 * Note: ~/.agents/skills is intentionally excluded per spec.
 */
export function detectAgents(homeDir = os.homedir()) {
  const exists = (p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  };

  const detected = [];

  // 1. Antigravity / Gemini
  const geminiConfigDir = path.join(homeDir, '.gemini', 'config');
  const geminiRootDir = path.join(homeDir, '.gemini');
  if (exists(geminiConfigDir) || exists(geminiRootDir)) {
    const hasConfig = exists(geminiConfigDir);
    detected.push({
      id: 'antigravity',
      name: 'Antigravity',
      fullName: 'Antigravity / Gemini',
      detectPath: hasConfig ? geminiConfigDir : geminiRootDir,
      displayPath: hasConfig ? '~/.gemini/config' : '~/.gemini',
      skillsDir: hasConfig
        ? path.join(geminiConfigDir, 'skills')
        : path.join(geminiRootDir, 'skills'),
      pluginsDir: hasConfig ? path.join(geminiConfigDir, 'plugins') : null
    });
  }

  // 2. Claude Code
  const claudeDir = path.join(homeDir, '.claude');
  if (exists(claudeDir)) {
    detected.push({
      id: 'claude',
      name: 'Claude Code',
      fullName: 'Claude Code',
      detectPath: claudeDir,
      displayPath: '~/.claude/skills',
      skillsDir: path.join(claudeDir, 'skills'),
      installedPluginsPath: path.join(claudeDir, 'plugins', 'installed_plugins.json')
    });
  }

  // 3. Codex
  const codexDir = path.join(homeDir, '.codex');
  if (exists(codexDir)) {
    detected.push({
      id: 'codex',
      name: 'Codex',
      fullName: 'Codex',
      detectPath: codexDir,
      displayPath: '~/.codex/skills',
      skillsDir: path.join(codexDir, 'skills'),
      pluginsCacheDir: path.join(codexDir, 'plugins', 'cache')
    });
  }

  // 4. Cursor (never touch ~/.cursor/skills-cursor)
  const cursorDir = path.join(homeDir, '.cursor');
  if (exists(cursorDir)) {
    detected.push({
      id: 'cursor',
      name: 'Cursor',
      fullName: 'Cursor',
      detectPath: cursorDir,
      displayPath: '~/.cursor/skills',
      skillsDir: path.join(cursorDir, 'skills')
    });
  }

  // 5. GitHub Copilot
  const copilotDir = path.join(homeDir, '.copilot');
  if (exists(copilotDir)) {
    detected.push({
      id: 'copilot',
      name: 'Copilot',
      fullName: 'GitHub Copilot',
      detectPath: copilotDir,
      displayPath: '~/.copilot/skills',
      skillsDir: path.join(copilotDir, 'skills')
    });
  }

  // 6. Windsurf
  const windsurfDir = path.join(homeDir, '.codeium', 'windsurf');
  if (exists(windsurfDir)) {
    detected.push({
      id: 'windsurf',
      name: 'Windsurf',
      fullName: 'Windsurf',
      detectPath: windsurfDir,
      displayPath: '~/.codeium/windsurf/skills',
      skillsDir: path.join(windsurfDir, 'skills')
    });
  }

  // 7. OpenCode
  const opencodeDir = path.join(homeDir, '.config', 'opencode');
  if (exists(opencodeDir)) {
    detected.push({
      id: 'opencode',
      name: 'OpenCode',
      fullName: 'OpenCode',
      detectPath: opencodeDir,
      displayPath: '~/.config/opencode/skills',
      skillsDir: path.join(opencodeDir, 'skills')
    });
  }

  // 8. ZCode (Z.ai)
  const zcodeDir = path.join(homeDir, '.zcode');
  if (exists(zcodeDir)) {
    detected.push({
      id: 'zcode',
      name: 'ZCode (Z.ai)',
      fullName: 'ZCode / Z.ai',
      detectPath: zcodeDir,
      displayPath: '~/.zcode/skills',
      skillsDir: path.join(zcodeDir, 'skills')
    });
  }

  // 9. OpenClaw
  const openclawDir = path.join(homeDir, '.openclaw');
  if (exists(openclawDir)) {
    detected.push({
      id: 'openclaw',
      name: 'OpenClaw',
      fullName: 'OpenClaw',
      detectPath: openclawDir,
      displayPath: '~/.openclaw/skills',
      skillsDir: path.join(openclawDir, 'skills')
    });
  }

  // Additional standard SKILL.md agents
  const extraAgents = [
    { id: 'cline', name: 'Cline', fullName: 'Cline', parts: ['.cline'], displayPath: '~/.cline/skills' },
    { id: 'roo', name: 'Roo Code', fullName: 'Roo Code', parts: ['.roo'], displayPath: '~/.roo/skills' },
    { id: 'kiro', name: 'Kiro', fullName: 'Kiro', parts: ['.kiro'], displayPath: '~/.kiro/skills' },
    { id: 'trae', name: 'Trae', fullName: 'Trae', parts: ['.trae'], displayPath: '~/.trae/skills' },
    { id: 'amp', name: 'Amp', fullName: 'Amp', parts: ['.config', 'amp'], displayPath: '~/.config/amp/skills' },
    { id: 'goose', name: 'Goose', fullName: 'Goose', parts: ['.config', 'goose'], displayPath: '~/.config/goose/skills' },
    { id: 'augment', name: 'Augment', fullName: 'Augment', parts: ['.augment'], displayPath: '~/.augment/skills' },
    { id: 'continue', name: 'Continue', fullName: 'Continue', parts: ['.continue'], displayPath: '~/.continue/skills' },
    { id: 'factory', name: 'Factory Droid', fullName: 'Factory Droid', parts: ['.factory'], displayPath: '~/.factory/skills' }
  ];

  for (const agent of extraAgents) {
    const dir = path.join(homeDir, ...agent.parts);
    if (exists(dir)) {
      detected.push({
        id: agent.id,
        name: agent.name,
        fullName: agent.fullName,
        detectPath: dir,
        displayPath: agent.displayPath,
        skillsDir: path.join(dir, 'skills')
      });
    }
  }

  return detected;
}
