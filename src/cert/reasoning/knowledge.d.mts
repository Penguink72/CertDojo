export type Domain = 'any' | 'nonnegative' | 'positive';
export interface Quantity {
    id: string;
    name: string;
    unit: string;
    domain: Domain;
}
interface Base {
    id: string;
    name: string;
    conditions: string;
    questionIds: string[];
}
export interface Formula extends Base {
    kind: 'formula';
    variables: Quantity[];
    directions: {output: string; expression: string}[];
}
export interface Concept extends Base {
    kind: 'concept';
    relation: string;
    from: string;
    to: string;
}
export type Knowledge = Formula | Concept;
export const examples: Knowledge[];
export function compileExpression(
    expression: string,
    variables: string[]
): {inputs: string[]; evaluate: (values: Record<string, number>) => number};
export function validateKnowledge(raw: unknown): Knowledge;
export function validateLibrary(raw: unknown): Knowledge[];
export function solveKnowledge(
    raw: unknown,
    known: Record<string, number>,
    target: string,
    confirmed: boolean
):
    | {status: 'underdetermined'; steps: []}
    | {
          status: 'solved';
          value: number;
          unit: string;
          steps: {output: string; expression: string; inputs: Record<string, number>; value: number; unit: string}[];
      };
