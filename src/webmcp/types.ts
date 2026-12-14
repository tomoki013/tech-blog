export interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations: {
    readOnlyHint: boolean;
    untrustedContentHint: boolean;
  };
  execute(input: unknown, options?: { signal: AbortSignal }): Promise<unknown>;
}

export interface WebMcpDocument extends Document {
  readonly modelContext?: {
    registerTool(tool: WebMcpTool, options: { signal: AbortSignal }): void | Promise<void>;
    waitForToolsUntil?(promise: Promise<unknown>): void;
  };
}
