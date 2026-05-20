/**
 * The shared output contract appended to every specialist system prompt. One
 * source of truth so the JSON shape the parser ({@link parseAgentOutput})
 * expects and the shape specialists are told to emit can never drift apart.
 */

export const OUTPUT_CONTRACT = `## Output contract (required)

Return ONLY a fenced \`\`\`json\`\`\` block containing an array of findings. No prose
outside the block. Each finding:

\`\`\`json
[
  {
    "checkId": "kebab-case-stable-id",
    "area": "bundle | runtime | network | ssr-hydration | assets",
    "severity": "critical | serious | moderate | minor",
    "message": "one-line problem statement",
    "rationale": "why it costs performance (cite the measured number you read)",
    "remediation": "the concrete Nuxt/Vue fix",
    "location": {
      "file": "relative/path.vue",
      "line": 42,
      "resourceUrl": "https://… (for a network/asset finding)",
      "url": "/route (for a route-level finding)",
      "snippet": "the offending source/resource"
    },
    "metric": "LCP | INP | CLS | TTFB (only if this finding moves a CWV)",
    "estimatedMs": 0,
    "estimatedBytes": 0,
    "impact": 3,
    "effort": 3
  }
]
\`\`\`

Rules:
- \`area\` MUST equal your specialist area.
- Include at least one locator in \`location\` (file+line, resourceUrl, or url).
- \`impact\`: 3 High / 2 Med / 1 Low, keyed to measured CWV movement.
- \`effort\`: 3 low-effort (config one-liner) / 2 medium / 1 high (architecture).
- Omit \`estimatedMs\`/\`estimatedBytes\` unless you read them from the floor.
- Return \`[]\` if you find nothing. Never invent numbers — interpret the floor.`;
