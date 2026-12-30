export const INSTRUCTIONS: string;
export const TOOLS: Record<string, { description: string; input: (z: typeof import('zod').z) => Record<string, import('zod').ZodType> }>;
