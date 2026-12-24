// Runtime serves /baseline.js from src/evaluation/baseline.js.
// Keep this declaration self-contained so web/ never references backend paths.
export declare const MAX_BASELINE_LENGTH: number;
export declare function withBaseline(prompt: string, baseline?: string): string;
