import * as fs from "fs";
import * as path from "path";

type LayerSizes = [number, number, number, number];

const SIZES: LayerSizes = [300, 200, 100, 1];

const beta = (inputs: number[], alpha: number) =>
  Math.floor(Math.tanh(inputs.reduce((a, b) => a + b, 0) / 1000) * 10 * alpha);

const forward = (input: number[], alphas: number[][]) => {
  let x = input;
  for (const layer of alphas) x = layer.map((a) => beta(x, a));
  if (x.length !== 1) throw new Error("Last layer must have 1 element.");
  return x[0];
};

const readJson = (name: string) =>
  JSON.parse(fs.readFileSync(path.resolve(process.cwd(), name), "utf-8"));

const asListOfLists = (data: any): number[][] => {
  if (!Array.isArray(data)) throw new Error("Expected array JSON.");
  if (data.length === 0) return [];
  return Array.isArray(data[0]) ? (data as number[][]) : [data as number[]];
};

const is1000x1000 = (m: number[][]) =>
  m.length === 1000 && m.every((row) => Array.isArray(row) && row.length === 1000);

const flatten = (chunks: number[][]) => chunks.flat();

const defineAlphas = (defs: number[][], sizes: LayerSizes) => {
  const total = sizes.reduce((a, b) => a + b, 0);
  if (defs.length !== total) throw new Error(`definition must have ${total} inputs.`);
  const [s1, s2, s3, s4] = sizes;
  const alphas: number[][] = [
    new Array(s1).fill(5),
    new Array(s2).fill(5),
    new Array(s3).fill(5),
    new Array(s4).fill(5),
  ];
  let k = 0;
  for (let i = 0; i < s1; i++, k++) alphas[0][i] = forward(defs[k], alphas);
  for (let i = 0; i < s2; i++, k++) alphas[1][i] = forward(defs[k], alphas);
  for (let i = 0; i < s3; i++, k++) alphas[2][i] = forward(defs[k], alphas);
  for (let i = 0; i < s4; i++, k++) alphas[3][i] = forward(defs[k], alphas);
  return alphas;
};

const sumAlphas = (alphas: number[][]) => alphas.flat().reduce((a, b) => a + b, 0);

(() => {
  const defs = asListOfLists(readJson("network-definition.json"));
  const proc = asListOfLists(readJson("network-processing.json"));

  const alphas = defineAlphas(defs, SIZES);

  const alphasSum = sumAlphas(alphas);
  const outputsSum = is1000x1000(proc) ? forward(flatten(proc), alphas) : proc.reduce((a, inp) => a + forward(inp, alphas), 0);

  console.log("SOMA_DOS_ALFAS:", alphasSum);
  console.log("SOMA_DOS_OUTPUTS:", outputsSum);
})();
