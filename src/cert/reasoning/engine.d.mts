export interface Problem {
    model: string;
    known: Record<string, number>;
    target: string;
}
export interface Step {
    rule: string;
    expression: string;
    inputs: Record<string, number>;
    output: string;
    value: number;
    unit: string;
}
export interface Solution {
    status: 'solved' | 'search-limit' | 'underdetermined';
    target: string;
    unit: string;
    paths: {value: number; steps: Step[]}[];
    truncated: boolean;
}
export const units: Record<string, string>;
export const rules: {id: string; models: string[]; output: string; inputs: string[]; expression: string}[];
export function solve(problem: Problem, limits?: {maxStates?: number; maxPaths?: number}): Solution;
