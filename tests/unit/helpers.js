import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadData } from '../../js/core/data.js';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export const readProjectJson = async (path) => JSON.parse(await readFile(ROOT + path, 'utf8'));

export const loadTestData = () => loadData(readProjectJson);
