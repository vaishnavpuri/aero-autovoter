import fs from 'fs';
import path from 'path';
import { config } from '../config';

type State = {
  lastVotedPool?: string;
};

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function stateFilePath(): string {
  const dir = path.resolve(process.cwd(), config.dataDir);
  ensureDir(dir);
  return path.join(dir, 'state.json');
}

export function loadState(): State {
  try {
    const file = stateFilePath();
    if (!fs.existsSync(file)) return {};
    const raw = fs.readFileSync(file, 'utf-8');
    return JSON.parse(raw) as State;
  } catch {
    return {};
  }
}

export function saveState(state: State) {
  const file = stateFilePath();
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

