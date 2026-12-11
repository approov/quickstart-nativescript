// The demo apps share the files in their shapes folder. The tests run each copy.

import { readFileSync } from 'node:fs';

export const DEMOS: { [name: string]: string } = {
  'demo-typescript': 'app/shapes/',
  'demo-axios': 'app/shapes/',
  'demo-vue': 'app/shapes/',
  'demo-angular': 'src/shapes/',
};

const folder = (demo: string) => new URL(`../${demo}/${DEMOS[demo]}`, import.meta.url);

// Imports shapes/<file> of one demo
export function load(demo: string, file: string): Promise<any> {
  return import(new URL(file, folder(demo)).href);
}

// The text of shapes/<file> of one demo
export function read(demo: string, file: string): string {
  return readFileSync(new URL(file, folder(demo)), 'utf8');
}
